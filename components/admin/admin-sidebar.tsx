'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingBag,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { BrandLockup } from './brand';

const NAV = [
  {
    label: 'Overview',
    href: '/admin',
    icon: LayoutDashboard,
    match: (p: string) => p === '/admin',
  },
  {
    label: 'Products',
    href: '/admin/products',
    icon: Package,
    match: (p: string) => p.startsWith('/admin/products'),
  },
  {
    label: 'Categories',
    href: '/admin/categories',
    icon: FolderTree,
    match: (p: string) => p.startsWith('/admin/categories'),
  },
  {
    label: 'Orders',
    href: '/admin/orders',
    icon: ShoppingBag,
    match: (p: string) => p.startsWith('/admin/orders'),
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile top bar */}
      <div className="md:hidden sticky top-0 z-40 flex items-center justify-between bg-midnight/95 backdrop-blur px-4 h-16 border-b border-gold-subtle">
        <BrandLockup />
        <button
          onClick={() => setOpen(true)}
          className="p-2 text-cream-muted hover:text-gold transition-luxury"
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="absolute left-0 top-0 bottom-0 w-72 bg-forest border-r border-gold-subtle p-6 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-10">
              <BrandLockup />
              <button
                onClick={() => setOpen(false)}
                className="p-2 text-cream-muted hover:text-gold transition-luxury"
                aria-label="Close navigation"
              >
                <X size={20} />
              </button>
            </div>
            <SidebarNav pathname={pathname} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      {/* Desktop fixed sidebar */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 z-30 w-72 flex-col border-r border-gold-subtle bg-forest/40 backdrop-blur-sm">
        <div className="flex flex-col flex-1 overflow-y-auto">
          <div className="px-8 h-20 flex items-center border-b border-gold-subtle">
            <BrandLockup />
          </div>
          <div className="px-4 py-8">
            <p className="px-4 mb-4 text-[10px] uppercase tracking-[0.3em] text-cream-muted">
              Control Room
            </p>
            <SidebarNav pathname={pathname} />
          </div>
          <div className="mt-auto px-8 py-6 border-t border-gold-subtle">
            <p className="text-[10px] uppercase tracking-[0.25em] text-cream-muted mb-2">
              Storefront
            </p>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 text-xs text-gold hover:text-gold-light transition-luxury gold-glow"
            >
              View live site <ExternalLink size={12} />
            </a>
          </div>
        </div>
      </aside>
    </>
  );
}

function SidebarNav({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map((item) => {
        const active = item.match(pathname);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              'group flex items-center gap-3 px-4 py-3 rounded text-sm transition-luxury',
              active
                ? 'bg-sage/25 text-cream border border-gold/25'
                : 'text-cream-muted hover:text-gold hover:bg-forest/60 border border-transparent'
            )}
          >
            <Icon
              size={16}
              className={cn(
                'transition-luxury',
                active ? 'text-gold' : 'text-cream-muted group-hover:text-gold'
              )}
            />
            <span className="tracking-wide">{item.label}</span>
            {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-gold" />}
          </Link>
        );
      })}
    </nav>
  );
}
