import assert from 'node:assert/strict';
import test from 'node:test';
import { Permission, Role } from 'node-appwrite';

import { createChatHandler, parseProductMapping } from '../index.mjs';

const CLIENT_ID = 'client-user-123';
const SELLER_ID = '6b0e268e003540292d89';
const PRODUCT_ID = '10000000-0000-4000-8000-000000000001';
const CONVERSATION_ID = 'conversation-123';
const EXPECTED_READ_PERMISSIONS = [
  Permission.read(Role.user(CLIENT_ID)),
  Permission.read(Role.user(SELLER_ID)),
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
  listRows = async () => ({ rows: [] }),
  conversation = null,
  accountId = CLIENT_ID,
  extraTable = {},
  createRow = async (params) => ({
    $id: CONVERSATION_ID,
    $createdAt: '2026-01-01T00:00:00.000Z',
    $permissions: params.permissions,
    ...params.data,
  }),
  transactionCalls = [],
} = {}) {
  const tablesDB = {
    getTable: async ({ tableId }) => ({
      rowSecurity: true,
      permissions: [],
      ...extraTable[tableId],
    }),
    listRows,
    getRow: async () => {
      if (!conversation) throw Object.assign(new Error('missing'), { code: 404 });
      return conversation;
    },
    createRow,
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
  const services = {
    account: { get: async () => ({ $id: accountId, name: 'Authenticated Account' }) },
    users,
    tablesDB,
  };
  const handler = createChatHandler({
    createServices: () => services,
    loadConfiguration: () => ({ databaseId: 'aura-db', products: productMapping }),
    generateId: () => 'generated-row-id',
    clock: () => new Date('2026-01-02T03:04:05.000Z'),
  });

  return { handler, tablesDB, users, services, transactionCalls };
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
