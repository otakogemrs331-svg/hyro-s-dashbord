import Link from 'next/link';
import { BrandMark } from '@/components/admin/brand';
import { ArrowRight } from 'lucide-react';

export default function Home() {
  return (
    <main className="min-h-screen bg-midnight text-cream flex items-center justify-center px-6">
      <div className="text-center space-y-8 max-w-lg animate-fade-in">
        <div className="flex justify-center">
          <BrandMark size={56} />
        </div>
        <div className="space-y-3">
          <h1 className="font-serif text-4xl sm:text-5xl font-light text-gold-gradient tracking-wide">
            Antigravity Atelier
          </h1>
          <p className="text-sm text-cream-muted font-light leading-relaxed">
            The private control room for the wilderness library. Manage products,
            categories, and orders in alignment with the live Supabase catalog.
          </p>
        </div>
        <div className="h-px w-16 bg-gold/60 mx-auto" />
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 bg-gold text-midnight px-8 py-4 text-xs font-semibold tracking-[0.3em] uppercase hover:bg-gold-light transition-luxury rounded"
        >
          Enter Control Room <ArrowRight size={14} />
        </Link>
      </div>
    </main>
  );
}
