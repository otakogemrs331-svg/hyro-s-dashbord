import type { Product, ProductInput } from './types';

/**
 * Build a URL-safe slug from a name.
 * Matches the storefront convention (e.g. "The Silent Canopy" -> "the-silent-canopy").
 */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

const VALID_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Strict front-end validation for the Product form. Mirrors the storefront's
 * hard filters in src/app/products/page.tsx: products missing category_id,
 * theme_tags, or images are silently dropped from the catalog. This ensures
 * every saved product survives those filters and appears on the live site.
 */
export type ProductFormErrors = {
  name?: string;
  author?: string;
  genre?: string;
  slug?: string;
  description?: string;
  price?: string;
  stock?: string;
  category_id?: string;
  images?: string;
  theme_tags?: string;
  features?: string;
};

export function validateProduct(values: ProductInput): ProductFormErrors {
  const errors: ProductFormErrors = {};

  if (!values.name || !values.name.trim()) errors.name = 'Required.';
  if (!values.author || !values.author.trim()) errors.author = 'Required.';
  if (!values.genre || !values.genre.trim()) errors.genre = 'Required.';

  if (!values.slug || !values.slug.trim()) {
    errors.slug = 'Required.';
  } else if (!VALID_SLUG.test(values.slug)) {
    errors.slug = 'Use lowercase letters, numbers and hyphens only.';
  }

  if (!values.description || !values.description.trim())
    errors.description = 'Required.';

  if (values.price === undefined || values.price === null || isNaN(values.price))
    errors.price = 'Required.';
  else if (values.price < 0) errors.price = 'Must be 0 or greater.';

  if (values.stock === undefined || values.stock === null || isNaN(values.stock))
    errors.stock = 'Required.';
  else if (values.stock < 0 || !Number.isInteger(values.stock))
    errors.stock = 'Must be a whole number >= 0.';

  // Category is a required FK — without it the storefront filter drops the product.
  if (!values.category_id) errors.category_id = 'Select a category.';

  // Images array is required — storefront uses images[0]/[1] for cover rendering.
  if (!values.images || values.images.length === 0) {
    errors.images = 'Add at least one image URL or color swatch.';
  } else if (values.images.some((u) => !u.trim())) {
    errors.images = 'Remove empty image entries.';
  }

  // theme_tags required for the storefront theme filter to include the product.
  if (!values.theme_tags || values.theme_tags.length === 0) {
    errors.theme_tags = 'Add at least one theme tag.';
  } else if (values.theme_tags.some((t) => !t.trim())) {
    errors.theme_tags = 'Remove empty theme tags.';
  }

  // features is JSONB — must be an array. Individual entries must parse as strings.
  if (!Array.isArray(values.features)) {
    errors.features = 'Features must be a JSON array.';
  }

  return errors;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(value || 0));
}

export function formatDate(value?: string | null): string {
  if (!value) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(value));
  } catch {
    return '—';
  }
}

export type ProductRow = Product;
