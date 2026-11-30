/** Pure domain model. Must not import React Native, Expo or any SDK. */

export type OlfactoryFamily = 'floral' | 'citrus' | 'woody' | 'amber';

export type Fragrance = {
  id: string;
  sellerId: string;
  name: string;
  family: OlfactoryFamily;
  description: string;
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
};

/** Contract implemented in `data/`. */
export interface ProductRepository {
  list(filter?: { family?: OlfactoryFamily }): Promise<Fragrance[]>;
  getById(id: string): Promise<Fragrance | null>;
  listBySeller(sellerId: string): Promise<Fragrance[]>;
}
