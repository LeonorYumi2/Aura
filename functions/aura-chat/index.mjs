import { createHash } from 'node:crypto';
import {
  Account,
  Client,
  ID,
  Permission,
  Presences,
  Query,
  Role,
  TablesDB,
  Users,
} from 'node-appwrite';

const TABLE_CONVERSATIONS = 'conversations';
const TABLE_MESSAGES = 'messages';
const TABLE_MESSAGE_READS = 'chat_message_reads';
const REQUIRED_DATABASE_ID = 'aura-db';
const MAX_MESSAGE_LENGTH = 2_000;
const MAX_READ_MESSAGE_IDS = 100;
const PAGE_SIZE = 100;
const PRODUCT_IMAGE_KEYS = new Set([
  'acqua-di-gio',
  'bleu-de-chanel',
  'chance-eau-tendre',
  'eros-flame',
  'libre-intense',
  'light-blue',
  'miss-dior',
  'sauvage',
]);
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const APPWRITE_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/;

class ChatError extends Error {
  constructor(status, code) {
    super(code);
    this.name = 'ChatError';
    this.status = status;
    this.code = code;
  }
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function requireIdentifier(value, pattern, code, status = 400) {
  if (typeof value !== 'string' || !pattern.test(value)) {
    throw new ChatError(status, code);
  }
  return value;
}

function requireText(value, maxLength, code) {
  if (
    typeof value !== 'string' ||
    value.trim().length === 0 ||
    [...value].length > maxLength
  ) {
    throw new ChatError(503, code);
  }
  return value.trim();
}

export function parseProductMapping(serialized) {
  if (typeof serialized !== 'string' || serialized.length === 0) {
    throw new ChatError(503, 'product_mapping_not_configured');
  }

  let configuration;
  try {
    configuration = JSON.parse(serialized);
  } catch {
    throw new ChatError(503, 'product_mapping_invalid');
  }

  if (!isRecord(configuration) || !Array.isArray(configuration.products)) {
    throw new ChatError(503, 'product_mapping_invalid');
  }
  if (configuration.products.length !== PRODUCT_IMAGE_KEYS.size) {
    throw new ChatError(503, 'product_mapping_incomplete');
  }
  const sellerAppwriteUserId = requireIdentifier(
    configuration.sellerAppwriteUserId,
    APPWRITE_ID_PATTERN,
    'product_mapping_invalid',
    503,
  );

  const seenSupabaseIds = new Set();
  const seenImageKeys = new Set();

  const products = configuration.products.map((product) => {
    if (!isRecord(product)) throw new ChatError(503, 'product_mapping_invalid');

    const supabaseProductId = requireIdentifier(
      product.supabaseProductId,
      UUID_PATTERN,
      'product_mapping_invalid',
      503,
    );
    const name = requireText(product.name, 150, 'product_mapping_invalid');
    const brand = requireText(product.brand, 100, 'product_mapping_invalid');
    const { imageKey } = product;

    if (!PRODUCT_IMAGE_KEYS.has(imageKey)) {
      throw new ChatError(503, 'product_mapping_invalid');
    }

    const normalizedSupabaseId = supabaseProductId.toLowerCase();
    if (
      seenSupabaseIds.has(normalizedSupabaseId) ||
      seenImageKeys.has(imageKey)
    ) {
      throw new ChatError(503, 'product_mapping_duplicate');
    }

    seenSupabaseIds.add(normalizedSupabaseId);
    seenImageKeys.add(imageKey);

    return {
      supabaseProductId: normalizedSupabaseId,
      sellerAppwriteUserId,
      name,
      brand,
      imageKey,
    };
  });

  if (seenImageKeys.size !== PRODUCT_IMAGE_KEYS.size) {
    throw new ChatError(503, 'product_mapping_incomplete');
  }

  return products;
}

function readRuntimeConfiguration() {
  if (process.env.AURA_CHAT_DATABASE_ID !== REQUIRED_DATABASE_ID) {
    throw new ChatError(503, 'database_not_configured');
  }

  return {
    databaseId: REQUIRED_DATABASE_ID,
    products: parseProductMapping(process.env.AURA_CHAT_PRODUCTS_JSON),
  };
}

function createRuntimeServices(req) {
  const endpoint = process.env.APPWRITE_FUNCTION_API_ENDPOINT;
  const projectId = process.env.APPWRITE_FUNCTION_PROJECT_ID;
  const ephemeralKey = req.headers?.['x-appwrite-key'];
  const userJwt = req.headers?.['x-appwrite-user-jwt'];

  if (!endpoint || !projectId || !ephemeralKey) {
    throw new ChatError(503, 'function_runtime_not_configured');
  }
  if (typeof userJwt !== 'string' || userJwt.length === 0) {
    throw new ChatError(401, 'unauthenticated');
  }

  const adminClient = new Client()
    .setEndpoint(endpoint)
    .setProject(projectId)
    .setKey(ephemeralKey);
  const userClient = new Client()
    .setEndpoint(endpoint)
    .setProject(projectId)
    .setJWT(userJwt);

  return {
    account: new Account(userClient),
    users: new Users(adminClient),
    tablesDB: new TablesDB(adminClient),
    presences: new Presences(adminClient),
  };
}

function validateRequestBody(body) {
  if (!isRecord(body)) throw new ChatError(400, 'invalid_request');
  if (
    ![
      'createOrGetConversation',
      'sendMessage',
      'setTypingStatus',
      'listUnreadCounts',
      'markMessagesRead',
    ].includes(body.operation)
  ) {
    throw new ChatError(400, 'unsupported_operation');
  }
  return body;
}

async function authenticate(req, services) {
  const contextUserId = req.headers?.['x-appwrite-user-id'];
  const userId = requireIdentifier(
    contextUserId,
    APPWRITE_ID_PATTERN,
    'unauthenticated',
    401,
  );

  let account;
  try {
    account = await services.account.get();
  } catch (cause) {
    if (Number(cause?.code) === 401) throw new ChatError(401, 'unauthenticated');
    throw cause;
  }

  if (!account?.$id || account.$id !== userId) {
    throw new ChatError(401, 'unauthenticated');
  }

  let user;
  try {
    user = await services.users.get({ userId: account.$id });
  } catch (cause) {
    if (Number(cause?.code) === 404) throw new ChatError(401, 'unauthenticated');
    throw cause;
  }
  if (user.$id !== account.$id) throw new ChatError(401, 'unauthenticated');

  return {
    id: user.$id,
    name: typeof user.name === 'string' ? user.name : '',
    labels: new Set(Array.isArray(user.labels) ? user.labels : []),
  };
}

async function assertRowSecurity(tablesDB, databaseId, requireReadReceipts = false) {
  const tableIds = [TABLE_CONVERSATIONS, TABLE_MESSAGES];
  if (requireReadReceipts) tableIds.push(TABLE_MESSAGE_READS);

  for (const tableId of tableIds) {
    let table;
    try {
      table = await tablesDB.getTable({ databaseId, tableId });
    } catch (cause) {
      if (Number(cause?.code) === 404) {
        throw new ChatError(503, 'table_security_misconfigured');
      }
      throw cause;
    }
    if (table.rowSecurity !== true || (table.permissions?.length ?? 0) !== 0) {
      throw new ChatError(503, 'table_security_misconfigured');
    }
  }
}

function requireRole(user, role) {
  if (!user.labels.has(role)) throw new ChatError(403, 'role_not_authorized');
}

function readPermissions(clientId, sellerId) {
  return [
    ...new Set([
      Permission.read(Role.user(clientId)),
      Permission.read(Role.user(sellerId)),
    ]),
  ];
}

function permissionsMatch(actual, expected) {
  if (!Array.isArray(actual) || actual.length !== expected.length) return false;
  const actualSet = new Set(actual);
  return expected.every((permission) => actualSet.has(permission));
}

async function restrictConversationPermissions(tablesDB, databaseId, conversation) {
  const permissions = readPermissions(conversation.client_id, conversation.seller_id);
  if (permissionsMatch(conversation.$permissions, permissions)) return conversation;

  return tablesDB.updateRow({
    databaseId,
    tableId: TABLE_CONVERSATIONS,
    rowId: conversation.$id,
    permissions,
  });
}

async function findConversation(tablesDB, databaseId, product, clientId) {
  const result = await tablesDB.listRows({
    databaseId,
    tableId: TABLE_CONVERSATIONS,
    queries: [
      Query.equal('product_id', product.supabaseProductId),
      Query.equal('client_id', clientId),
      Query.equal('seller_id', product.sellerAppwriteUserId),
      Query.limit(2),
    ],
    total: false,
    ttl: 0,
  });

  if (result.rows.length > 1) {
    throw new ChatError(409, 'duplicate_conversations_detected');
  }
  return result.rows[0] ?? null;
}

async function getConfiguredSeller(users, sellerId) {
  let seller;
  try {
    seller = await users.get({ userId: sellerId });
  } catch (cause) {
    if (Number(cause?.code) === 404) {
      throw new ChatError(503, 'product_seller_not_configured');
    }
    throw cause;
  }

  if (seller.$id !== sellerId || !seller.labels?.includes('seller')) {
    throw new ChatError(503, 'product_seller_not_configured');
  }
  if (seller.status === false) {
    throw new ChatError(503, 'product_seller_not_configured');
  }
  return seller;
}

function conversationResponse(row) {
  return {
    id: row.$id,
    productId: row.product_id,
    clientId: row.client_id,
    sellerId: row.seller_id,
    productName: row.product_name,
    productBrand: row.product_brand,
    productImageKey: row.product_image_key,
    clientName: row.client_name,
    sellerName: row.seller_name,
    updatedAt: row.updated_at,
  };
}

async function createOrGetConversation({
  body,
  user,
  users,
  tablesDB,
  databaseId,
  products,
  generateId,
  clock,
}) {
  requireRole(user, 'client');
  const requestedProductId = requireIdentifier(
    body.productId,
    UUID_PATTERN,
    'invalid_product_id',
  ).toLowerCase();
  const product = products.find((entry) => entry.supabaseProductId === requestedProductId);
  if (!product) throw new ChatError(404, 'product_not_found');
  if (product.sellerAppwriteUserId === user.id) {
    throw new ChatError(409, 'self_conversation_not_allowed');
  }

  const seller = await getConfiguredSeller(users, product.sellerAppwriteUserId);
  const existing = await findConversation(tablesDB, databaseId, product, user.id);
  if (existing) {
    const secured = await restrictConversationPermissions(tablesDB, databaseId, existing);
    return { status: 200, conversation: conversationResponse(secured) };
  }

  const data = {
    product_id: product.supabaseProductId,
    client_id: user.id,
    seller_id: seller.$id,
    product_name: product.name,
    product_brand: product.brand,
    product_image_key: product.imageKey,
    client_name: [...user.name].slice(0, 100).join(''),
    seller_name: [...(seller.name ?? '')].slice(0, 100).join(''),
    updated_at: clock().toISOString(),
  };
  const permissions = readPermissions(user.id, seller.$id);

  try {
    const row = await tablesDB.createRow({
      databaseId,
      tableId: TABLE_CONVERSATIONS,
      rowId: generateId(),
      data,
      permissions,
    });
    return { status: 201, conversation: conversationResponse(row) };
  } catch (cause) {
    if (Number(cause?.code) !== 409) throw cause;

    const concurrent = await findConversation(tablesDB, databaseId, product, user.id);
    if (!concurrent) throw cause;
    const secured = await restrictConversationPermissions(tablesDB, databaseId, concurrent);
    return { status: 200, conversation: conversationResponse(secured) };
  }
}

function validateMessageContent(content) {
  if (
    typeof content !== 'string' ||
    content.trim().length === 0 ||
    [...content].length > MAX_MESSAGE_LENGTH
  ) {
    throw new ChatError(400, 'invalid_message_content');
  }
}

async function getConversation(tablesDB, databaseId, conversationId) {
  try {
    return await tablesDB.getRow({
      databaseId,
      tableId: TABLE_CONVERSATIONS,
      rowId: conversationId,
    });
  } catch (cause) {
    if (Number(cause?.code) === 404) throw new ChatError(404, 'conversation_not_found');
    throw cause;
  }
}

function authorizeParticipant(user, conversation, product) {
  if (conversation.client_id === conversation.seller_id) {
    throw new ChatError(409, 'invalid_conversation_participants');
  }
  if (
    !product ||
    conversation.product_id !== product.supabaseProductId ||
    conversation.seller_id !== product.sellerAppwriteUserId
  ) {
    throw new ChatError(404, 'conversation_not_found');
  }

  const isClient = conversation.client_id === user.id && user.labels.has('client');
  const isSeller = conversation.seller_id === user.id && user.labels.has('seller');
  if (!isClient && !isSeller) throw new ChatError(403, 'conversation_access_denied');
}

async function listAllRows(tablesDB, databaseId, tableId, filters = []) {
  const rows = [];
  let cursor;

  while (true) {
    const queries = [...filters, Query.limit(PAGE_SIZE)];
    if (cursor) queries.push(Query.cursorAfter(cursor));

    const result = await tablesDB.listRows({
      databaseId,
      tableId,
      queries,
      total: false,
      ttl: 0,
    });

    rows.push(...result.rows);
    if (result.rows.length < PAGE_SIZE) return rows;

    const nextCursor = result.rows[result.rows.length - 1].$id;
    if (typeof nextCursor !== 'string' || nextCursor === cursor) {
      throw new Error('row_pagination_cursor_invalid');
    }
    cursor = nextCursor;
  }
}

async function listActorConversations({
  user,
  tablesDB,
  databaseId,
  products,
}) {
  const filters = [];
  if (user.labels.has('client')) {
    filters.push(Query.equal('client_id', user.id));
  }
  if (user.labels.has('seller')) {
    filters.push(Query.equal('seller_id', user.id));
  }
  if (filters.length === 0) throw new ChatError(403, 'role_not_authorized');

  const conversations = new Map();
  for (const filter of filters) {
    const rows = await listAllRows(
      tablesDB,
      databaseId,
      TABLE_CONVERSATIONS,
      [filter],
    );
    for (const conversation of rows) {
      if (
        conversation.client_id !== user.id &&
        conversation.seller_id !== user.id
      ) {
        continue;
      }
      const product = products.find(
        (entry) => entry.supabaseProductId === conversation.product_id,
      );
      authorizeParticipant(user, conversation, product);
      conversations.set(conversation.$id, conversation);
    }
  }

  return [...conversations.values()];
}

async function listUserReadReceipts(tablesDB, databaseId, userId) {
  const rows = await listAllRows(
    tablesDB,
    databaseId,
    TABLE_MESSAGE_READS,
    [Query.equal('user_id', userId)],
  );
  return rows.filter((row) => row.user_id === userId);
}

async function listUnreadCounts({
  user,
  tablesDB,
  databaseId,
  products,
}) {
  const conversations = await listActorConversations({
    user,
    tablesDB,
    databaseId,
    products,
  });
  if (conversations.length === 0) return [];

  const receipts = await listUserReadReceipts(tablesDB, databaseId, user.id);
  const readConversationByMessage = new Map();
  for (const receipt of receipts) {
    if (readConversationByMessage.has(receipt.message_id)) {
      const existingConversationId = readConversationByMessage.get(receipt.message_id);
      if (existingConversationId !== receipt.conversation_id) {
        throw new Error('duplicate_user_message_read_receipt');
      }
    }
    readConversationByMessage.set(receipt.message_id, receipt.conversation_id);
  }

  const counts = [];
  for (const conversation of conversations) {
    const messages = await listAllRows(
      tablesDB,
      databaseId,
      TABLE_MESSAGES,
      [Query.equal('conversation_id', conversation.$id)],
    );
    let count = 0;
    for (const message of messages) {
      if (
        message.conversation_id !== conversation.$id ||
        message.sender_id === user.id ||
        (message.sender_id !== conversation.client_id &&
          message.sender_id !== conversation.seller_id)
      ) {
        continue;
      }
      if (readConversationByMessage.get(message.$id) !== conversation.$id) {
        count += 1;
      }
    }
    if (count > 0) counts.push({ conversationId: conversation.$id, count });
  }
  return counts;
}

function validateMessageIds(messageIds) {
  if (
    !Array.isArray(messageIds) ||
    messageIds.length > MAX_READ_MESSAGE_IDS ||
    new Set(messageIds).size !== messageIds.length
  ) {
    throw new ChatError(400, 'invalid_message_ids');
  }
  for (const messageId of messageIds) {
    requireIdentifier(messageId, APPWRITE_ID_PATTERN, 'invalid_message_ids');
  }
  return messageIds;
}

function readReceiptRowId(userId, messageId) {
  const digest = createHash('sha256')
    .update(`${userId}\u0000${messageId}`)
    .digest('hex');
  return `read_${digest.slice(0, 31)}`;
}

function mapReadReceiptsByMessage(receipts) {
  const receiptsByMessage = new Map();
  for (const receipt of receipts) {
    const existing = receiptsByMessage.get(receipt.message_id);
    if (existing && existing.conversation_id !== receipt.conversation_id) {
      throw new Error('duplicate_user_message_read_receipt');
    }
    receiptsByMessage.set(receipt.message_id, receipt);
  }
  return receiptsByMessage;
}

async function getMessageToMarkRead(tablesDB, databaseId, messageId) {
  try {
    return await tablesDB.getRow({
      databaseId,
      tableId: TABLE_MESSAGES,
      rowId: messageId,
    });
  } catch (cause) {
    if (Number(cause?.code) === 404) {
      throw new ChatError(400, 'invalid_message_ids');
    }
    throw cause;
  }
}

async function getConversationToMarkRead(tablesDB, databaseId, conversationId) {
  try {
    return await tablesDB.getRow({
      databaseId,
      tableId: TABLE_CONVERSATIONS,
      rowId: conversationId,
    });
  } catch (cause) {
    if (Number(cause?.code) === 404) {
      throw new ChatError(400, 'invalid_message_ids');
    }
    throw cause;
  }
}

async function validateMessagesToMarkRead({
  messageIds,
  user,
  tablesDB,
  databaseId,
  products,
}) {
  const validatedMessages = [];
  for (const messageId of messageIds) {
    const message = await getMessageToMarkRead(tablesDB, databaseId, messageId);
    if (message.$id !== messageId || typeof message.conversation_id !== 'string') {
      throw new ChatError(400, 'invalid_message_ids');
    }

    const conversation = await getConversationToMarkRead(
      tablesDB,
      databaseId,
      message.conversation_id,
    );
    const product = products.find(
      (entry) => entry.supabaseProductId === conversation.product_id,
    );
    if (
      !product ||
      conversation.product_id !== product.supabaseProductId ||
      conversation.seller_id !== product.sellerAppwriteUserId ||
      conversation.client_id === conversation.seller_id
    ) {
      throw new ChatError(400, 'invalid_message_ids');
    }

    authorizeParticipant(user, conversation, product);
    const otherParticipantId =
      conversation.client_id === user.id
        ? conversation.seller_id
        : conversation.client_id;
    if (
      message.sender_id === user.id ||
      message.sender_id !== otherParticipantId
    ) {
      throw new ChatError(400, 'invalid_message_ids');
    }

    validatedMessages.push({ messageId, conversation });
  }
  return validatedMessages;
}

async function persistReadReceipts({
  pendingReceipts,
  userId,
  tablesDB,
  databaseId,
  error,
}) {
  let pending = pendingReceipts;
  let conflictRetries = 0;

  while (pending.length > 0) {
    const transaction = await tablesDB.createTransaction({ ttl: 60 });
    if (!transaction?.$id) throw new Error('transaction_id_missing');

    try {
      for (const receipt of pending) {
        await tablesDB.createRow({
          databaseId,
          tableId: TABLE_MESSAGE_READS,
          rowId: readReceiptRowId(userId, receipt.messageId),
          data: {
            user_id: userId,
            message_id: receipt.messageId,
            conversation_id: receipt.conversation.$id,
          },
          permissions: [Permission.read(Role.user(userId))],
          transactionId: transaction.$id,
        });
      }
      await tablesDB.updateTransaction({
        transactionId: transaction.$id,
        commit: true,
      });
      return pending.length;
    } catch (cause) {
      try {
        await tablesDB.updateTransaction({
          transactionId: transaction.$id,
          rollback: true,
        });
      } catch {
        error('aura-chat could not roll back a failed read receipt transaction');
        throw new Error('read_receipt_transaction_rollback_failed');
      }

      if (Number(cause?.code) !== 409 || conflictRetries >= 3) throw cause;
      conflictRetries += 1;

      const currentReceipts = mapReadReceiptsByMessage(
        await listUserReadReceipts(tablesDB, databaseId, userId),
      );
      pending = pending.filter((receipt) => {
        const existing = currentReceipts.get(receipt.messageId);
        if (existing && existing.conversation_id !== receipt.conversation.$id) {
          throw new Error('read_receipt_conflict');
        }
        return !existing;
      });
    }
  }

  return 0;
}

async function markMessagesRead({
  body,
  user,
  tablesDB,
  databaseId,
  products,
  error,
}) {
  if (!user.labels.has('client') && !user.labels.has('seller')) {
    throw new ChatError(403, 'role_not_authorized');
  }
  const messageIds = validateMessageIds(body.messageIds);
  if (messageIds.length === 0) return 0;

  const validatedMessages = await validateMessagesToMarkRead({
    messageIds,
    user,
    tablesDB,
    databaseId,
    products,
  });
  const receiptsByMessage = mapReadReceiptsByMessage(
    await listUserReadReceipts(tablesDB, databaseId, user.id),
  );
  const pendingReceipts = validatedMessages.filter(({ messageId, conversation }) => {
    const existing = receiptsByMessage.get(messageId);
    if (existing && existing.conversation_id !== conversation.$id) {
      throw new Error('read_receipt_conflict');
    }
    return !existing;
  });

  return persistReadReceipts({
    pendingReceipts,
    userId: user.id,
    tablesDB,
    databaseId,
    error,
  });
}

async function writeMessageTransaction({
  tablesDB,
  databaseId,
  conversation,
  user,
  content,
  generateId,
  clock,
  error,
}) {
  const transaction = await tablesDB.createTransaction({ ttl: 60 });
  if (!transaction?.$id) throw new Error('transaction_id_missing');

  let message;
  try {
    message = await tablesDB.createRow({
      databaseId,
      tableId: TABLE_MESSAGES,
      rowId: generateId(),
      data: {
        conversation_id: conversation.$id,
        sender_id: user.id,
        content,
      },
      permissions: readPermissions(conversation.client_id, conversation.seller_id),
      transactionId: transaction.$id,
    });

    await tablesDB.updateRow({
      databaseId,
      tableId: TABLE_CONVERSATIONS,
      rowId: conversation.$id,
      data: { updated_at: clock().toISOString() },
      transactionId: transaction.$id,
    });

    await tablesDB.updateTransaction({
      transactionId: transaction.$id,
      commit: true,
    });
  } catch (cause) {
    try {
      await tablesDB.updateTransaction({
        transactionId: transaction.$id,
        rollback: true,
      });
    } catch {
      error('aura-chat could not roll back a failed message transaction');
      throw new Error('message_transaction_rollback_failed');
    }
    throw cause;
  }

  return message;
}

async function sendMessage({
  body,
  user,
  tablesDB,
  databaseId,
  products,
  generateId,
  clock,
  error,
}) {
  const conversationId = requireIdentifier(
    body.conversationId,
    APPWRITE_ID_PATTERN,
    'invalid_conversation_id',
  );
  validateMessageContent(body.content);

  const conversation = await getConversation(tablesDB, databaseId, conversationId);
  const product = products.find(
    (entry) => entry.supabaseProductId === conversation.product_id,
  );
  authorizeParticipant(user, conversation, product);

  const securedConversation = await restrictConversationPermissions(
    tablesDB,
    databaseId,
    conversation,
  );
  const message = await writeMessageTransaction({
    tablesDB,
    databaseId,
    conversation: securedConversation,
    user,
    content: body.content,
    generateId,
    clock,
    error,
  });

  return {
    id: message.$id,
    conversationId: message.conversation_id,
    senderId: message.sender_id,
    content: message.content,
    createdAt: message.$createdAt,
  };
}

async function setTypingStatus({
  body,
  user,
  tablesDB,
  presences,
  databaseId,
  products,
  clock,
}) {
  const conversationId = requireIdentifier(
    body.conversationId,
    APPWRITE_ID_PATTERN,
    'invalid_conversation_id',
  );
  const presenceId = requireIdentifier(
    body.presenceId,
    APPWRITE_ID_PATTERN,
    'invalid_presence_id',
  );
  if (typeof body.isTyping !== 'boolean') {
    throw new ChatError(400, 'invalid_typing_status');
  }

  const conversation = await getConversation(tablesDB, databaseId, conversationId);
  const product = products.find((entry) => entry.supabaseProductId === conversation.product_id);
  authorizeParticipant(user, conversation, product);
  const peerId = user.id === conversation.client_id
    ? conversation.seller_id
    : conversation.client_id;

  let existing;
  try {
    existing = await presences.get({ presenceId });
  } catch (cause) {
    if (Number(cause?.code) !== 404) throw cause;
  }

  if (existing && (
    existing.userId !== user.id ||
    existing.metadata?.conversationId !== conversationId
  )) {
    throw new ChatError(403, 'presence_access_denied');
  }

  if (!body.isTyping) {
    if (existing) await presences.delete({ presenceId });
    return false;
  }

  await presences.upsert({
    presenceId,
    userId: user.id,
    status: 'typing',
    expiresAt: new Date(clock().getTime() + 10_000).toISOString(),
    metadata: { conversationId },
    permissions: [
      Permission.read(Role.user(peerId)),
      Permission.read(Role.user(user.id)),
      Permission.update(Role.user(user.id)),
      Permission.delete(Role.user(user.id)),
    ],
  });
  return true;
}

export function createChatHandler({
  createServices = createRuntimeServices,
  loadConfiguration = readRuntimeConfiguration,
  generateId = () => ID.unique(),
  clock = () => new Date(),
} = {}) {
  return async ({ req, res, error = () => {} }) => {
    if (req.method !== 'POST') {
      return res.json({ error: 'method_not_allowed' }, 405);
    }

    let body;
    try {
      body = validateRequestBody(req.bodyJson);
    } catch (cause) {
      if (cause instanceof ChatError) {
        return res.json({ error: cause.code }, cause.status);
      }
      return res.json({ error: 'invalid_request' }, 400);
    }

    try {
      const configuration = loadConfiguration();
      const services = createServices(req);
      const user = await authenticate(req, services);

      await assertRowSecurity(
        services.tablesDB,
        configuration.databaseId,
        body.operation === 'listUnreadCounts' ||
          body.operation === 'markMessagesRead',
      );

      if (body.operation === 'createOrGetConversation') {
        const result = await createOrGetConversation({
          body,
          user,
          users: services.users,
          tablesDB: services.tablesDB,
          databaseId: configuration.databaseId,
          products: configuration.products,
          generateId,
          clock,
        });
        return res.json({ conversation: result.conversation }, result.status);
      }

      if (body.operation === 'sendMessage') {
        const message = await sendMessage({
          body,
          user,
          tablesDB: services.tablesDB,
          databaseId: configuration.databaseId,
          products: configuration.products,
          generateId,
          clock,
          error,
        });
        return res.json({ message }, 201);
      }

      if (body.operation === 'setTypingStatus') {
        const isTyping = await setTypingStatus({
          body,
          user,
          tablesDB: services.tablesDB,
          presences: services.presences,
          databaseId: configuration.databaseId,
          products: configuration.products,
          clock,
        });
        return res.json({ isTyping }, 200);
      }

      if (body.operation === 'listUnreadCounts') {
        const counts = await listUnreadCounts({
          user,
          tablesDB: services.tablesDB,
          databaseId: configuration.databaseId,
          products: configuration.products,
        });
        return res.json({ counts }, 200);
      }

      const marked = await markMessagesRead({
        body,
        user,
        tablesDB: services.tablesDB,
        databaseId: configuration.databaseId,
        products: configuration.products,
        error,
      });
      return res.json({ marked }, 200);
    } catch (cause) {
      if (cause instanceof ChatError) {
        return res.json({ error: cause.code }, cause.status);
      }

      error('aura-chat request failed');
      return res.json({ error: 'internal_error' }, 500);
    }
  };
}

export default createChatHandler();
