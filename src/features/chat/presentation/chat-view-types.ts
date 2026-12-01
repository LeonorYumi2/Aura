import type { OlfactoryFamilyKey } from '@/shared/theme';

export type ChatViewerRole = 'client' | 'seller';

export type ConversationInboxItem = {
  id: string;
  /** Real name of the counterpart (seller name for client, client name for seller). */
  counterpartName: string;
  productId?: string | null;
  productName: string;
  productBrand?: string | null;
  /** Matches local JPG keys in `assets/images/perfumes/` (without extension). */
  productImageKey?: string | null;
  productFamily?: OlfactoryFamilyKey | null;
  /** Accepts either `lastMessage` (domain `Conversation`) or `lastMessageText`. */
  lastMessage?: string | null;
  unreadCount?: number;
  lastMessageText?: string | null;
  /** ISO 8601 timestamp, Date instance, or pre-formatted time label. */
  lastMessageAt?: string | Date | null;
  updatedAt?: string | Date | null;
};

export type ChatProductContext = {
  id?: string;
  name: string;
  brand?: string | null;
  imageKey?: string | null;
  family?: OlfactoryFamilyKey | null;
  price?: number | null;
  currency?: string;
  volumeMl?: number | null;
  concentration?: string | null;
};

export type ChatMessageDeliveryStatus = 'sending' | 'sent' | 'error';

export type ChatThreadMessage = {
  id: string;
  body: string;
  /** ISO 8601 timestamp or Date instance. */
  sentAt: string | Date;
  /** Explicit ownership flag, or resolved automatically when `senderId` + `currentUserId` are passed. */
  isOwn?: boolean;
  senderId?: string;
  status?: ChatMessageDeliveryStatus;
};

export type ChronologicalTimelineEntry =
  | {
      type: 'date';
      id: string;
      label: string;
    }
  | {
      type: 'message';
      id: string;
      message: ChatThreadMessage;
      groupedWithPrevious: boolean;
      groupedWithNext: boolean;
      timeLabel: string;
    };

export const DEFAULT_CLIENT_QUICK_PROMPTS: readonly string[] = [
  '¿Qué duración tiene sobre la piel?',
  '¿Para qué ocasión la recomiendas?',
  '¿Cómo evolucionan sus notas con las horas?',
  '¿Es adecuada para uso diario?',
];

/** Extracts up to two uppercase initials from a real display name. */
export function extractInitials(fullName?: string | null): string {
  const cleaned = (fullName ?? '').trim();
  if (!cleaned) return 'AU';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

function toValidDate(raw?: string | Date | null): Date | null {
  if (!raw) return null;
  if (raw instanceof Date) {
    return Number.isNaN(raw.getTime()) ? null : raw;
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function sameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isYesterday(date: Date, reference: Date): boolean {
  const yesterday = new Date(reference);
  yesterday.setDate(reference.getDate() - 1);
  return sameCalendarDay(date, yesterday);
}

/** Formats an inbox timestamp concisely without inventing state. */
export function formatInboxTimestamp(raw?: string | Date | null): string | null {
  if (!raw) return null;
  const date = toValidDate(raw);
  if (!date) {
    return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : null;
  }

  const now = new Date();
  if (sameCalendarDay(date, now)) {
    return formatMessageTime(date);
  }
  if (isYesterday(date, now)) {
    return 'Ayer';
  }
  try {
    return new Intl.DateTimeFormat('es-EC', {
      day: 'numeric',
      month: 'short',
    }).format(date);
  } catch {
    return `${date.getDate()}/${date.getMonth() + 1}`;
  }
}

/** Formats a message bubble clock label (`HH:mm`). */
export function formatMessageTime(raw: string | Date): string {
  const date = toValidDate(raw);
  if (!date) return typeof raw === 'string' ? raw : '';
  try {
    return new Intl.DateTimeFormat('es-EC', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  }
}

/** Formats chronological day headers (`Hoy`, `Ayer`, or localized date). */
export function formatDateSeparatorLabel(raw: string | Date): string {
  const date = toValidDate(raw);
  if (!date) return 'Conversación';

  const now = new Date();
  if (sameCalendarDay(date, now)) return 'Hoy';
  if (isYesterday(date, now)) return 'Ayer';

  const includeYear = date.getFullYear() !== now.getFullYear();
  try {
    return new Intl.DateTimeFormat('es-EC', {
      day: 'numeric',
      month: 'long',
      ...(includeYear ? { year: 'numeric' } : {}),
    }).format(date);
  } catch {
    return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
  }
}

const GROUP_WINDOW_MS = 3 * 60 * 1000;

export function resolveMessageOwnership(
  message: ChatThreadMessage,
  currentUserId?: string | null,
): boolean {
  if (typeof message.isOwn === 'boolean') return message.isOwn;
  if (currentUserId && message.senderId) return message.senderId === currentUserId;
  return false;
}

/**
 * Produces chronological day headers and groups consecutive messages from the
 * same author sent within a 3-minute window.
 */
export function buildChronologicalTimeline(
  messages: readonly ChatThreadMessage[],
  currentUserId?: string | null,
): ChronologicalTimelineEntry[] {
  if (messages.length === 0) return [];

  const entries: ChronologicalTimelineEntry[] = [];
  let lastDayKey = '';

  for (let i = 0; i < messages.length; i += 1) {
    const current = messages[i];
    const currentOwn = resolveMessageOwnership(current, currentUserId);
    const normalizedCurrent: ChatThreadMessage =
      current.isOwn === currentOwn ? current : { ...current, isOwn: currentOwn };

    const currentDate = toValidDate(current.sentAt);
    const dayKey = currentDate
      ? `${currentDate.getFullYear()}-${currentDate.getMonth()}-${currentDate.getDate()}`
      : 'unknown-day';

    if (dayKey !== lastDayKey) {
      entries.push({
        type: 'date',
        id: `date-${dayKey}-${current.id}`,
        label: formatDateSeparatorLabel(current.sentAt),
      });
      lastDayKey = dayKey;
    }

    const prev = i > 0 ? messages[i - 1] : null;
    const next = i < messages.length - 1 ? messages[i + 1] : null;
    const prevOwn = prev ? resolveMessageOwnership(prev, currentUserId) : false;
    const nextOwn = next ? resolveMessageOwnership(next, currentUserId) : false;
    const prevDate = prev ? toValidDate(prev.sentAt) : null;
    const nextDate = next ? toValidDate(next.sentAt) : null;

    const groupedWithPrevious = Boolean(
      prev &&
        prevOwn === currentOwn &&
        currentDate &&
        prevDate &&
        sameCalendarDay(currentDate, prevDate) &&
        Math.abs(currentDate.getTime() - prevDate.getTime()) <= GROUP_WINDOW_MS,
    );

    const groupedWithNext = Boolean(
      next &&
        nextOwn === currentOwn &&
        currentDate &&
        nextDate &&
        sameCalendarDay(currentDate, nextDate) &&
        Math.abs(nextDate.getTime() - currentDate.getTime()) <= GROUP_WINDOW_MS,
    );

    entries.push({
      type: 'message',
      id: current.id,
      message: normalizedCurrent,
      groupedWithPrevious,
      groupedWithNext,
      timeLabel: formatMessageTime(current.sentAt),
    });
  }

  return entries;
}
