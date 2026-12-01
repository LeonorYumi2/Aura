import { ExecutionMethod, Query, type Models } from 'react-native-appwrite';

import { appwriteChatSession, type AppwriteChatContext } from '@/infrastructure/appwrite-chat-session';

import { ChatError } from '../domain/chat';

export const CONVERSATIONS = 'conversations';
export const MESSAGES = 'messages';
export const READS = 'chat_message_reads';
const PAGE_SIZE = 100;

export class ChatFunctionError extends Error {
  constructor(readonly status: number, readonly reason: string | undefined) {
    super('Appwrite chat function failed.');
  }
}

export function ensureChatRequest(context: AppwriteChatContext, signal?: AbortSignal) {
  if (signal?.aborted || !appwriteChatSession.isCurrent(context)) {
    throw new ChatError('unavailable', 'El chat ya no pertenece a la sesión activa.');
  }
}

export async function runChatFunction<T>(context: AppwriteChatContext, request: object): Promise<T> {
  ensureChatRequest(context);
  const execution = await context.functions.createExecution({
    functionId: context.functionId,
    body: JSON.stringify(request),
    async: false,
    method: ExecutionMethod.POST,
    headers: { 'content-type': 'application/json' },
  });
  ensureChatRequest(context);

  let response: unknown;
  try {
    response = JSON.parse(execution.responseBody);
  } catch {
    throw new ChatFunctionError(execution.responseStatusCode, undefined);
  }

  if (execution.status !== 'completed' ||
    execution.responseStatusCode < 200 || execution.responseStatusCode >= 300) {
    const reason = response && typeof response === 'object' && 'error' in response &&
      typeof response.error === 'string' ? response.error : undefined;
    throw new ChatFunctionError(execution.responseStatusCode, reason);
  }
  return response as T;
}

export async function listChatRows<Row extends Models.Row>(
  context: AppwriteChatContext,
  tableId: string,
  queries: string[],
  signal?: AbortSignal,
): Promise<Row[]> {
  const result: Row[] = [];
  let cursor: string | undefined;
  do {
    ensureChatRequest(context, signal);
    const { rows } = await context.tables.listRows<Row>({
      databaseId: context.databaseId,
      tableId,
      queries: [...queries, Query.limit(PAGE_SIZE), ...(cursor ? [Query.cursorAfter(cursor)] : [])],
      total: false,
      ttl: 0,
    });
    ensureChatRequest(context, signal);
    result.push(...rows);
    cursor = rows.length === PAGE_SIZE ? rows.at(-1)?.$id : undefined;
  } while (cursor);
  return result;
}
