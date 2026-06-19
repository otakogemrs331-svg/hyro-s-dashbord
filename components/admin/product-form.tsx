'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import type { Category, Product } from '@/lib/types';
import {
  slugify,
  validateProduct,
  formatCurrency,
  type ProductFormErrors,
} from '@/lib/products';
import { StringListInput } from './string-list-input';

interface ProductFormProps {
  productId?: string;
}

export default function ProductForm({ productId }: ProductFormProps) {
  const router = useRouter();
  const isEdit = Boolean(productId);

  const [name, setName] = useState('');
  const [author, setAuthor] = useState('');
  const [genre, setGenre] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [themeTags, setThemeTags] = useState<string[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [features, setFeatures] = useState<string[]>([]);

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<ProductFormErrors>({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const { data: cats, error } = await supabase
          .from('categories')
          .select('*')
          .order('name', { ascending: true });
        if (error) throw error;
        if (cancelled) return;
        setCategories((cats || []) as Category[]);

        if (productId) {
          const { data, error: pErr } = await supabase
            .from('products')
            .select('*')
            .eq('id', productId)
            .maybeSingle();
          if (pErr) throw pErr;
          if (!data) {
            toast.error('Product not found.');
            router.push('/admin/products');
            return;
          }
          const p = data as Product;
          setName(p.name);
          setAuthor(p.author);
          setGenre(p.genre);
          setSlug(p.slug);
          setSlugTouched(true);
          setDescription(p.description);
          setPrice(String(p.price));
          setStock(String(p.stock));
          setCategoryId(p.category_id || '');
          setThemeTags(p.theme_tags || []);
          setImages(p.images || []);
          setFeatures(
            Array.isArray(p.features) ? (p.features as unknown as string[]) : []
          );
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(err instanceof Error ? err.message : 'Failed to load form.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [productId, router]);

  // Auto-generate slug unless the user has manually edited it.
  useEffect(() => {
    if (!slugTouched && name) {
      setSlug(slugify(name));
    }
  }, [name, slugTouched]);

  const values = useMemo(
    () => ({
      name: name.trim(),
      author: author.trim(),
      genre: genre.trim(),
      slug: slug.trim(),
      description: description.trim(),
      price: price === '' ? NaN : Number(price),
      stock: stock === '' ? NaN : Number(stock),
      category_id: categoryId,
      theme_tags: themeTags,
      images,
      features,
    }),
    [name, author, genre, slug, description, price, stock, categoryId, themeTags, images, features]
  );

  const previewSwatch = images[0] || '#0B1916';
  const previewAccent = images[1] || '#D4AF37';

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-cream-muted">
        <Loader2 className="animate-spin mr-3" size={18} />
        <span className="text-xs uppercase tracking-[0.3em]">
          {isEdit ? 'Loading volume…' : 'Preparing form…'}
        </span>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const formErrors = validateProduct(values);
    setErrors(formErrors);
    if (Object.keys(formErrors).length > 0) {
      toast.error('Please complete the required fields before saving.');
      return;
    }

    // Payload matches DB schema exactly:
    // - category_id: uuid FK (required here so storefront filter doesn't drop it)
    // - theme_tags: text[] -> native string array
    // - images: text[] -> native string array
    // - features: jsonb -> JSON array of strings (supabase-js serializes this)
    const payload = {
      name: values.name,
      author: values.author,
      genre: values.genre,
      slug: values.slug,
      description: values.description,
      price: Number(values.price),
      stock: Number(values.stock),
      category_id: values.category_id,
      theme_tags: values.theme_tags,
      images: values.images,
      features: values.features,
      updated_at: new Date().toISOString(),
    };

    setSubmitting(true);
    try {
      if (isEdit && productId) {
        const { error } = await supabase
          .from('products')
          .update(payload)
          .eq('id', productId);
        if (error) throw error;
        toast.success(`"${payload.name}" updated.`);
      } else {
        const { error } = await supabase.from('products').insert(payload);
        if (error) throw error;
        toast.success(`"${payload.name}" added to the library.`);
      }
      router.push('/admin/products');
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save product.';
      // Surface duplicate slug / constraint violations clearly.
      if (/duplicate/i.test(msg) && /slug/i.test(msg)) {
        setErrors((prev) => ({ ...prev, slug: 'This slug is already in use.' }));
        toast.error('A product with this slug already exists.');
      } else {
        toast.error(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-5xl">
      <header className="space-y-3">
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-cream-muted hover:text-gold transition-luxury"
        >
          <ArrowLeft size={12} /> Back to books
        </Link>
        <h1 className="font-serif text-3xl sm:text-4xl font-light text-cream tracking-wide">
          {isEdit ? 'Edit Volume' : 'New Volume'}
        </h1>
        <div className="h-px w-16 bg-gold/60" />
      </header>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: preview */}
        <aside className="lg:col-span-1">
          <div className="lg:sticky lg:top-8 space-y-4">
            <p className="text-[10px] uppercase tracking-[0.3em] text-cream-muted">
              Cover Preview
            </p>
            <div className="relative aspect-[3/4] bg-midnight rounded border border-gold-subtle flex items-center justify-center p-6 overflow-hidden shadow-2xl">
              <div
                className="absolute inset-3 flex flex-col justify-between p-4 border rounded"
                style={{
                  backgroundColor: previewSwatch,
                  borderColor: `${previewAccent}40`,
                }}
              >
                <div className="space-y-1">
                  <span
                    className="text-[10px] uppercase font-bold tracking-[0.2em]"
                    style={{ color: previewAccent }}
                  >
                    Antigravity
                  </span>
                  <h3 className="font-serif text-base font-light text-cream leading-tight line-clamp-4">
                    {name || 'Untitled Volume'}
                  </h3>
                </div>
                <div className="space-y-1">
                  <div className="h-px w-8" style={{ backgroundColor: `${previewAccent}40` }} />
                  <p className="text-[10px] text-cream-muted font-light line-clamp-1">
                    By {author || 'Unknown author'}
                  </p>
                </div>
              </div>
              <div className="absolute top-3 bottom-3 left-3 w-1.5 bg-black/30 blur-[1px] rounded-l" />
            </div>
            <p className="text-[10px] text-cream-muted font-light leading-relaxed">
              The cover uses the first two swatches from Images. The storefront
              filters out any product missing a category, theme tags, or images —
              these fields are enforced below.
            </p>
          </div>
        </aside>

        {/* Right: fields */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded border border-gold-subtle bg-forest/20 p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Field
                label="Title"
                required
                error={errors.name}
                value={name}
                onChange={setName}
                placeholder="The Silent Canopy"
              />
              <Field
                label="Author"
                required
                error={errors.author}
                value={author}
                onChange={setAuthor}
                placeholder="Aria Vance"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Field
                label="Genre"
                required
                error={errors.genre}
                value={genre}
                onChange={setGenre}
                placeholder="Memoir"
              />
              <Field
                label="Slug"
                required
                error={errors.slug}
                value={slug}
                onChange={(v) => {
                  setSlug(v);
                  setSlugTouched(true);
                }}
                placeholder="the-silent-canopy"
              />
            </div>

            <CategorySelect
              categories={categories}
              value={categoryId}
              onChange={setCategoryId}
              error={errors.category_id}
            />

            <div>
              <label className="text-[10px] uppercase tracking-[0.25em] text-gold">
                Description
                <span className="text-red-400 ml-1">*</span>
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="A profound reflection on…"
                className={`mt-2 w-full bg-forest/40 border rounded px-3 py-2.5 text-sm text-cream placeholder:text-cream-muted/50 focus:outline-none transition-luxury ${
                  errors.description
                    ? 'border-red-400/50'
                    : 'border-gold-subtle focus:border-gold'
                }`}
              />
              {errors.description && (
                <p className="text-[11px] text-red-400 mt-1">{errors.description}</p>
              )}
            </div>
          </div>

          <div className="rounded border border-gold-subtle bg-forest/20 p-6 space-y-5">
            <p className="text-[10px] uppercase tracking-[0.3em] text-cream-muted">
              Pricing & Inventory
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Field
                label="Price (USD)"
                required
                error={errors.price}
                value={price}
                onChange={setPrice}
                placeholder="68.00"
                type="number"
                step="0.01"
                min="0"
              />
              <Field
                label="Stock"
                required
                error={errors.stock}
                value={stock}
                onChange={setStock}
                placeholder="5"
                type="number"
                step="1"
                min="0"
              />
            </div>
            {price && !isNaN(Number(price)) && (
              <p className="text-[11px] text-cream-muted font-light">
                Display price: <span className="text-gold">{formatCurrency(Number(price))}</span>
              </p>
            )}
          </div>

          <div className="rounded border border-gold-subtle bg-forest/20 p-6 space-y-6">
            <p className="text-[10px] uppercase tracking-[0.3em] text-cream-muted">
              Metadata & Presentation
            </p>

            <StringListInput
              label="Images / Swatches"
              hint="First two power the cover preview"
              values={images}
              onChange={setImages}
              placeholder="#0A251C or https://…"
              previewColor
              required
              error={errors.images}
            />

            <StringListInput
              label="Theme Tags"
              hint="e.g. trail-reading, survival, deep-woods"
              values={themeTags}
              onChange={setThemeTags}
              placeholder="trail-reading"
              required
              error={errors.theme_tags}
            />

            <StringListInput
              label="Features"
              hint="Stored as JSONB array"
              values={features}
              onChange={setFeatures}
              placeholder="Premium paper"
              required={false}
              error={errors.features}
            />

            {/* Hidden live preview of what gets submitted, useful for debugging payloads */}
            <details className="text-[10px] text-cream-muted/70">
              <summary className="cursor-pointer hover:text-cream-muted transition-luxury">
                Payload preview
              </summary>
              <pre className="mt-2 p-3 bg-midnight/60 border border-gold-subtle rounded overflow-x-auto font-mono text-[10px] leading-relaxed">
{JSON.stringify(
  {
    name: values.name,
    author: values.author,
    genre: values.genre,
    slug: values.slug,
    description: values.description.slice(0, 60) + '…',
    price: values.price,
    stock: values.stock,
    category_id: values.category_id,
    theme_tags: values.theme_tags,
    images: values.images,
    features: values.features,
  },
  null,
  2
)}
              </pre>
            </details>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Link
              href="/admin/products"
              className="px-5 py-3 text-xs uppercase tracking-[0.2em] text-cream-muted hover:text-cream transition-luxury"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 bg-gold text-midnight px-6 py-3 text-xs font-semibold tracking-[0.2em] uppercase hover:bg-gold-light transition-luxury rounded disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Save size={14} />
              )}
              {isEdit ? 'Save Changes' : 'Add to Library'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

/* ---------- small field primitives ---------- */

function Field({
  label,
  value,
  onChange,
  placeholder,
  error,
  required,
  type = 'text',
  step,
  min,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string;
  required?: boolean;
  type?: string;
  step?: string;
  min?: string;
}) {
  return (
    <div className="space-y-2">
      <label className="text-[10px] uppercase tracking-[0.25em] text-gold">
        {label}
        {required && <span className="text-red-400 ml-1">*</span>}
      </label>
      <input
        type={type}
        step={step}
        min={min}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full bg-forest/40 border rounded px-3 py-2.5 text-sm text-cream placeholder:text-cream-muted/50 focus:outline-none transition-luxury ${
          error ? 'border-red-400/50' : 'border-gold-subtle focus:border-gold'
        }`}
      />
      {error && <p className="text-[11px] text-red-400">{error}</p>}
    </div>
  );
}

function CategorySelect({
  categories,
  value,
  onChange,
  error,
}: {
  categories: Category[];
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  return (
    <div className="space-y-2">
      <label className="text-[10px] uppercase tracking-[0.25em] text-gold">
        Category
        <span className="text-red-400 ml-1">*</span>
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full bg-forest/40 border rounded px-3 py-2.5 text-sm text-cream focus:outline-none transition-luxury ${
          error ? 'border-red-400/50' : 'border-gold-subtle focus:border-gold'
        }`}
      >
        <option value="" className="bg-forest text-cream-muted">
          Select a category…
        </option>
        {categories.map((c) => (
          <option key={c.id} value={c.id} className="bg-forest text-cream">
            {c.name}
          </option>
        ))}
      </select>
      <p className="text-[10px] text-cream-muted font-light">
        Foreign key for <code className="text-gold/80">products.category_id</code>. Required so the
        storefront filter keeps this product visible.
      </p>
      {error && <p className="text-[11px] text-red-400">{error}</p>}
    </div>
  );
}
