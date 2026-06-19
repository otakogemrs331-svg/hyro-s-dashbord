'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Loader2,
  AlertCircle,
  ShoppingBag,
  ChevronDown,
  ChevronRight,
  Mail,
  MapPin,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import type { Order, OrderItem, OrderStatus } from '@/lib/types';
import { formatCurrency, formatDate } from '@/lib/products';

interface OrderRow extends Order {
  order_items: OrderItem[];
}

const STATUSES: OrderStatus[] = ['pending', 'paid', 'shipped', 'cancelled'];

const STATUS_STYLES: Record<OrderStatus, string> = {
  pending: 'text-gold bg-gold/10 border-gold/30',
  paid: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/30',
  shipped: 'text-sage bg-sage/10 border-sage/30',
  cancelled: 'text-red-400 bg-red-400/10 border-red-400/30',
};

const FILTERS: { label: string; value: 'all' | OrderStatus }[] = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Paid', value: 'paid' },
  { label: 'Shipped', value: 'shipped' },
  { label: 'Cancelled', value: 'cancelled' },
];

export default function OrdersManager() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch orders + order_items together. order_items.product_id uses ON DELETE
      // SET NULL and stores product_name so deleted products never break this view.
      const { data, error } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .order('created_at', { ascending: false, nullsFirst: false });
      if (error) throw error;
      setOrders((data || []) as OrderRow[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () => (filter === 'all' ? orders : orders.filter((o) => o.status === filter)),
    [orders, filter]
  );

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    const prev = orders;
    setOrders((cur) =>
      cur.map((o) => (o.id === orderId ? { ...o, status } : o))
    );
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', orderId);
      if (error) throw error;
      toast.success(`Order marked as ${status}.`);
    } catch (err) {
      setOrders(prev);
      toast.error(err instanceof Error ? err.message : 'Failed to update order.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-cream-muted">
        <Loader2 className="animate-spin mr-3" size={18} />
        <span className="text-xs uppercase tracking-[0.3em]">Loading orders…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="border border-red-400/30 bg-red-400/5 text-red-300 p-6 rounded flex items-start gap-3">
        <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <header className="space-y-3">
        <p className="text-[10px] uppercase tracking-[0.35em] text-gold">
          Fulfilment Desk
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-light text-cream tracking-wide">
          Orders
        </h1>
        <div className="h-px w-16 bg-gold/60" />
      </header>

      {/* Filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => {
          const active = filter === f.value;
          return (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`px-4 py-2 rounded text-[11px] uppercase tracking-[0.2em] transition-luxury border ${
                active
                  ? 'bg-sage/25 text-cream border-gold/30'
                  : 'text-cream-muted border-gold-subtle hover:text-gold hover:border-gold/30'
              }`}
            >
              {f.label}
              <span className="ml-2 text-[10px] opacity-70">
                {f.value === 'all'
                  ? orders.length
                  : orders.filter((o) => o.status === f.value).length}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="border border-dashed border-gold-subtle rounded py-20 text-center">
          <ShoppingBag size={28} className="mx-auto text-cream-muted mb-3" />
          <p className="text-sm text-cream-muted font-light">
            {orders.length === 0 ? 'No orders recorded yet.' : 'No orders match this filter.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => {
            const open = expandedId === order.id;
            return (
              <div
                key={order.id}
                className="rounded border border-gold-subtle bg-forest/20 overflow-hidden transition-luxury hover:border-gold/30"
              >
                {/* Row header */}
                <button
                  onClick={() => setExpandedId(open ? null : order.id)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left transition-luxury hover:bg-forest/40"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {open ? (
                      <ChevronDown size={16} className="text-gold flex-shrink-0" />
                    ) : (
                      <ChevronRight size={16} className="text-gold flex-shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-cream font-serif text-base truncate">
                        {order.customer_name}
                      </p>
                      <p className="text-[11px] text-cream-muted">
                        {formatDate(order.created_at)}
                        {' · '}
                        {order.order_items?.length || 0} item(s)
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 sm:gap-5 flex-shrink-0">
                    <span className="hidden sm:inline font-serif text-gold">
                      {formatCurrency(order.total_amount)}
                    </span>
                    <span
                      className={`text-[10px] uppercase tracking-[0.15em] px-2 py-0.5 rounded-full border ${
                        STATUS_STYLES[order.status as OrderStatus]
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                </button>

                {/* Expanded detail */}
                {open && (
                  <div className="px-5 pb-5 pt-1 border-t border-gold-subtle/50 space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5">
                      {/* Items */}
                      <div className="space-y-3">
                        <p className="text-[10px] uppercase tracking-[0.25em] text-cream-muted">
                          Items
                        </p>
                        {order.order_items?.length ? (
                          order.order_items.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between text-sm"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-gold font-medium flex-shrink-0">
                                  ×{item.quantity}
                                </span>
                                <span className="text-cream truncate">
                                  {item.product_name}
                                </span>
                                {!item.product_id && (
                                  <span className="text-[9px] uppercase tracking-wider text-red-400/80 flex-shrink-0">
                                    unlinked
                                  </span>
                                )}
                              </div>
                              <span className="text-cream-muted font-light flex-shrink-0">
                                {formatCurrency(item.price_at_purchase)}
                              </span>
                            </div>
                          ))
                        ) : (
                          <p className="text-xs text-cream-muted">No items recorded.</p>
                        )}
                      </div>

                      {/* Totals + contact */}
                      <div className="space-y-4">
                        <div className="space-y-1.5 text-xs">
                          <Line label="Subtotal" value={formatCurrency(order.subtotal)} />
                          {Number(order.discount_amount || 0) > 0 && (
                            <Line
                              label="Discount"
                              value={`– ${formatCurrency(order.discount_amount)}`}
                            />
                          )}
                          <Line label="Tax" value={formatCurrency(order.tax)} />
                          <Line label="Shipping" value={formatCurrency(order.shipping)} />
                          <div className="pt-2 border-t border-gold-subtle/50 flex justify-between">
                            <span className="text-cream-muted uppercase tracking-[0.15em]">
                              Total
                            </span>
                            <span className="font-serif text-gold text-base">
                              {formatCurrency(order.total_amount)}
                            </span>
                          </div>
                        </div>

                        {(order.customer_email ||
                          order.shipping_address_line1 ||
                          order.shipping_city) && (
                          <div className="space-y-1.5 text-[11px] text-cream-muted">
                            {order.customer_email && (
                              <p className="flex items-center gap-1.5">
                                <Mail size={11} className="text-gold/70" />
                                {order.customer_email}
                              </p>
                            )}
                            {order.shipping_address_line1 && (
                              <p className="flex items-start gap-1.5">
                                <MapPin size={11} className="text-gold/70 mt-0.5 flex-shrink-0" />
                                <span>
                                  {order.shipping_address_line1}
                                  {order.shipping_city && `, ${order.shipping_city}`}
                                  {order.shipping_state && `, ${order.shipping_state}`}
                                  {order.shipping_postal_code && ` ${order.shipping_postal_code}`}
                                  {order.shipping_country && `, ${order.shipping_country}`}
                                </span>
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Status changer */}
                    <div className="flex items-center gap-3 pt-2 border-t border-gold-subtle/50">
                      <span className="text-[10px] uppercase tracking-[0.2em] text-cream-muted">
                        Update status
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {STATUSES.map((s) => (
                          <button
                            key={s}
                            onClick={() => handleStatusChange(order.id, s)}
                            className={`px-3 py-1 rounded text-[10px] uppercase tracking-[0.15em] border transition-luxury ${
                              order.status === s
                                ? STATUS_STYLES[s]
                                : 'text-cream-muted border-gold-subtle hover:text-gold hover:border-gold/30'
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-cream-muted uppercase tracking-[0.15em]">{label}</span>
      <span className="text-cream font-light">{value}</span>
    </div>
  );
}
