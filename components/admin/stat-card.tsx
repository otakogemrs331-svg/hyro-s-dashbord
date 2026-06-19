import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone?: 'gold' | 'sage' | 'cream';
}

const toneMap = {
  gold: 'text-gold',
  sage: 'text-sage',
  cream: 'text-cream',
};

export function StatCard({ label, value, hint, icon: Icon, tone = 'gold' }: StatCardProps) {
  return (
    <div className="group relative overflow-hidden rounded border border-gold-subtle bg-forest/30 p-6 transition-luxury hover:border-gold/35 hover:bg-forest/50">
      <div className="absolute -right-6 -top-6 opacity-[0.07] transition-luxury group-hover:opacity-[0.12]">
        <Icon size={120} strokeWidth={0.8} />
      </div>
      <div className="relative">
        <p className="text-[10px] uppercase tracking-[0.3em] text-cream-muted">
          {label}
        </p>
        <p
          className={cn(
            'mt-3 font-serif text-3xl font-light',
            toneMap[tone]
          )}
        >
          {value}
        </p>
        {hint && (
          <p className="mt-2 text-[11px] text-cream-muted font-light">{hint}</p>
        )}
      </div>
    </div>
  );
}
