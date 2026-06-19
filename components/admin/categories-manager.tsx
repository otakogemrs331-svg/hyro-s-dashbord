'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  X,
  FolderTree,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import type { Category, Product } from '@/lib/types';
import { slugify } from '@/lib/products';

interface CategoryWithCount extends Category {
  productCount: number;
}

export default function CategoriesManager() {
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<CategoryWithCount | 'new' | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name', { ascending: true });
      if (error) throw error;

      const cats = (data || []) as Category[];
      // Count products per category in one query.
      const { data: prods, error: pErr } = await supabase
        .from('products')
        .select('category_id');
      if (pErr) throw pErr;
      const counts = new Map<string, number>();
      for (const p of (prods || []) as Pick<Product, 'category_id'>[]) {
        if (p.category_id) counts.set(p.category_id, (counts.get(p.category_id) || 0) + 1);
      }

      const withCounts: CategoryWithCount[] = cats.map((c) => ({
        ...c,
        productCount: counts.get(c.id) || 0,
      }));
      setCategories(withCounts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load categories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (cat: CategoryWithCount) => {
    if (cat.productCount > 0) {
      toast.error(
        `"${cat.name}" has ${cat.productCount} product(s). Reassign them first.`
      );
      return;
    }
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      const { error } = await supabase.from('categories').delete().eq('id', cat.id);
      if (error) throw error;
      toast.success(`"${cat.name}" removed.`);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete category.');
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-3">
          <p className="text-[10px] uppercase tracking-[0.35em] text-gold">
            Catalog Taxonomy
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-light text-cream tracking-wide">
            Categories
          </h1>
          <div className="h-px w-16 bg-gold/60" />
        </div>
        <button
          onClick={() => setEditing('new')}
          className="inline-flex items-center gap-2 bg-gold text-midnight px-5 py-3 text-xs font-semibold tracking-[0.2em] uppercase hover:bg-gold-light transition-luxury rounded"
        >
          <Plus size={14} /> Add Category
        </button>
      </header>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-cream-muted">
          <Loader2 className="animate-spin mr-3" size={18} />
          <span className="text-xs uppercase tracking-[0.3em]">Loading taxonomy…</span>
        </div>
      ) : error ? (
        <div className="border border-red-400/30 bg-red-400/5 text-red-300 p-6 rounded flex items-start gap-3">
          <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      ) : categories.length === 0 ? (
        <div className="border border-dashed border-gold-subtle rounded py-20 text-center">
          <FolderTree size={28} className="mx-auto text-cream-muted mb-3" />
          <p className="text-sm text-cream-muted font-light">No categories yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="group rounded border border-gold-subtle bg-forest/20 p-6 transition-luxury hover:border-gold/35 hover:bg-forest/40"
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <h3 className="font-serif text-lg text-cream font-light">
                    {cat.name}
                  </h3>
                  <code className="text-[10px] text-gold/70">/{cat.slug}</code>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-luxury">
                  <button
                    onClick={() => setEditing(cat)}
                    className="p-2 text-cream-muted hover:text-gold transition-luxury"
                    aria-label={`Edit ${cat.name}`}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => handleDelete(cat)}
                    className="p-2 text-cream-muted hover:text-red-400 transition-luxury"
                    aria-label={`Delete ${cat.name}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <p className="mt-3 text-xs text-cream-muted font-light leading-relaxed min-h-[32px]">
                {cat.description || 'No description.'}
              </p>
              <div className="mt-4 pt-4 border-t border-gold-subtle/50 flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-[0.2em] text-cream-muted">
                  Volumes
                </span>
                <span className="font-serif text-gold text-lg">
                  {cat.productCount}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <CategoryDialog
          category={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function CategoryDialog({
  category,
  onClose,
  onSaved,
}: {
  category: CategoryWithCount | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(category?.name || '');
  const [slug, setSlug] = useState(category?.slug || '');
  const [slugTouched, setSlugTouched] = useState(Boolean(category));
  const [description, setDescription] = useState(category?.description || '');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<{ name?: string; slug?: string; form?: string }>({});

  useEffect(() => {
    if (!slugTouched && name) setSlug(slugify(name));
  }, [name, slugTouched, slug]);

  const handleSave = async () => {
    const errs: typeof err = {};
    if (!name.trim()) errs.name = 'Required.';
    if (!slug.trim()) errs.slug = 'Required.';
    else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) errs.slug = 'Lowercase + hyphens only.';
    setErr(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim() || null,
      };
      if (category) {
        const { error } = await supabase
          .from('categories')
          .update(payload)
          .eq('id', category.id);
        if (error) throw error;
        toast.success(`"${payload.name}" updated.`);
      } else {
        const { error } = await supabase.from('categories').insert(payload);
        if (error) throw error;
        toast.success(`"${payload.name}" created.`);
      }
      onSaved();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to save.';
      if (/duplicate/i.test(msg) && /slug/i.test(msg)) {
        setErr({ slug: 'This slug is already in use.' });
        toast.error('A category with this slug already exists.');
      } else if (/duplicate/i.test(msg) && /name/i.test(msg)) {
        setErr({ name: 'This name is already in use.' });
        toast.error('A category with this name already exists.');
      } else {
        setErr({ form: msg });
        toast.error(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-forest border border-gold-subtle rounded p-8 space-y-6 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl text-cream font-light">
            {category ? 'Edit Category' : 'New Category'}
          </h2>
          <button
            onClick={onClose}
            className="text-cream-muted hover:text-gold transition-luxury"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-[0.25em] text-gold">
              Name <span className="text-red-400">*</span>
            </label>
            <input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!slugTouched) setSlug(slugify(e.target.value));
              }}
              placeholder="Memoirs"
              className={`w-full bg-midnight/60 border rounded px-3 py-2.5 text-sm text-cream focus:outline-none transition-luxury ${
                err.name ? 'border-red-400/50' : 'border-gold-subtle focus:border-gold'
              }`}
            />
            {err.name && <p className="text-[11px] text-red-400">{err.name}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-[0.25em] text-gold">
              Slug <span className="text-red-400">*</span>
            </label>
            <input
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setSlugTouched(true);
              }}
              placeholder="memoirs"
              className={`w-full bg-midnight/60 border rounded px-3 py-2.5 text-sm text-cream focus:outline-none transition-luxury ${
                err.slug ? 'border-red-400/50' : 'border-gold-subtle focus:border-gold'
              }`}
            />
            {err.slug && <p className="text-[11px] text-red-400">{err.slug}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-[0.25em] text-gold">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Reflective memoirs and solitude journals."
              className="w-full bg-midnight/60 border border-gold-subtle rounded px-3 py-2.5 text-sm text-cream focus:outline-none focus:border-gold transition-luxury"
            />
          </div>
        </div>

        {err.form && <p className="text-[11px] text-red-400">{err.form}</p>}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-cream-muted hover:text-cream transition-luxury"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={submitting}
            className="inline-flex items-center gap-2 bg-gold text-midnight px-6 py-2.5 text-xs font-semibold tracking-[0.2em] uppercase hover:bg-gold-light transition-luxury rounded disabled:opacity-60"
          >
            {submitting && <Loader2 size={14} className="animate-spin" />}
            {category ? 'Save' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  );
}
