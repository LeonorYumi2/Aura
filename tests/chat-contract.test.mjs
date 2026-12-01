import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const source = readFileSync(filename, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  module._compile(compiled.outputText, filename);
};

const { createChatUseCases } = require('../src/features/chat/application/chat-use-cases.ts');
const { createChatActivityUseCases } = require('../src/features/chat/application/chat-activity-use-cases.ts');
const { ChatError } = require('../src/features/chat/domain/chat.ts');
const supabaseMappers = require('../src/features/chat/data/chat-mappers.ts');
const appwriteMappers = require('../src/features/chat/data/appwrite-chat-mappers.ts');

const conversation = {
  id: 'conversation-1',
  productId: 'product-1',
  productName: 'Aura No. 1',
  productBrand: 'Aura',
  productImageKey: 'aura-no-1',
  clientId: 'client-1',
  sellerId: 'seller-1',
  counterpartName: 'Other participant',
  lastMessage: null,
  lastMessageAt: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const message = {
  id: 'message-1',
  conversationId: conversation.id,
  senderId: 'client-1',
  body: 'Hello',
  sentAt: '2026-01-01T00:00:00.000Z',
};

function createChatRepositoryDouble() {
  const calls = [];
  const repository = {
    subscriptions: 0,
    async openForProduct(...args) {
      calls.push(['openForProduct', ...args]);
      return conversation;
    },
    async listConversations(...args) {
      calls.push(['listConversations', ...args]);
      return [conversation];
    },
    async listMessages(...args) {
      calls.push(['listMessages', ...args]);
      return [message];
    },
    async send(...args) {
      calls.push(['send', ...args]);
      return message;
    },
    subscribe(...args) {
      this.subscriptions += 1;
      calls.push(['subscribe', ...args.slice(0, 1)]);
      return () => calls.push(['unsubscribe']);
    },
    subscribeToConversations(...args) {
      this.subscriptions += 1;
      calls.push(['subscribeToConversations', ...args.slice(0, 1)]);
      return () => calls.push(['unsubscribeConversations']);
    },
  };
  return { repository, calls };
}

test('chat use cases delegate through the ChatRepository contract', async () => {
  const { repository, calls } = createChatRepositoryDouble();
  const useCases = createChatUseCases(repository);
  const controller = new AbortController();

  assert.equal(await useCases.openConversation(' product-1 ', ' client-1 '), conversation);
  assert.deepEqual(await useCases.listConversations('client-1', controller.signal), [conversation]);
  assert.deepEqual(await useCases.listMessages('conversation-1', controller.signal), [message]);
  assert.equal(await useCases.sendMessage(' conversation-1 ', ' client-1 ', ' Hello '), message);
  assert.equal(calls[0][0], 'openForProduct');
  assert.deepEqual(calls[0].slice(1), ['product-1', 'client-1']);
  assert.deepEqual(calls[3], ['send', 'conversation-1', 'client-1', 'Hello']);

  const onMessage = () => {};
  const onChange = () => {};
  const unsubscribe = useCases.subscribeToMessages('conversation-1', onMessage);
  const unsubscribeConversations = useCases.subscribeToConversations('client-1', onChange);
  assert.equal(repository.subscriptions, 2);
  unsubscribe();
  unsubscribeConversations();
  assert.equal(calls.at(-2)[0], 'unsubscribe');
  assert.equal(calls.at(-1)[0], 'unsubscribeConversations');
});

test('chat use cases reject empty IDs and messages outside the trimmed 1–2000 code-point range', async () => {
  const useCases = createChatUseCases(createChatRepositoryDouble().repository);

  await assert.rejects(useCases.openConversation('  ', 'client-1'), { code: 'invalid-context' });
  await assert.rejects(useCases.openConversation('product-1', '\t'), { code: 'invalid-context' });
  await assert.rejects(useCases.sendMessage(' ', 'client-1', 'Hello'), { code: 'invalid-context' });
  await assert.rejects(useCases.sendMessage('conversation-1', ' ', 'Hello'), { code: 'invalid-context' });
  await assert.rejects(useCases.sendMessage('conversation-1', 'client-1', '  '), { code: 'invalid-message' });
  await assert.rejects(
    useCases.sendMessage('conversation-1', 'client-1', '🙂'.repeat(2001)),
    { code: 'invalid-message' },
  );
  assert.equal(
    await useCases.sendMessage('conversation-1', 'client-1', '🙂'.repeat(2000)),
    message,
  );
});

test('chat use cases preserve repository failures instead of returning success-shaped fallbacks', async () => {
  const failure = new ChatError('open-failed', 'Open failed.');
  const repository = createChatRepositoryDouble().repository;
  repository.openForProduct = async () => { throw failure; };
  const useCases = createChatUseCases(repository);

  await assert.rejects(useCases.openConversation('product-1', 'client-1'), (error) => error === failure);
});

test('activity use cases deduplicate read IDs, skip empty writes, and preserve repository method context', async () => {
  const calls = [];
  const repository = {
    async listUnread(signal) {
      calls.push(['listUnread', signal]);
      return [];
    },
    async markRead(userId, messageIds) {
      calls.push(['markRead', userId, messageIds]);
    },
    observeUnread(userId) {
      assert.equal(this, repository);
      calls.push(['observeUnread', userId]);
      return () => {};
    },
    openTyping(conversationId) {
      assert.equal(this, repository);
      calls.push(['openTyping', conversationId]);
      return { publish() {}, close() {} };
    },
  };
  const useCases = createChatActivityUseCases(repository);
  const signal = new AbortController().signal;

  assert.deepEqual(await useCases.listUnread(signal), []);
  await useCases.markRead('client-1', ['message-1', 'message-1', 'message-2']);
  await useCases.markRead('client-1', []);
  useCases.observeUnread('client-1', () => {}, () => {});
  useCases.openTyping('conversation-1', 'client-1', () => {}, () => {});

  assert.deepEqual(calls[0], ['listUnread', signal]);
  assert.deepEqual(calls[1], ['markRead', 'client-1', ['message-1', 'message-2']]);
  assert.equal(calls.filter(([name]) => name === 'markRead').length, 1);
});

test('provider mappers normalize persisted rows into the shared conversation and message shape', () => {
  const supabaseConversation = supabaseMappers.mapConversation({
    id: 'conversation-1',
    product_id: 'product-1',
    product_name: 'Aura No. 1',
    product_brand: 'Aura',
    product_image_key: null,
    client_id: 'client-supabase',
    seller_id: 'seller-supabase',
    counterpart_name: 'Seller',
    last_message: 'Hello',
    last_message_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  });
  const supabaseMessage = supabaseMappers.mapMessage({
    id: 'message-1',
    conversation_id: 'conversation-1',
    sender_id: 'client-supabase',
    content: 'Hello',
    created_at: '2026-01-01T00:00:00.000Z',
  });
  const identity = { supabaseId: 'client-supabase', appwriteId: 'client-appwrite' };
  const appwriteConversation = appwriteMappers.mapConversation({
    id: 'conversation-1',
    productId: 'product-1',
    productName: 'Aura No. 1',
    productBrand: 'Aura',
    productImageKey: null,
    clientId: 'client-appwrite',
    sellerId: 'seller-appwrite',
    clientName: 'Client',
    sellerName: 'Seller',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }, identity);
  const appwriteMessage = appwriteMappers.mapMessageRow({
    $id: 'message-1',
    $createdAt: '2026-01-01T00:00:00.000Z',
    conversation_id: 'conversation-1',
    sender_id: 'client-appwrite',
    content: 'Hello',
  }, identity);

  assert.equal(supabaseConversation.productId, appwriteConversation.productId);
  assert.equal(supabaseConversation.clientId, 'client-supabase');
  assert.equal(appwriteConversation.clientId, 'client-supabase');
  assert.equal(appwriteConversation.sellerId, 'appwrite:seller-appwrite');
  assert.equal(appwriteConversation.counterpartName, 'Seller');
  assert.deepEqual(supabaseMessage, {
    ...message,
    senderId: 'client-supabase',
  });
  assert.deepEqual(appwriteMessage, supabaseMessage);
});
