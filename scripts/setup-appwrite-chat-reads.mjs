import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Client,
  TablesDB,
  TablesDBIndexType,
} from 'node-appwrite';

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const ENV_FILE = path.resolve(SCRIPT_DIRECTORY, '..', '.env');
const DATABASE_ID = 'aura-db';
const TABLE_ID = 'chat_message_reads';
const RESOURCE_WAIT_TIMEOUT_MS = 60_000;
const RESOURCE_POLL_INTERVAL_MS = 1_000;

const REQUIRED_COLUMNS = [
  { key: 'user_id', type: 'varchar', size: 36 },
  { key: 'message_id', type: 'varchar', size: 36 },
  { key: 'conversation_id', type: 'varchar', size: 36 },
];

const REQUIRED_INDEXES = [
  {
    key: 'unique_user_message',
    type: TablesDBIndexType.Unique,
    columns: ['user_id', 'message_id'],
  },
  {
    key: 'user_idx',
    type: TablesDBIndexType.Key,
    columns: ['user_id'],
  },
  {
    key: 'message_idx',
    type: TablesDBIndexType.Key,
    columns: ['message_id'],
  },
  {
    key: 'conversation_idx',
    type: TablesDBIndexType.Key,
    columns: ['conversation_id'],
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

function validateColumn(column, expected) {
  if (
    column.type !== expected.type ||
    column.size !== expected.size ||
    column.array === true ||
    column.required !== true
  ) {
    throw new Error(
      `La columna "${TABLE_ID}.${expected.key}" no coincide con la definición requerida (varchar de tamaño 36, obligatoria). No se modificó.`,
    );
  }
}

async function listColumns(tablesDB) {
  const result = await tablesDB.listColumns({
    databaseId: DATABASE_ID,
    tableId: TABLE_ID,
    total: false,
  });
  return result.columns;
}

async function ensureColumns(tablesDB) {
  let columns = await listColumns(tablesDB);
  let columnsByKey = new Map(columns.map((column) => [column.key, column]));

  for (const expected of REQUIRED_COLUMNS) {
    const existing = columnsByKey.get(expected.key);
    if (existing) {
      validateColumn(existing, expected);
      continue;
    }

    try {
      await tablesDB.createVarcharColumn({
        databaseId: DATABASE_ID,
        tableId: TABLE_ID,
        key: expected.key,
        size: expected.size,
        required: true,
      });
      console.log(`Columna creada: ${TABLE_ID}.${expected.key}.`);
    } catch (error) {
      if (!isConflict(error)) throw error;
      columns = await listColumns(tablesDB);
      columnsByKey = new Map(columns.map((column) => [column.key, column]));
      const concurrentColumn = columnsByKey.get(expected.key);
      if (!concurrentColumn) throw error;
      validateColumn(concurrentColumn, expected);
    }
  }
}

async function waitForColumns(tablesDB) {
  const deadline = Date.now() + RESOURCE_WAIT_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const columns = await listColumns(tablesDB);
    const columnsByKey = new Map(columns.map((column) => [column.key, column]));
    let allAvailable = true;

    for (const expected of REQUIRED_COLUMNS) {
      const column = columnsByKey.get(expected.key);
      if (!column) {
        allAvailable = false;
        continue;
      }

      validateColumn(column, expected);
      if (column.status === 'failed' || column.status === 'stuck') {
        throw new Error(
          `La columna "${TABLE_ID}.${expected.key}" no pudo crearse (estado ${column.status}).`,
        );
      }
      if (column.status !== 'available') allAvailable = false;
    }

    if (allAvailable) {
      console.log(`Columnas disponibles: ${TABLE_ID}.`);
      return;
    }

    await sleep(RESOURCE_POLL_INTERVAL_MS);
  }

  throw new Error(`Tiempo agotado esperando a que las columnas de "${TABLE_ID}" estén disponibles.`);
}

async function listIndexes(tablesDB) {
  const result = await tablesDB.listIndexes({
    databaseId: DATABASE_ID,
    tableId: TABLE_ID,
    total: false,
  });
  return result.indexes;
}

function validateIndex(index, expected) {
  if (
    index.type !== expected.type ||
    index.columns.length !== expected.columns.length ||
    index.columns.some((column, position) => column !== expected.columns[position])
  ) {
    throw new Error(
      `El índice "${TABLE_ID}.${expected.key}" no coincide con la definición requerida. No se modificó.`,
    );
  }
}

async function ensureIndexes(tablesDB) {
  let indexes = await listIndexes(tablesDB);
  let indexesByKey = new Map(indexes.map((index) => [index.key, index]));

  for (const expected of REQUIRED_INDEXES) {
    const existing = indexesByKey.get(expected.key);
    if (existing) {
      validateIndex(existing, expected);
      continue;
    }

    try {
      await tablesDB.createIndex({
        databaseId: DATABASE_ID,
        tableId: TABLE_ID,
        key: expected.key,
        type: expected.type,
        columns: expected.columns,
      });
      console.log(`Índice creado: ${TABLE_ID}.${expected.key}.`);
    } catch (error) {
      if (!isConflict(error)) throw error;
      indexes = await listIndexes(tablesDB);
      indexesByKey = new Map(indexes.map((index) => [index.key, index]));
      const concurrentIndex = indexesByKey.get(expected.key);
      if (!concurrentIndex) throw error;
      validateIndex(concurrentIndex, expected);
    }
  }
}

async function waitForIndexes(tablesDB) {
  const deadline = Date.now() + RESOURCE_WAIT_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const indexes = await listIndexes(tablesDB);
    const indexesByKey = new Map(indexes.map((index) => [index.key, index]));
    let allAvailable = true;

    for (const expected of REQUIRED_INDEXES) {
      const index = indexesByKey.get(expected.key);
      if (!index) {
        allAvailable = false;
        continue;
      }

      validateIndex(index, expected);
      if (index.status === 'failed' || index.status === 'stuck') {
        throw new Error(
          `El índice "${TABLE_ID}.${expected.key}" no pudo crearse (estado ${index.status}).`,
        );
      }
      if (index.status !== 'available') allAvailable = false;
    }

    if (allAvailable) {
      console.log(`Índices disponibles: ${TABLE_ID}.`);
      return;
    }

    await sleep(RESOURCE_POLL_INTERVAL_MS);
  }

  throw new Error(`Tiempo agotado esperando a que los índices de "${TABLE_ID}" estén disponibles.`);
}

async function verifyDatabaseAndExistingTables(tablesDB) {
  const database = await tablesDB.get({ databaseId: DATABASE_ID });
  if (database.enabled !== true) {
    throw new Error(`La base de datos "${DATABASE_ID}" está deshabilitada.`);
  }

  for (const tableId of ['conversations', 'messages']) {
    const table = await tablesDB.getTable({ databaseId: DATABASE_ID, tableId });
    if (
      table.name !== tableId ||
      table.enabled !== true ||
      table.rowSecurity !== true ||
      (table.permissions?.length ?? 0) !== 0
    ) {
      throw new Error(
        `La tabla existente "${tableId}" no cumple la configuración segura requerida. No se modificó.`,
      );
    }
  }
}

async function ensureReadReceiptsTable(tablesDB) {
  let table;
  try {
    table = await tablesDB.getTable({ databaseId: DATABASE_ID, tableId: TABLE_ID });
  } catch (error) {
    if (!isNotFound(error)) throw error;

    try {
      table = await tablesDB.createTable({
        databaseId: DATABASE_ID,
        tableId: TABLE_ID,
        name: TABLE_ID,
        permissions: [],
        rowSecurity: true,
      });
      console.log(`Tabla creada: ${TABLE_ID}.`);
    } catch (createError) {
      if (!isConflict(createError)) throw createError;
      table = await tablesDB.getTable({ databaseId: DATABASE_ID, tableId: TABLE_ID });
    }
  }

  if (
    table.name !== TABLE_ID ||
    table.enabled !== true ||
    table.rowSecurity !== true ||
    (table.permissions?.length ?? 0) !== 0
  ) {
    throw new Error(
      `La tabla "${TABLE_ID}" ya existe con una configuración incompatible. No se modificó.`,
    );
  }
}

async function setup(tablesDB) {
  await verifyDatabaseAndExistingTables(tablesDB);
  await ensureReadReceiptsTable(tablesDB);
  await ensureColumns(tablesDB);
  await waitForColumns(tablesDB);
  await ensureIndexes(tablesDB);
  await waitForIndexes(tablesDB);
  console.log('Configuración incremental de recibos Appwrite completada.');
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
    console.log('Uso: node scripts/setup-appwrite-chat-reads.mjs');
    console.log(`Crea o verifica únicamente ${TABLE_ID} en ${DATABASE_ID}.`);
  } else {
    if (args.length !== 0) {
      throw new Error('Argumentos no válidos. Usa --help para ver el comando disponible.');
    }

    configuration = await loadConfiguration();
    const client = new Client()
      .setEndpoint(configuration.EXPO_PUBLIC_APPWRITE_ENDPOINT)
      .setProject(configuration.EXPO_PUBLIC_APPWRITE_PROJECT_ID)
      .setKey(configuration.APPWRITE_API_KEY);
    await setup(new TablesDB(client));
  }
} catch (error) {
  console.error(`Error: ${sanitizeError(error, configuration)}`);
  process.exitCode = 1;
}
