import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Client,
  TablesDB,
  TablesDBIndexType,
  Users,
} from 'node-appwrite';

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const ENV_FILE = path.resolve(SCRIPT_DIRECTORY, '..', '.env');
const DATABASE_ID = 'aura-db';
const DATABASE_NAME = 'Aura DB';
const RESOURCE_WAIT_TIMEOUT_MS = 60_000;
const RESOURCE_POLL_INTERVAL_MS = 1_000;

const TABLES = [
  {
    id: 'conversations',
    columns: [
      { key: 'product_id', type: 'varchar', size: 36 },
      { key: 'client_id', type: 'varchar', size: 36 },
      { key: 'seller_id', type: 'varchar', size: 36 },
      { key: 'product_name', type: 'varchar', size: 150 },
      { key: 'product_brand', type: 'varchar', size: 100 },
      { key: 'product_image_key', type: 'varchar', size: 100 },
      { key: 'client_name', type: 'varchar', size: 100 },
      { key: 'seller_name', type: 'varchar', size: 100 },
      { key: 'updated_at', type: 'datetime' },
    ],
    indexes: [
      { key: 'client_idx', type: TablesDBIndexType.Key, columns: ['client_id'] },
      { key: 'seller_idx', type: TablesDBIndexType.Key, columns: ['seller_id'] },
      { key: 'activity_idx', type: TablesDBIndexType.Key, columns: ['updated_at'] },
      {
        key: 'unique_conversation',
        type: TablesDBIndexType.Unique,
        columns: ['product_id', 'client_id', 'seller_id'],
      },
    ],
  },
  {
    id: 'messages',
    columns: [
      { key: 'conversation_id', type: 'varchar', size: 36 },
      { key: 'sender_id', type: 'varchar', size: 36 },
      { key: 'content', type: 'varchar', size: 2000 },
    ],
    indexes: [
      { key: 'conversation_idx', type: TablesDBIndexType.Key, columns: ['conversation_id'] },
      { key: 'sender_idx', type: TablesDBIndexType.Key, columns: ['sender_id'] },
    ],
  },
];

const sleep = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

function parseEnvFile(contents) {
  const variables = {};

  for (const line of contents.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match) continue;

    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
      if (match[2].trim().startsWith('"')) {
        value = value.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\"/g, '"');
      }
    } else {
      value = value.replace(/\s+#.*$/, '').trim();
    }

    variables[match[1]] = value;
  }

  return variables;
}

async function loadConfiguration() {
  let fileVariables;
  try {
    fileVariables = parseEnvFile(await readFile(ENV_FILE, 'utf8'));
  } catch (error) {
    if (error?.code === 'ENOENT') {
      throw new Error('No se encontró el archivo .env en la raíz del proyecto.');
    }
    throw error;
  }

  const requiredVariables = [
    'EXPO_PUBLIC_APPWRITE_ENDPOINT',
    'EXPO_PUBLIC_APPWRITE_PROJECT_ID',
    'EXPO_PUBLIC_APPWRITE_DATABASE_ID',
    'APPWRITE_API_KEY',
  ];
  const configuration = {};

  for (const key of requiredVariables) {
    configuration[key] = process.env[key] || fileVariables[key];
    if (!configuration[key]) {
      throw new Error(`Falta la variable requerida ${key} en el entorno o en .env.`);
    }
  }

  try {
    const endpoint = new URL(configuration.EXPO_PUBLIC_APPWRITE_ENDPOINT);
    if (endpoint.protocol !== 'https:' && endpoint.protocol !== 'http:') {
      throw new Error();
    }
  } catch {
    throw new Error('EXPO_PUBLIC_APPWRITE_ENDPOINT debe ser una URL HTTP o HTTPS válida.');
  }

  if (configuration.EXPO_PUBLIC_APPWRITE_DATABASE_ID !== DATABASE_ID) {
    throw new Error(`EXPO_PUBLIC_APPWRITE_DATABASE_ID debe ser "${DATABASE_ID}".`);
  }

  return configuration;
}

function isNotFound(error) {
  return Number(error?.code) === 404;
}

function isConflict(error) {
  return Number(error?.code) === 409;
}

function validateDatabase(database) {
  if (database.name !== DATABASE_NAME) {
    throw new Error(
      `La base de datos "${DATABASE_ID}" ya existe con un nombre distinto de "${DATABASE_NAME}". No se modificó.`,
    );
  }
  if (!database.enabled) {
    throw new Error(`La base de datos "${DATABASE_ID}" existe pero está deshabilitada.`);
  }
}

async function ensureDatabase(tablesDB) {
  try {
    const database = await tablesDB.get({ databaseId: DATABASE_ID });
    validateDatabase(database);
    console.log(`Base de datos verificada: ${DATABASE_ID}.`);
    return;
  } catch (error) {
    if (!isNotFound(error)) throw error;
  }

  try {
    await tablesDB.create({ databaseId: DATABASE_ID, name: DATABASE_NAME });
    console.log(`Base de datos creada: ${DATABASE_ID}.`);
  } catch (error) {
    if (!isConflict(error)) throw error;
  }

  const database = await tablesDB.get({ databaseId: DATABASE_ID });
  validateDatabase(database);
  console.log(`Base de datos verificada: ${DATABASE_ID}.`);
}

async function ensureTable(tablesDB, tableId) {
  let table;
  try {
    table = await tablesDB.getTable({ databaseId: DATABASE_ID, tableId });
  } catch (error) {
    if (!isNotFound(error)) throw error;

    try {
      table = await tablesDB.createTable({
        databaseId: DATABASE_ID,
        tableId,
        name: tableId,
        permissions: [],
        rowSecurity: true,
      });
      console.log(`Tabla creada: ${tableId}.`);
    } catch (createError) {
      if (!isConflict(createError)) throw createError;
      table = await tablesDB.getTable({ databaseId: DATABASE_ID, tableId });
    }
  }

  if (table.name !== tableId) {
    throw new Error(`La tabla "${tableId}" ya existe con un nombre distinto. No se modificó.`);
  }
  if (table.enabled !== true) {
    throw new Error(`La tabla "${tableId}" existe pero está deshabilitada.`);
  }

  if (table.rowSecurity !== true || (table.permissions?.length ?? 0) > 0) {
    table = await tablesDB.updateTable({
      databaseId: DATABASE_ID,
      tableId,
      permissions: [],
      rowSecurity: true,
    });
  }

  if (table.rowSecurity !== true || (table.permissions?.length ?? 0) > 0) {
    throw new Error(`No se pudo verificar Row Security y permisos vacíos en "${tableId}".`);
  }

  console.log(`Seguridad de tabla verificada: ${tableId} (Row Security activo, sin permisos).`);
}

function validateColumn(column, expected, tableId) {
  if (
    column.type !== expected.type ||
    (expected.size !== undefined && column.size !== expected.size) ||
    column.array === true ||
    column.required !== true
  ) {
    const expectedSize =
      expected.size === undefined ? '' : ` de tamaño ${expected.size}`;
    throw new Error(
      `La columna "${tableId}.${expected.key}" no coincide con la definición requerida (${expected.type}${expectedSize}, obligatoria). No se modificó.`,
    );
  }
}

async function listColumns(tablesDB, tableId) {
  const result = await tablesDB.listColumns({
    databaseId: DATABASE_ID,
    tableId,
    total: false,
  });
  return result.columns;
}

async function ensureColumns(tablesDB, table) {
  let columns = await listColumns(tablesDB, table.id);
  let columnsByKey = new Map(columns.map((column) => [column.key, column]));

  for (const column of table.columns) {
    const existing = columnsByKey.get(column.key);
    if (existing) {
      validateColumn(existing, column, table.id);
      continue;
    }

    const params = {
      databaseId: DATABASE_ID,
      tableId: table.id,
      key: column.key,
      required: true,
    };

    try {
      if (column.type === 'varchar') {
        await tablesDB.createVarcharColumn({ ...params, size: column.size });
      } else {
        await tablesDB.createDatetimeColumn(params);
      }
      console.log(`Columna creada: ${table.id}.${column.key}.`);
    } catch (error) {
      if (!isConflict(error)) throw error;
      columns = await listColumns(tablesDB, table.id);
      columnsByKey = new Map(columns.map((entry) => [entry.key, entry]));
      const concurrentColumn = columnsByKey.get(column.key);
      if (!concurrentColumn) throw error;
      validateColumn(concurrentColumn, column, table.id);
    }
  }
}

async function waitForColumns(tablesDB, table) {
  const deadline = Date.now() + RESOURCE_WAIT_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const columns = await listColumns(tablesDB, table.id);
    const columnsByKey = new Map(columns.map((column) => [column.key, column]));
    let allAvailable = true;

    for (const expected of table.columns) {
      const column = columnsByKey.get(expected.key);
      if (!column) {
        allAvailable = false;
        continue;
      }

      validateColumn(column, expected, table.id);
      if (column.status === 'failed' || column.status === 'stuck') {
        throw new Error(
          `La columna "${table.id}.${expected.key}" no pudo crearse (estado ${column.status}).`,
        );
      }
      if (column.status !== 'available') allAvailable = false;
    }

    if (allAvailable) {
      console.log(`Columnas disponibles: ${table.id}.`);
      return;
    }

    await sleep(RESOURCE_POLL_INTERVAL_MS);
  }

  throw new Error(
    `Tiempo agotado esperando a que las columnas de "${table.id}" estén disponibles.`,
  );
}

async function listIndexes(tablesDB, tableId) {
  const result = await tablesDB.listIndexes({
    databaseId: DATABASE_ID,
    tableId,
    total: false,
  });
  return result.indexes;
}

function validateIndex(index, expected, tableId) {
  if (
    index.type !== expected.type ||
    index.columns.length !== expected.columns.length ||
    index.columns.some((column, position) => column !== expected.columns[position])
  ) {
    throw new Error(
      `El índice "${tableId}.${expected.key}" no coincide con la definición requerida. No se modificó.`,
    );
  }
}

async function ensureIndexes(tablesDB, table) {
  let indexes = await listIndexes(tablesDB, table.id);
  let indexesByKey = new Map(indexes.map((index) => [index.key, index]));

  for (const index of table.indexes) {
    const existing = indexesByKey.get(index.key);
    if (existing) {
      validateIndex(existing, index, table.id);
      continue;
    }

    try {
      await tablesDB.createIndex({
        databaseId: DATABASE_ID,
        tableId: table.id,
        key: index.key,
        type: index.type,
        columns: index.columns,
      });
      console.log(`Índice creado: ${table.id}.${index.key}.`);
    } catch (error) {
      if (!isConflict(error)) throw error;
      indexes = await listIndexes(tablesDB, table.id);
      indexesByKey = new Map(indexes.map((entry) => [entry.key, entry]));
      const concurrentIndex = indexesByKey.get(index.key);
      if (!concurrentIndex) throw error;
      validateIndex(concurrentIndex, index, table.id);
    }
  }
}

async function waitForIndexes(tablesDB, table) {
  const deadline = Date.now() + RESOURCE_WAIT_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const indexes = await listIndexes(tablesDB, table.id);
    const indexesByKey = new Map(indexes.map((index) => [index.key, index]));
    let allAvailable = true;

    for (const expected of table.indexes) {
      const index = indexesByKey.get(expected.key);
      if (!index) {
        allAvailable = false;
        continue;
      }

      validateIndex(index, expected, table.id);
      if (index.status === 'failed' || index.status === 'stuck') {
        throw new Error(
          `El índice "${table.id}.${expected.key}" no pudo crearse (estado ${index.status}).`,
        );
      }
      if (index.status !== 'available') allAvailable = false;
    }

    if (allAvailable) {
      console.log(`Índices disponibles: ${table.id}.`);
      return;
    }

    await sleep(RESOURCE_POLL_INTERVAL_MS);
  }

  throw new Error(
    `Tiempo agotado esperando a que los índices de "${table.id}" estén disponibles.`,
  );
}

async function setup(tablesDB) {
  await ensureDatabase(tablesDB);

  for (const table of TABLES) {
    await ensureTable(tablesDB, table.id);
    await ensureColumns(tablesDB, table);
    await waitForColumns(tablesDB, table);
    await ensureIndexes(tablesDB, table);
    await waitForIndexes(tablesDB, table);
  }

  console.log('Configuración Appwrite completada.');
}

async function assignRole(users, role, userId) {
  if (!['client', 'seller'].includes(role)) {
    throw new Error('El rol debe ser "client" o "seller".');
  }
  if (!userId || userId.startsWith('--')) {
    throw new Error('Indica el ID de Appwrite de un usuario existente.');
  }

  const user = await users.get({ userId });
  const labels = [...new Set([...(user.labels ?? []), role])];
  if (labels.length === (user.labels ?? []).length) {
    console.log(`El usuario indicado ya tiene la etiqueta "${role}".`);
    return;
  }

  await users.updateLabels({ userId, labels });
  console.log(`Etiqueta "${role}" asignada al usuario indicado; se conservaron sus otras etiquetas.`);
}

function printHelp() {
  console.log(
    [
      'Uso:',
      '  node scripts/setup-appwrite.mjs',
      '  node scripts/setup-appwrite.mjs --assign-role <client|seller> <appwrite-user-id>',
      '  node scripts/setup-appwrite.mjs --help',
      '',
      'El comando predeterminado crea o verifica la base de datos, tablas, columnas, índices y seguridad.',
      'La opción de rol usa el ID de un usuario existente y conserva sus etiquetas actuales.',
    ].join('\n'),
  );
}

function sanitizeError(error, configuration) {
  let message = error?.message || String(error);
  for (const secret of Object.values(configuration ?? {})) {
    if (secret) message = message.split(secret).join('[redactado]');
  }

  const details = [];
  if (error?.code) details.push(`código ${error.code}`);
  if (error?.type) details.push(String(error.type));
  return details.length ? `${details.join(', ')}: ${message}` : message;
}

let configuration;
try {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') {
    printHelp();
  } else {
    if (args.length !== 0 && args[0] !== '--assign-role') {
      throw new Error('Argumentos no válidos. Usa --help para ver los comandos disponibles.');
    }
    if (args[0] === '--assign-role' && args.length !== 3) {
      throw new Error('Uso: --assign-role <client|seller> <appwrite-user-id>.');
    }

    configuration = await loadConfiguration();
    const client = new Client()
      .setEndpoint(configuration.EXPO_PUBLIC_APPWRITE_ENDPOINT)
      .setProject(configuration.EXPO_PUBLIC_APPWRITE_PROJECT_ID)
      .setKey(configuration.APPWRITE_API_KEY);
    if (args[0] === '--assign-role') {
      await assignRole(new Users(client), args[1], args[2]);
    } else {
      await setup(new TablesDB(client));
    }
  }
} catch (error) {
  console.error(`Error: ${sanitizeError(error, configuration)}`);
  process.exitCode = 1;
}
