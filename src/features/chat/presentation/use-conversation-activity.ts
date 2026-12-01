import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { chatActivityUseCases } from '@/di/chat';

import type { TypingChannel } from '../domain/chat-activity';
import { useChatUnread } from './chat-unread-provider';

const TYPING_INTERVAL = 1200;
const TYPING_IDLE = 3000;
const REMOTE_EXPIRY = 4200;

function subscribeToAppState(listener: () => void) {
  const subscription = AppState.addEventListener('change', listener);
  return () => subscription.remove();
}

function isForeground() {
  return AppState.currentState === 'active';
}

function isServerForeground() {
  return false;
}

export function useChatForeground() {
  return useSyncExternalStore(subscribeToAppState, isForeground, isServerForeground);
}

export function useReadVisibleMessages(enabled: boolean, realtimeStatus: string) {
  const { markRead } = useChatUnread();
  const [visibleIds, setVisibleIds] = useState<string[]>([]);
  const acknowledged = useRef(new Set<string>());

  useEffect(() => {
    if (!enabled) return;
    const recorded = acknowledged.current;
    const pending = [...new Set(visibleIds)].filter((id) => !recorded.has(id));
    if (pending.length === 0) return;

    for (const id of pending) recorded.add(id);
    void markRead(pending).catch(() => {
      // A later visibility or connection change can retry this idempotent write.
      for (const id of pending) recorded.delete(id);
    });
  }, [enabled, markRead, realtimeStatus, visibleIds]);

  return setVisibleIds;
}

export function useConversationTyping(
  conversationId: string | undefined,
  userId: string,
  counterpartId: string | undefined,
  enabled: boolean,
) {
  const scope = useMemo(() => enabled && conversationId && counterpartId
    ? { conversationId, userId, counterpartId }
    : null, [conversationId, counterpartId, enabled, userId]);
  const [typingScope, setTypingScope] = useState<typeof scope>(null);
  const notify = useRef<((hasText: boolean) => void) | null>(null);
  const setTyping = useCallback((hasText: boolean) => notify.current?.(hasText), []);

  useEffect(() => {
    if (!scope) return;
    let remoteTimer: ReturnType<typeof setTimeout> | undefined;
    let localTimer: ReturnType<typeof setTimeout> | undefined;
    let firstSignalTimer: ReturnType<typeof setTimeout> | undefined;
    let lastSignalAt = Number.NEGATIVE_INFINITY;
    let announced = false;

    function clearRemote() {
      clearTimeout(remoteTimer);
      setTypingScope((current) => current === scope ? null : current);
    }

    let channel: TypingChannel;
    try {
      channel = chatActivityUseCases.openTyping(
        scope.conversationId,
        scope.userId,
        (event) => {
          if (event.senderId !== scope.counterpartId) return;
          clearRemote();
          if (event.isTyping) {
            setTypingScope(scope);
            remoteTimer = setTimeout(clearRemote, REMOTE_EXPIRY);
          }
        },
        (connection) => { if (connection === 'disconnected') clearRemote(); },
      );
    } catch {
      return;
    }

    function signal() {
      firstSignalTimer = undefined;
      announced = true;
      lastSignalAt = Date.now();
      channel.publish(true);
    }

    function stop() {
      clearTimeout(firstSignalTimer);
      clearTimeout(localTimer);
      firstSignalTimer = undefined;
      if (announced) channel.publish(false);
      announced = false;
    }

    notify.current = (hasText) => {
      if (!hasText) {
        stop();
        return;
      }

      const delay = lastSignalAt + TYPING_INTERVAL - Date.now();
      if (delay <= 0) signal();
      else if (!announced && firstSignalTimer === undefined) {
        firstSignalTimer = setTimeout(signal, delay);
      }

      clearTimeout(localTimer);
      localTimer = setTimeout(stop, TYPING_IDLE);
    };

    return () => {
      notify.current = null;
      clearTimeout(remoteTimer);
      stop();
      channel.close();
    };
  }, [scope]);

  return { isTyping: scope !== null && typingScope === scope, setTyping };
}
