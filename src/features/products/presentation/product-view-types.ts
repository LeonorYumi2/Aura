import { Flame, Flower2, SunMedium, Trees, type LucideIcon } from 'lucide-react-native';

import type { OlfactoryFamilyKey } from '@/shared/theme';

export type { OlfactoryFamilyKey };

/**
 * Accepts common representations so presentation views connect seamlessly
 * regardless of whether hooks expose English or Spanish gender literals.
 */
export type FragranceGenderInput =
  | 'women'
  | 'men'
  | 'female'
  | 'male'
  | 'unisex'
  | 'mujer'
  | 'hombre'
  | 'femenino'
  | 'masculino';

export type NormalizedGender = 'female' | 'male' | 'unisex';
export type CatalogGenderFilter = 'all' | 'female' | 'male';

export type FragranceCatalogItem = {
  id: string;
  name: string;
  brand: string;
  price: number;
  currency?: string;
  gender: FragranceGenderInput;
  family: OlfactoryFamilyKey;
  imageKey: string | null;
  volumeMl?: number | null;
  concentration?: string | null;
  featured?: boolean;
  isFeatured?: boolean;
};

export type FragranceDetailItem = FragranceCatalogItem & {
  description: string;
  topNotes: readonly string[];
  heartNotes: readonly string[];
  baseNotes: readonly string[];
  /** 1..5 intensity level. */
  intensity: number;
  occasion: string | null;
  volumeMl: number;
  concentration: string;
};

export type SellerConversationPreview = {
  id: string;
  clientName: string;
  productName: string;
  productImageKey?: string | null;
  lastMessagePreview?: string | null;
  updatedAtLabel?: string | null;
  unread?: boolean;
};

export const OLFACTORY_FAMILY_ORDER: readonly OlfactoryFamilyKey[] = [
  'floral',
  'citrus',
  'woody',
  'amber',
];

export const OLFACTORY_FAMILY_META: Record<
  OlfactoryFamilyKey,
  { icon: LucideIcon; tagline: string; shortMood: string }
> = {
  floral: {
    icon: Flower2,
    tagline: 'Pétalos luminosos y elegancia sedosa',
    shortMood: 'Luminosa y delicada',
  },
  citrus: {
    icon: SunMedium,
    tagline: 'Energía fresca de bergamota y brisa',
    shortMood: 'Vibrante y fresca',
  },
  woody: {
    icon: Trees,
    tagline: 'Cedro, sándalo y carácter profundo',
    shortMood: 'Noble y estructurada',
  },
  amber: {
    icon: Flame,
    tagline: 'Resinas cálidas, vainilla y estela intensa',
    shortMood: 'Cálida y envolvente',
  },
};

export function normalizeGender(gender: FragranceGenderInput | string): NormalizedGender {
  const key = gender.trim().toLowerCase();
  if (key === 'female' || key === 'mujer' || key === 'femenino' || key === 'women' || key === 'her') {
    return 'female';
  }
  if (key === 'male' || key === 'hombre' || key === 'masculino' || key === 'men' || key === 'him') {
    return 'male';
  }
  return 'unisex';
}

export function formatGenderLabel(
  gender: FragranceGenderInput | string,
  style: 'catalog' | 'editorial' = 'catalog',
): string {
  const normalized = normalizeGender(gender);
  if (normalized === 'female') return style === 'editorial' ? 'Para ella' : 'Mujer';
  if (normalized === 'male') return style === 'editorial' ? 'Para él' : 'Hombre';
  return 'Unisex';
}

export function matchesGenderFilter(
  itemGender: FragranceGenderInput | string,
  filter: CatalogGenderFilter,
): boolean {
  if (filter === 'all') return true;
  const normalized = normalizeGender(itemGender);
  return normalized === filter || normalized === 'unisex';
}

export function formatFragrancePrice(price: number, currency = 'USD'): string {
  if (!Number.isFinite(price)) return '—';
  try {
    return new Intl.NumberFormat('es-EC', {
      style: 'currency',
      currency,
      minimumFractionDigits: Number.isInteger(price) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(price);
  } catch {
    return `$${price.toFixed(2)}`;
  }
}

export function clampIntensity(level: number): 1 | 2 | 3 | 4 | 5 {
  const rounded = Math.round(Number.isFinite(level) ? level : 3);
  if (rounded <= 1) return 1;
  if (rounded === 2) return 2;
  if (rounded === 3) return 3;
  if (rounded === 4) return 4;
  return 5;
}

const INTENSITY_DESCRIPTORS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Sutil · Estela íntima',
  2: 'Delicada · Presencia suave',
  3: 'Equilibrada · Versátil todo el día',
  4: 'Envolvente · Estela definida',
  5: 'Intensa · Alta proyección',
};

export function formatIntensityDescriptor(level: number): string {
  return INTENSITY_DESCRIPTORS[clampIntensity(level)];
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function extractFirstName(fullName: string): string {
  const clean = fullName.trim();
  if (!clean) return 'bienvenida';
  const [first] = clean.split(/\s+/);
  return first || clean;
}
