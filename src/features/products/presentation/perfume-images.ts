import type { ImageSource } from 'expo-image';

/**
 * Static require map of local perfume packshots.
 * Keys match Supabase `image_key` values verbatim (without file extension).
 */
export const PERFUME_IMAGES = {
  'acqua-di-gio': require('@/assets/images/perfumes/acqua-di-gio.jpg'),
  'bleu-de-chanel': require('@/assets/images/perfumes/bleu-de-chanel.jpg'),
  'chance-eau-tendre': require('@/assets/images/perfumes/chance-eau-tendre.jpg'),
  'eros-flame': require('@/assets/images/perfumes/eros-flame.jpg'),
  'libre-intense': require('@/assets/images/perfumes/libre-intense.jpg'),
  'light-blue': require('@/assets/images/perfumes/light-blue.jpg'),
  'miss-dior': require('@/assets/images/perfumes/miss-dior.jpg'),
  sauvage: require('@/assets/images/perfumes/sauvage.jpg'),
} as const satisfies Record<string, ImageSource>;

export type PerfumeImageKey = keyof typeof PERFUME_IMAGES;

/** Resolves a Supabase `image_key` (with or without accidental extension) to a bundled asset. */
export function resolvePerfumeImage(imageKey?: string | null): ImageSource | null {
  if (!imageKey) return null;
  const normalized = imageKey
    .trim()
    .toLowerCase()
    .replace(/\.(jpe?g|png|webp)$/i, '');
  if (normalized in PERFUME_IMAGES) {
    return PERFUME_IMAGES[normalized as PerfumeImageKey];
  }
  return null;
}
