'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Package,
  DollarSign,
  ShoppingBag,
  AlertTriangle,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { StatCard } from '@/components/admin/stat-card';
import { formatCurrency, formatDate } from '@/lib/products';

interface DashboardStats {
  productCount: number;
  totalInventoryValue: number;
  orderCount: number;
  revenue: number;
  lowStock: {
    id: string;
    name: string;
    stock: number;
  }[];
  recentOrders: {
    id: string;
    customer_name: string;
    status: string;
    total_amount: number;
    created_at: string | null;
  }[];
}

const STATUS_STYLES: Record<string, string> = {
  pending: 'text-gold bg-gold/10 border-gold/30',
  paid: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/30',
  shipped: 'text-sage bg-sage/10 border-sage/30',
  cancelled: 'text-red-400 bg-red-400/10 border-red-400/30',
};

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [products, orders] = await Promise.all([
          supabase.from('products').select('id, name, price, stock'),
          supabase.from('orders').select('id, customer_name, status, total_amount, created_at'),
        ]);

        if (products.error) throw products.error;
        if (orders.error) throw orders.error;

        const productList = (products.data || []) as {
          id: string;
          name: string;
          price: number;
          stock: number;
        }[];
        const orderList = (orders.data || []) as {
          id: string;
          customer_name: string;
          status: string;
          total_amount: number;
          created_at: string | null;
        }[];

        const totalInventoryValue = productList.reduce(
          (sum, p) => sum + Number(p.price || 0) * Number(p.stock || 0),
          0
        );
        const revenue = orderList
          .filter((o) => o.status === 'paid' || o.status === 'shipped')
          .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

        const lowStock = productList
          .filter((p) => Number(p.stock) <= 5)
          .sort((a, b) => a.stock - b.stock)
          .slice(0, 5)
          .map((p) => ({ id: p.id, name: p.name, stock: p.stock }));

        const recentOrders = [...orderList]
          .sort(
            (a, b) =>
              new Date(b.created_at || 0).getTime() -
              new Date(a.created_at || 0).getTime()
          )
          .slice(0, 5);

        if (cancelled) return;
        setStats({
          productCount: productList.length,
          totalInventoryValue,
          orderCount: orderList.length,
          revenue,
          lowStock,
          recentOrders,
        });
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load stats.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-cream-muted">
        <Loader2 className="animate-spin mr-3" size={18} />
        <span className="text-xs uppercase tracking-[0.3em]">Loading atelier data…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="border border-red-400/30 bg-red-400/5 text-red-300 p-6 rounded">
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-12 animate-fade-in">
      <header className="space-y-3">
        <p className="text-[10px] uppercase tracking-[0.35em] text-gold">
          Control Room
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-light text-cream tracking-wide">
          Atelier Overview
        </h1>
        <div className="h-px w-16 bg-gold/60" />
      </header>

      {/* Stat grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatCard
          label="Catalog Titles"
          value={String(stats!.productCount)}
          hint="Distinct volumes in the library"
          icon={Package}
          tone="gold"
        />
        <StatCard
          label="Inventory Value"
          value={formatCurrency(stats!.totalInventoryValue)}
          hint="Retail value of current stock"
          icon={DollarSign}
          tone="cream"
        />
        <StatCard
          label="Orders"
          value={String(stats!.orderCount)}
          hint="All recorded orders"
          icon={ShoppingBag}
          tone="gold"
        />
        <StatCard
          label="Recognized Revenue"
          value={formatCurrency(stats!.revenue)}
          hint="Paid & shipped orders"
          icon={DollarSign}
          tone="sage"
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent orders */}
        <section className="rounded border border-gold-subtle bg-forest/20 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gold-subtle">
            <h2 className="font-serif text-lg text-cream font-light">
              Recent Orders
            </h2>
            <Link
              href="/admin/orders"
              className="flex items-center gap-1 text-[11px] uppercase tracking-[0.2em] text-gold hover:text-gold-light transition-luxury"
            >
              All <ArrowRight size={12} />
            </Link>
          </div>
          <div className="divide-y divide-gold-subtle/50">
            {stats!.recentOrders.length === 0 ? (
              <p className="px-6 py-10 text-sm text-cream-muted font-light">
                No orders yet.
              </p>
            ) : (
              stats!.recentOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between px-6 py-4 transition-luxury hover:bg-forest/40"
                >
                  <div>
                    <p className="text-sm text-cream font-light">{o.customer_name}</p>
                    <p className="text-[11px] text-cream-muted">
                      {formatDate(o.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`text-[10px] uppercase tracking-[0.15em] px-2 py-0.5 rounded-full border ${
                        STATUS_STYLES[o.status] || STATUS_STYLES.pending
                      }`}
                    >
                      {o.status}
                    </span>
                    <span className="font-serif text-gold text-sm">
                      {formatCurrency(o.total_amount)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Low stock alerts */}
        <section className="rounded border border-gold-subtle bg-forest/20 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gold-subtle">
            <h2 className="font-serif text-lg text-cream font-light">
              Low Stock Watch
            </h2>
            <Link
              href="/admin/products"
              className="flex items-center gap-1 text-[11px] uppercase tracking-[0.2em] text-gold hover:text-gold-light transition-luxury"
            >
              Manage <ArrowRight size={12} />
            </Link>
          </div>
          <div className="divide-y divide-gold-subtle/50">
            {stats!.lowStock.length === 0 ? (
              <p className="px-6 py-10 text-sm text-cream-muted font-light">
                All volumes comfortably stocked.
              </p>
            ) : (
              stats!.lowStock.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between px-6 py-4"
                >
                  <div className="flex items-center gap-3">
                    <AlertTriangle
                      size={14}
                      className={
                        p.stock === 0 ? 'text-red-400' : 'text-gold'
                      }
                    />
                    <span className="text-sm text-cream font-light">{p.name}</span>
                  </div>
                  <span
                    className={`text-xs font-medium ${
                      p.stock === 0 ? 'text-red-400' : 'text-gold'
                    }`}
                  >
                    {p.stock === 0 ? 'Out of stock' : `${p.stock} left`}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
