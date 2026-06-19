'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus, Search, Pencil, Trash2, Loader2, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import type { Category, Product } from '@/lib/types';
import { formatCurrency } from '@/lib/products';

export default function ProductsTable() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [{ data, error }, cats] = await Promise.all([
        supabase
          .from('products')
          .select('*')
          .order('created_at', { ascending: false, nullsFirst: false }),
        supabase.from('categories').select('*').order('name', { ascending: true }),
      ]);
      if (error) throw error;
      if (cats.error) throw cats.error;
      setProducts((data || []) as Product[]);
      setCategories((cats.data || []) as Category[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load products.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const categoryMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of categories) m.set(c.id, c.name);
    return m;
  }, [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q) ||
        p.genre.toLowerCase().includes(q)
    );
  }, [products, search]);

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    setDeletingId(id);
    try {
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
      toast.success(`"${name}" removed from catalog.`);
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to delete product.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-cream-muted">
        <Loader2 className="animate-spin mr-3" size={18} />
        <span className="text-xs uppercase tracking-[0.3em]">Loading catalog…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="border border-red-400/30 bg-red-400/5 text-red-300 p-6 rounded flex items-start gap-3">
        <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
        <div>
          <p className="text-sm font-medium">Failed to load products</p>
          <p className="text-xs mt-1 text-red-300/80">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-3">
          <p className="text-[10px] uppercase tracking-[0.35em] text-gold">
            Catalog Management
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-light text-cream tracking-wide">
            Products
          </h1>
          <div className="h-px w-16 bg-gold/60" />
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-2 bg-gold text-midnight px-5 py-3 text-xs font-semibold tracking-[0.2em] uppercase hover:bg-gold-light transition-luxury rounded"
        >
          <Plus size={14} /> Add Product
        </Link>
      </header>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search
            size={14}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cream-muted"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, author or genre…"
            className="w-full bg-forest/40 border border-gold-subtle rounded pl-10 pr-4 py-2.5 text-xs text-cream placeholder:text-cream-muted/60 focus:outline-none focus:border-gold transition-luxury"
          />
        </div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-cream-muted">
          {filtered.length} of {products.length} volumes
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="border border-dashed border-gold-subtle rounded py-20 text-center">
          <p className="text-sm text-cream-muted font-light">
            {products.length === 0
              ? 'The catalog is empty. Add your first volume.'
              : 'No volumes match your search.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded border border-gold-subtle">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-forest/60 text-cream-muted text-[10px] uppercase tracking-[0.2em]">
                <th className="text-left px-5 py-3 font-medium">Volume</th>
                <th className="text-left px-5 py-3 font-medium">Category</th>
                <th className="text-left px-5 py-3 font-medium">Genre</th>
                <th className="text-right px-5 py-3 font-medium">Price</th>
                <th className="text-right px-5 py-3 font-medium">Stock</th>
                <th className="text-right px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold-subtle/50">
              {filtered.map((p) => {
                const swatch = p.images?.[0] || '#0B1916';
                return (
                  <tr
                    key={p.id}
                    className="bg-forest/15 hover:bg-forest/40 transition-luxury"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-4">
                        <span
                          className="h-10 w-8 rounded border border-gold-subtle flex-shrink-0"
                          style={{ backgroundColor: swatch }}
                          aria-hidden
                        />
                        <div className="min-w-0">
                          <Link
                            href={`/admin/products/${p.id}`}
                            className="text-cream font-serif text-base hover:text-gold transition-luxury block truncate"
                          >
                            {p.name}
                          </Link>
                          <p className="text-[11px] text-cream-muted">
                            by {p.author}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-cream-muted">
                      {p.category_id ? (
                        categoryMap.get(p.category_id) || (
                          <span className="text-red-400">— missing —</span>
                        )
                      ) : (
                        <span className="text-red-400">— missing —</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-cream-muted">{p.genre}</td>
                    <td className="px-5 py-4 text-right font-serif text-gold">
                      {formatCurrency(p.price)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <span
                        className={
                          p.stock === 0
                            ? 'text-red-400'
                            : p.stock <= 5
                            ? 'text-gold'
                            : 'text-cream-muted'
                        }
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/admin/products/${p.id}`}
                          className="p-2 text-cream-muted hover:text-gold transition-luxury"
                          aria-label={`Edit ${p.name}`}
                        >
                          <Pencil size={14} />
                        </Link>
                        <button
                          onClick={() => handleDelete(p.id, p.name)}
                          disabled={deletingId === p.id}
                          className="p-2 text-cream-muted hover:text-red-400 transition-luxury disabled:opacity-50"
                          aria-label={`Delete ${p.name}`}
                        >
                          {deletingId === p.id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Trash2 size={14} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
