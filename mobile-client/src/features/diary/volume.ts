import type { MeasureUnit } from '@/domain/types';

// Approximate bulk-density proxies based on USDA FoodData Central household measures.
// Grain products vary by brand and grind; treat these conversions as estimates.
// Source: https://fdc.nal.usda.gov/
export const gramsPerMilliliter: Record<string, number> = {
  'buckwheat-dry': 0.69,
  'oats-dry': 0.41,
  'millet-dry': 0.85,
  'barley-dry': 0.85,
  'semolina-dry': 0.71,
  'wheat-groats-dry': 0.83,
  'bulgur-dry': 0.59,
  'rice-dry': 0.78,
  'rice-round-dry': 0.85,
  'rice-basmati-dry': 0.78,
  'rice-brown-dry': 0.78,
  'rice-parboiled-dry': 0.8,
};

export function supportsVolumeMeasure(productId: string): boolean {
  return Object.hasOwn(gramsPerMilliliter, productId);
}

export function measureToGrams(productId: string, quantity: number, unit: MeasureUnit): number | null {
  if (unit === 'g') return quantity;
  if (!Object.hasOwn(gramsPerMilliliter, productId)) return null;
  const density = gramsPerMilliliter[productId];
  return quantity * density;
}
