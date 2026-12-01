import assert from 'node:assert/strict';
import test from 'node:test';
import { Permission, Role } from 'node-appwrite';

import { createChatHandler, parseProductMapping } from '../index.mjs';

const CLIENT_ID = 'client-user-123';
const SELLER_ID = '6b0e268e003540292d89';
const PRODUCT_ID = '10000000-0000-4000-8000-000000000001';
const CONVERSATION_ID = 'conversation-123';
const READS_TABLE_ID = 'chat_message_reads';
const EXPECTED_READ_PERMISSIONS = [
  Permission.read(Role.user(CLIENT_ID)),
  Permission.read(Role.user(SELLER_ID)),
];
const EXPECTED_CLIENT_TYPING_PERMISSIONS = [
  Permission.read(Role.user(SELLER_ID)),
  Permission.read(Role.user(CLIENT_ID)),
  Permission.update(Role.user(CLIENT_ID)),
  Permission.delete(Role.user(CLIENT_ID)),
];

const productMapping = Array.from({ length: 8 }, (_, index) => ({
  supabaseProductId: `10000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  sellerAppwriteUserId: SELLER_ID,
  name: `Perfume ${index + 1}`,
  brand: 'Aura Brand',
  imageKey: [
    'acqua-di-gio',
    'bleu-de-chanel',
    'chance-eau-tendre',
    'eros-flame',
    'libre-intense',
    'light-blue',
    'miss-dior',
    'sauvage',
  ][index],
}));

function serializeProductMapping(products = productMapping, sellerId = SELLER_ID) {
  return JSON.stringify({ sellerAppwriteUserId: sellerId, products });
}

function createRequest(operation, extra = {}, authenticatedUserId = CLIENT_ID) {
  return {
    method: 'POST',
    headers: {
      'x-appwrite-user-id': authenticatedUserId,
      'x-appwrite-user-jwt': 'test-user-jwt',
      'x-appwrite-key': 'ephemeral-test-key',
    },
    bodyJson: { operation, ...extra },
  };
}

function createContext(req) {
  return {
    req,
    res: {
      json: (body, status = 200) => ({ body, status }),
    },
    error: () => {},
  };
}

function createHarness({
  labels = ['client'],
  listRows = null,
  conversation = null,
  conversations = null,
  messages = [],
  readReceipts = [],
  accountId = CLIENT_ID,
  extraTable = {},
  createRow = null,
  transactionCalls = [],
  presenceRows = new Map(),
  presenceCalls = [],
} = {}) {
  const conversationRows = conversations ?? (conversation ? [conversation] : []);
  const tablesDB = {
    getTable: async ({ tableId }) => ({
      rowSecurity: true,
      permissions: [],
      ...extraTable[tableId],
    }),
    listRows: async (params) => {
      if (listRows) return listRows(params);
      const rows =
        params.tableId === 'conversations'
          ? conversationRows
          : params.tableId === 'messages'
            ? messages
            : params.tableId === READS_TABLE_ID
              ? readReceipts
              : [];
      return { rows, total: rows.length };
    },
    getRow: async ({ tableId, rowId }) => {
      const rows =
        tableId === 'conversations'
          ? conversationRows
          : tableId === 'messages'
            ? messages
            : tableId === READS_TABLE_ID
              ? readReceipts
              : [];
      const row = rows.find((entry) => entry.$id === rowId);
      if (!row) throw Object.assign(new Error('missing'), { code: 404 });
      return row;
    },
    createRow: async (params) => {
      if (createRow !== undefined && createRow !== null) return createRow(params);
      transactionCalls.push({ method: 'createRow', ...params });
      const row = {
        $id: params.rowId,
        $createdAt: '2026-01-01T00:00:00.000Z',
        $permissions: params.permissions,
        ...params.data,
      };
      if (params.tableId === READS_TABLE_ID) readReceipts.push(row);
      if (params.tableId === 'messages') messages.push(row);
      if (params.tableId === 'conversations') conversationRows.push(row);
      return row;
    },
    updateRow: async (params) => {
      transactionCalls.push({ method: 'updateRow', ...params });
      return {
        ...(conversation ?? {}),
        $permissions: params.permissions ?? conversation?.$permissions,
        ...params.data,
      };
    },
    createTransaction: async (params) => {
      transactionCalls.push({ method: 'createTransaction', ...params });
      return { $id: 'transaction-1' };
    },
    updateTransaction: async (params) => {
      transactionCalls.push({ method: 'updateTransaction', ...params });
      return { $id: params.transactionId };
    },
  };
  const users = {
    get: async ({ userId }) => ({
      $id: userId,
      name: userId === SELLER_ID ? 'Trusted Seller' : 'Trusted Client',
      labels: userId === SELLER_ID ? ['seller'] : labels,
    }),
  };
  const presences = {
    get: async ({ presenceId }) => {
      const presence = presenceRows.get(presenceId);
      if (!presence) throw Object.assign(new Error('missing'), { code: 404 });
      return presence;
    },
    upsert: async (params) => {
      presenceCalls.push({ method: 'upsert', ...params });
      const presence = { ...params, $id: params.presenceId };
      presenceRows.set(params.presenceId, presence);
      return presence;
    },
    delete: async ({ presenceId }) => {
      presenceCalls.push({ method: 'delete', presenceId });
      presenceRows.delete(presenceId);
    },
  };
  const services = {
    account: { get: async () => ({ $id: accountId, name: 'Authenticated Account' }) },
    users,
    tablesDB,
    presences,
  };
  const handler = createChatHandler({
    createServices: () => services,
    loadConfiguration: () => ({ databaseId: 'aura-db', products: productMapping }),
    generateId: () => 'generated-row-id',
    clock: () => new Date('2026-01-02T03:04:05.000Z'),
  });

  return {
    handler,
    tablesDB,
    users,
    services,
    presenceRows,
    presenceCalls,
    transactionCalls,
    readReceipts,
    messages,
  };
}

test('validates exactly eight unique catalog mappings and canonical image keys', () => {
  const parsed = parseProductMapping(serializeProductMapping());
  assert.equal(parsed.length, 8);
  assert.equal(parsed[0].supabaseProductId, PRODUCT_ID);
  assert.equal(parsed[0].sellerAppwriteUserId, SELLER_ID);

  assert.throws(
    () => parseProductMapping(serializeProductMapping(productMapping.slice(1))),
    { code: 'product_mapping_incomplete' },
  );
  assert.throws(
    () =>
      parseProductMapping(
        serializeProductMapping(
          productMapping.map((product, index) =>
            index === 7 ? { ...product, imageKey: 'acqua-di-gio' } : product,
          ),
        ),
      ),
    { code: 'product_mapping_duplicate' },
  );
  assert.throws(
    () =>
      parseProductMapping(
        serializeProductMapping(
          productMapping.map((product, index) =>
            index === 0 ? { ...product, supabaseProductId: 'not-a-uuid' } : product,
          ),
        ),
      ),
    { status: 503, code: 'product_mapping_invalid' },
  );
  assert.throws(
    () => parseProductMapping(JSON.stringify({ products: productMapping })),
    { status: 503, code: 'product_mapping_invalid' },
  );
});

test('creates a conversation from server product metadata and participant read permissions', async () => {
  const calls = [];
  const harness = createHarness({
    createRow: async (params) => {
      calls.push(params);
      return {
        $id: CONVERSATION_ID,
        $permissions: params.permissions,
        ...params.data,
      };
    },
  });

  const response = await harness.handler(
    createContext(createRequest('createOrGetConversation', {
      productId: PRODUCT_ID,
      sellerId: 'attacker-chosen-seller',
      productName: 'Attacker-selected name',
      clientId: 'attacker-selected-client',
    })),
  );

  assert.equal(response.status, 201);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].data.client_id, CLIENT_ID);
  assert.equal(calls[0].data.seller_id, SELLER_ID);
  assert.equal(calls[0].data.product_id, PRODUCT_ID);
  assert.equal(calls[0].data.product_name, 'Perfume 1');
  assert.equal(calls[0].data.product_image_key, 'acqua-di-gio');
  assert.equal(calls[0].data.client_name, 'Trusted Client');
  assert.equal(calls[0].data.seller_name, 'Trusted Seller');
  assert.deepEqual(calls[0].permissions, EXPECTED_READ_PERMISSIONS);
  assert.equal(Object.keys(calls[0].data).includes('permissions'), false);
});

test('recovers the unique conversation when a concurrent create wins', async () => {
  let listCount = 0;
  const existing = {
    $id: CONVERSATION_ID,
    $permissions: EXPECTED_READ_PERMISSIONS,
    product_id: PRODUCT_ID,
    client_id: CLIENT_ID,
    seller_id: SELLER_ID,
    product_name: 'Perfume 1',
    product_brand: 'Aura Brand',
    product_image_key: 'acqua-di-gio',
    client_name: 'Trusted Client',
    seller_name: 'Trusted Seller',
    updated_at: '2026-01-01T00:00:00.000Z',
  };
  const harness = createHarness({
    listRows: async () => {
      listCount += 1;
      return { rows: listCount === 1 ? [] : [existing] };
    },
    createRow: async () => {
      throw Object.assign(new Error('unique index conflict'), { code: 409 });
    },
  });

  const response = await harness.handler(
    createContext(createRequest('createOrGetConversation', { productId: PRODUCT_ID })),
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.conversation.id, CONVERSATION_ID);
  assert.equal(listCount, 2);
});

test('rejects callers without the administrative client label', async () => {
  const harness = createHarness({ labels: ['seller'] });
  const response = await harness.handler(
    createContext(createRequest('createOrGetConversation', { productId: PRODUCT_ID })),
  );

  assert.equal(response.status, 403);
  assert.equal(response.body.error, 'role_not_authorized');
});

test('rejects a request whose authenticated context ID differs from its verified JWT', async () => {
  const harness = createHarness({ accountId: 'different-user-id' });
  const response = await harness.handler(
    createContext(createRequest('createOrGetConversation', { productId: PRODUCT_ID })),
  );

  assert.equal(response.status, 401);
  assert.equal(response.body.error, 'unauthenticated');
});

test('sends a participant-only message and updates activity in one transaction', async () => {
  const conversation = {
    $id: CONVERSATION_ID,
    $permissions: EXPECTED_READ_PERMISSIONS,
    product_id: PRODUCT_ID,
    client_id: CLIENT_ID,
    seller_id: SELLER_ID,
  };
  const calls = [];
  const harness = createHarness({
    conversation,
    transactionCalls: calls,
    createRow: async (params) => {
      calls.push({ method: 'createRow', ...params });
      return {
        $id: 'message-row-1',
        $createdAt: '2026-01-02T03:04:05.000Z',
        ...params.data,
      };
    },
  });

  const response = await harness.handler(
    createContext(
      createRequest('sendMessage', {
        conversationId: CONVERSATION_ID,
        content: 'Hola, ¿puedes contarme más?',
        senderId: SELLER_ID,
      }),
    ),
  );

  assert.equal(response.status, 201);
  assert.equal(response.body.message.senderId, CLIENT_ID);
  assert.equal(response.body.message.content, 'Hola, ¿puedes contarme más?');
  assert.equal(calls.find((call) => call.method === 'createRow').data.sender_id, CLIENT_ID);
  assert.deepEqual(
    calls.find((call) => call.method === 'createRow').permissions,
    EXPECTED_READ_PERMISSIONS,
  );
  assert.equal(
    calls.find((call) => call.method === 'updateRow').data.updated_at,
    '2026-01-02T03:04:05.000Z',
  );
  assert.deepEqual(
    calls.find((call) => call.method === 'updateTransaction' && call.commit),
    { method: 'updateTransaction', transactionId: 'transaction-1', commit: true },
  );
});

test('publishes private typing presence for the authenticated conversation participant', async () => {
  const conversation = {
    $id: CONVERSATION_ID,
    product_id: PRODUCT_ID,
    client_id: CLIENT_ID,
    seller_id: SELLER_ID,
  };
  const harness = createHarness({ conversation });

  const started = await harness.handler(
    createContext(createRequest('setTypingStatus', {
      conversationId: CONVERSATION_ID,
      presenceId: 'typing-presence-1',
      isTyping: true,
    })),
  );

  assert.equal(started.status, 200);
  assert.deepEqual(started.body, { isTyping: true });
  assert.deepEqual(harness.presenceCalls[0], {
    method: 'upsert',
    presenceId: 'typing-presence-1',
    userId: CLIENT_ID,
    status: 'typing',
    expiresAt: '2026-01-02T03:04:15.000Z',
    metadata: { conversationId: CONVERSATION_ID },
    permissions: EXPECTED_CLIENT_TYPING_PERMISSIONS,
  });

  const refreshed = await harness.handler(
    createContext(createRequest('setTypingStatus', {
      conversationId: CONVERSATION_ID,
      presenceId: 'typing-presence-1',
      isTyping: true,
    })),
  );
  assert.equal(refreshed.status, 200);
  assert.equal(harness.presenceCalls[1].method, 'upsert');

  const stopped = await harness.handler(
    createContext(createRequest('setTypingStatus', {
      conversationId: CONVERSATION_ID,
      presenceId: 'typing-presence-1',
      isTyping: false,
    })),
  );

  assert.equal(stopped.status, 200);
  assert.deepEqual(stopped.body, { isTyping: false });
  assert.deepEqual(harness.presenceCalls[2], {
    method: 'delete',
    presenceId: 'typing-presence-1',
  });
  assert.equal(harness.presenceRows.has('typing-presence-1'), false);

  const seller = createHarness({ conversation, accountId: SELLER_ID });
  const sellerStarted = await seller.handler(
    createContext(createRequest('setTypingStatus', {
      conversationId: CONVERSATION_ID,
      presenceId: 'seller-typing-presence',
      isTyping: true,
    }, SELLER_ID)),
  );
  assert.equal(sellerStarted.status, 200);
  assert.deepEqual(seller.presenceCalls[0].permissions, [
    Permission.read(Role.user(CLIENT_ID)),
    Permission.read(Role.user(SELLER_ID)),
    Permission.update(Role.user(SELLER_ID)),
    Permission.delete(Role.user(SELLER_ID)),
  ]);
});

test('rejects typing presence for a nonparticipant and rejects a presence ID owned elsewhere', async () => {
  const conversation = {
    $id: CONVERSATION_ID,
    product_id: PRODUCT_ID,
    client_id: CLIENT_ID,
    seller_id: SELLER_ID,
  };
  const outsiderId = 'unrelated-client';
  const outsider = createHarness({ conversation, accountId: outsiderId });
  const denied = await outsider.handler(
    createContext(createRequest('setTypingStatus', {
      conversationId: CONVERSATION_ID,
      presenceId: 'typing-presence-1',
      isTyping: true,
    }, outsiderId)),
  );

  assert.equal(denied.status, 403);
  assert.equal(denied.body.error, 'conversation_access_denied');
  assert.equal(outsider.presenceCalls.length, 0);

  const collision = createHarness({
    conversation,
    presenceRows: new Map([['typing-presence-1', {
      userId: SELLER_ID,
      metadata: { conversationId: CONVERSATION_ID },
    }]]),
  });
  const collisionResponse = await collision.handler(
    createContext(createRequest('setTypingStatus', {
      conversationId: CONVERSATION_ID,
      presenceId: 'typing-presence-1',
      isTyping: true,
    })),
  );

  assert.equal(collisionResponse.status, 403);
  assert.equal(collisionResponse.body.error, 'presence_access_denied');
  assert.equal(collision.presenceCalls.length, 0);
});

test('allows the configured seller and denies an unrelated labeled client', async () => {
  const conversation = {
    $id: CONVERSATION_ID,
    $permissions: EXPECTED_READ_PERMISSIONS,
    product_id: PRODUCT_ID,
    client_id: CLIENT_ID,
    seller_id: SELLER_ID,
  };
  const seller = createHarness({ conversation, accountId: SELLER_ID });
  const sellerResponse = await seller.handler(
    createContext(
      createRequest(
        'sendMessage',
        { conversationId: CONVERSATION_ID, content: 'Respuesta del vendedor' },
        SELLER_ID,
      ),
    ),
  );
  assert.equal(sellerResponse.status, 201);
  assert.equal(sellerResponse.body.message.senderId, SELLER_ID);

  const outsiderId = 'unrelated-client';
  const outsider = createHarness({ conversation, accountId: outsiderId });
  const outsiderResponse = await outsider.handler(
    createContext(
      createRequest(
        'sendMessage',
        { conversationId: CONVERSATION_ID, content: 'No autorizado' },
        outsiderId,
      ),
    ),
  );
  assert.equal(outsiderResponse.status, 403);
  assert.equal(outsiderResponse.body.error, 'conversation_access_denied');
  assert.equal(
    outsider.transactionCalls.some((call) => call.method === 'createTransaction'),
    false,
  );
});

test('rejects messages outside 1–2000 characters before creating a transaction', async () => {
  const harness = createHarness({
    conversation: {
      $id: CONVERSATION_ID,
      $permissions: EXPECTED_READ_PERMISSIONS,
      product_id: PRODUCT_ID,
      client_id: CLIENT_ID,
      seller_id: SELLER_ID,
    },
  });

  for (const content of ['', '   ', 'x'.repeat(2_001)]) {
    const response = await harness.handler(
      createContext(createRequest('sendMessage', { conversationId: CONVERSATION_ID, content })),
    );
    assert.equal(response.status, 400);
    assert.equal(response.body.error, 'invalid_message_content');
  }

  assert.equal(
    harness.transactionCalls.some((call) => call.method === 'createTransaction'),
    false,
  );
});

test('accepts both ends of the 1–2000 character message range', async () => {
  for (const content of ['x', 'x'.repeat(2_000)]) {
    const harness = createHarness({
      conversation: {
        $id: CONVERSATION_ID,
        $permissions: EXPECTED_READ_PERMISSIONS,
        product_id: PRODUCT_ID,
        client_id: CLIENT_ID,
        seller_id: SELLER_ID,
      },
    });
    const response = await harness.handler(
      createContext(createRequest('sendMessage', { conversationId: CONVERSATION_ID, content })),
    );

    assert.equal(response.status, 201);
    assert.equal(response.body.message.content.length, content.length);
  }
});

test('lists unread counts for participant conversations, excluding own and read messages', async () => {
  const firstConversation = {
    $id: 'conversation-first',
    product_id: PRODUCT_ID,
    client_id: CLIENT_ID,
    seller_id: SELLER_ID,
  };
  const secondConversation = {
    $id: 'conversation-second',
    product_id: productMapping[1].supabaseProductId,
    client_id: CLIENT_ID,
    seller_id: SELLER_ID,
  };
  const unrelatedConversation = {
    $id: 'conversation-unrelated',
    product_id: PRODUCT_ID,
    client_id: 'another-client',
    seller_id: SELLER_ID,
  };
  const harness = createHarness({
    conversations: [firstConversation, secondConversation, unrelatedConversation],
    messages: [
      { $id: 'incoming-unread', conversation_id: firstConversation.$id, sender_id: SELLER_ID },
      { $id: 'own-message', conversation_id: firstConversation.$id, sender_id: CLIENT_ID },
      { $id: 'incoming-read', conversation_id: firstConversation.$id, sender_id: SELLER_ID },
      { $id: 'second-unread', conversation_id: secondConversation.$id, sender_id: SELLER_ID },
      { $id: 'unrelated-unread', conversation_id: unrelatedConversation.$id, sender_id: SELLER_ID },
    ],
    readReceipts: [
      {
        $id: 'read-incoming-read',
        user_id: CLIENT_ID,
        message_id: 'incoming-read',
        conversation_id: firstConversation.$id,
      },
      {
        $id: 'read-for-another-user',
        user_id: 'another-client',
        message_id: 'incoming-unread',
        conversation_id: firstConversation.$id,
      },
    ],
  });

  const response = await harness.handler(
    createContext(createRequest('listUnreadCounts')),
  );

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, {
    counts: [
      { conversationId: firstConversation.$id, count: 1 },
      { conversationId: secondConversation.$id, count: 1 },
    ],
  });
});

test('marks incoming messages with private idempotent receipts', async () => {
  const conversation = {
    $id: CONVERSATION_ID,
    $permissions: EXPECTED_READ_PERMISSIONS,
    product_id: PRODUCT_ID,
    client_id: CLIENT_ID,
    seller_id: SELLER_ID,
  };
  const messages = [
    { $id: 'incoming-message', conversation_id: CONVERSATION_ID, sender_id: SELLER_ID },
  ];
  const calls = [];
  const harness = createHarness({ conversation, messages, transactionCalls: calls });
  const request = createRequest('markMessagesRead', { messageIds: ['incoming-message'] });

  const firstResponse = await harness.handler(createContext(request));
  assert.equal(firstResponse.status, 200);
  assert.deepEqual(firstResponse.body, { marked: 1 });
  assert.equal(harness.readReceipts.length, 1);
  assert.equal(harness.readReceipts[0].user_id, CLIENT_ID);
  assert.equal(harness.readReceipts[0].message_id, 'incoming-message');
  assert.equal(harness.readReceipts[0].conversation_id, CONVERSATION_ID);
  assert.deepEqual(harness.readReceipts[0].$permissions, [
    Permission.read(Role.user(CLIENT_ID)),
  ]);
  assert.ok(harness.readReceipts[0].$id.length <= 36);
  assert.equal(
    calls.find((call) => call.method === 'createRow').transactionId,
    'transaction-1',
  );
  assert.ok(calls.some((call) => call.method === 'updateTransaction' && call.commit));

  const secondResponse = await harness.handler(createContext(request));
  assert.equal(secondResponse.status, 200);
  assert.deepEqual(secondResponse.body, { marked: 0 });
  assert.equal(harness.readReceipts.length, 1);
  assert.equal(
    calls.filter((call) => call.method === 'createTransaction').length,
    1,
  );
});

test('marking the last unread message changes its count from one to zero', async () => {
  const conversation = {
    $id: CONVERSATION_ID,
    $permissions: EXPECTED_READ_PERMISSIONS,
    product_id: PRODUCT_ID,
    client_id: CLIENT_ID,
    seller_id: SELLER_ID,
  };
  const harness = createHarness({
    conversation,
    messages: [
      { $id: 'incoming-message', conversation_id: CONVERSATION_ID, sender_id: SELLER_ID },
    ],
  });

  const before = await harness.handler(
    createContext(createRequest('listUnreadCounts')),
  );
  assert.deepEqual(before.body, {
    counts: [{ conversationId: CONVERSATION_ID, count: 1 }],
  });

  const marked = await harness.handler(
    createContext(
      createRequest('markMessagesRead', { messageIds: ['incoming-message'] }),
    ),
  );
  assert.deepEqual(marked.body, { marked: 1 });

  const after = await harness.handler(
    createContext(createRequest('listUnreadCounts')),
  );
  assert.deepEqual(after.body, { counts: [] });
});

test('validates the whole mark batch before writing and rejects own or duplicate IDs', async () => {
  const conversation = {
    $id: CONVERSATION_ID,
    $permissions: EXPECTED_READ_PERMISSIONS,
    product_id: PRODUCT_ID,
    client_id: CLIENT_ID,
    seller_id: SELLER_ID,
  };
  const harness = createHarness({
    conversation,
    messages: [
      { $id: 'incoming-message', conversation_id: CONVERSATION_ID, sender_id: SELLER_ID },
      { $id: 'own-message', conversation_id: CONVERSATION_ID, sender_id: CLIENT_ID },
    ],
  });

  const invalidMessageResponse = await harness.handler(
    createContext(
      createRequest('markMessagesRead', {
        messageIds: ['incoming-message', 'own-message'],
      }),
    ),
  );
  assert.equal(invalidMessageResponse.status, 400);
  assert.equal(invalidMessageResponse.body.error, 'invalid_message_ids');

  const duplicateIdsResponse = await harness.handler(
    createContext(
      createRequest('markMessagesRead', {
        messageIds: ['incoming-message', 'incoming-message'],
      }),
    ),
  );
  assert.equal(duplicateIdsResponse.status, 400);
  assert.equal(duplicateIdsResponse.body.error, 'invalid_message_ids');

  const overLimitResponse = await harness.handler(
    createContext(
      createRequest('markMessagesRead', {
        messageIds: Array.from({ length: 101 }, (_, index) => `message-${index}`),
      }),
    ),
  );
  assert.equal(overLimitResponse.status, 400);
  assert.equal(overLimitResponse.body.error, 'invalid_message_ids');
  assert.equal(harness.readReceipts.length, 0);
  assert.equal(
    harness.transactionCalls.some((call) => call.method === 'createTransaction'),
    false,
  );
});

test('denies read receipts for another participant and rejects invalid IDs', async () => {
  const foreignConversation = {
    $id: CONVERSATION_ID,
    $permissions: EXPECTED_READ_PERMISSIONS,
    product_id: PRODUCT_ID,
    client_id: 'another-client',
    seller_id: SELLER_ID,
  };
  const harness = createHarness({
    conversation: foreignConversation,
    messages: [
      { $id: 'foreign-message', conversation_id: CONVERSATION_ID, sender_id: SELLER_ID },
    ],
  });

  const denied = await harness.handler(
    createContext(
      createRequest('markMessagesRead', { messageIds: ['foreign-message'] }),
    ),
  );
  assert.equal(denied.status, 403);
  assert.equal(denied.body.error, 'conversation_access_denied');

  const invalid = await harness.handler(
    createContext(
      createRequest('markMessagesRead', { messageIds: ['missing-message'] }),
    ),
  );
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error, 'invalid_message_ids');
  assert.equal(harness.readReceipts.length, 0);
});

test('retries only receipts still missing after an idempotency conflict', async () => {
  const conversation = {
    $id: CONVERSATION_ID,
    $permissions: EXPECTED_READ_PERMISSIONS,
    product_id: PRODUCT_ID,
    client_id: CLIENT_ID,
    seller_id: SELLER_ID,
  };
  const messages = [
    { $id: 'incoming-one', conversation_id: CONVERSATION_ID, sender_id: SELLER_ID },
    { $id: 'incoming-two', conversation_id: CONVERSATION_ID, sender_id: SELLER_ID },
  ];
  const readReceipts = [];
  const calls = [];
  let simulateConcurrentReceipt = true;
  const harness = createHarness({
    conversation,
    messages,
    readReceipts,
    transactionCalls: calls,
    createRow: async (params) => {
      if (params.tableId !== READS_TABLE_ID) throw new Error('unexpected_table');
      if (simulateConcurrentReceipt) {
        simulateConcurrentReceipt = false;
        readReceipts.push({
          $id: 'concurrent-receipt',
          $permissions: [Permission.read(Role.user(CLIENT_ID))],
          ...params.data,
        });
        throw Object.assign(new Error('unique user/message conflict'), { code: 409 });
      }

      const row = {
        $id: params.rowId,
        $permissions: params.permissions,
        ...params.data,
      };
      readReceipts.push(row);
      return row;
    },
  });

  const response = await harness.handler(
    createContext(
      createRequest('markMessagesRead', {
        messageIds: ['incoming-one', 'incoming-two'],
      }),
    ),
  );

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { marked: 1 });
  assert.deepEqual(
    readReceipts.map((receipt) => receipt.message_id).sort(),
    ['incoming-one', 'incoming-two'],
  );
  assert.ok(calls.some((call) => call.method === 'updateTransaction' && call.rollback));
  assert.ok(calls.some((call) => call.method === 'updateTransaction' && call.commit));
});

test('paginates message and receipt rows before computing unread counts', async () => {
  const conversation = {
    $id: CONVERSATION_ID,
    product_id: PRODUCT_ID,
    client_id: CLIENT_ID,
    seller_id: SELLER_ID,
  };
  const messages = Array.from({ length: 101 }, (_, index) => ({
    $id: `incoming-${String(index).padStart(3, '0')}`,
    conversation_id: CONVERSATION_ID,
    sender_id: SELLER_ID,
  }));
  const receipts = messages.map((message, index) => ({
    $id: `receipt-${String(index).padStart(3, '0')}`,
    user_id: CLIENT_ID,
    message_id: message.$id,
    conversation_id: CONVERSATION_ID,
  }));
  const callsByTable = new Map();
  const harness = createHarness({
    conversation,
    listRows: async ({ tableId }) => {
      const page = callsByTable.get(tableId) ?? 0;
      callsByTable.set(tableId, page + 1);
      const rows =
        tableId === 'conversations'
          ? [conversation]
          : tableId === 'messages'
            ? messages
            : receipts;
      return { rows: rows.slice(page * 100, (page + 1) * 100) };
    },
  });

  const response = await harness.handler(
    createContext(createRequest('listUnreadCounts')),
  );

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { counts: [] });
  assert.equal(callsByTable.get('messages'), 2);
  assert.equal(callsByTable.get(READS_TABLE_ID), 2);
});

test('refuses to write if either table loses Row Security or gains table permissions', async () => {
  const harness = createHarness({
    extraTable: { messages: { rowSecurity: false } },
  });
  const response = await harness.handler(
    createContext(createRequest('createOrGetConversation', { productId: PRODUCT_ID })),
  );

  assert.equal(response.status, 503);
  assert.equal(response.body.error, 'table_security_misconfigured');
});

test('preserves base chat when the receipts table is not ready and protects read operations', async () => {
  const harness = createHarness({
    conversation: {
      $id: CONVERSATION_ID,
      $permissions: EXPECTED_READ_PERMISSIONS,
      product_id: PRODUCT_ID,
      client_id: CLIENT_ID,
      seller_id: SELLER_ID,
    },
    extraTable: { [READS_TABLE_ID]: { rowSecurity: false } },
  });

  const sendResponse = await harness.handler(
    createContext(
      createRequest('sendMessage', {
        conversationId: CONVERSATION_ID,
        content: 'Chat base sigue disponible',
      }),
    ),
  );
  assert.equal(sendResponse.status, 201);

  const readsResponse = await harness.handler(
    createContext(createRequest('listUnreadCounts')),
  );
  assert.equal(readsResponse.status, 503);
  assert.equal(readsResponse.body.error, 'table_security_misconfigured');
});
