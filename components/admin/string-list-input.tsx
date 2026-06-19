'use client';

import { useState, type KeyboardEvent } from 'react';
import { X, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StringListInputProps {
  label: string;
  hint?: string;
  values: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  /** Style entries as small color chips (for the images/color-swatch field). */
  previewColor?: boolean;
  error?: string;
  required?: boolean;
}

/**
 * Generic tag/chip input for string[] fields. Used for theme_tags, images
 * (color swatches or URLs), and features (JSONB array of strings).
 */
export function StringListInput({
  label,
  hint,
  values,
  onChange,
  placeholder,
  previewColor = false,
  error,
  required = false,
}: StringListInputProps) {
  const [draft, setDraft] = useState('');

  const add = () => {
    const v = draft.trim();
    if (!v) return;
    if (values.includes(v)) {
      setDraft('');
      return;
    }
    onChange([...values, v]);
    setDraft('');
  };

  const remove = (idx: number) => {
    onChange(values.filter((_, i) => i !== idx));
  };

  const handleKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add();
    }
    if (e.key === 'Backspace' && !draft && values.length > 0) {
      remove(values.length - 1);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <label className="text-[10px] uppercase tracking-[0.25em] text-gold">
          {label}
          {required && <span className="text-red-400 ml-1">*</span>}
        </label>
        {hint && (
          <span className="text-[10px] text-cream-muted font-light">{hint}</span>
        )}
      </div>

      <div
        className={cn(
          'min-h-[48px] flex flex-wrap items-center gap-2 rounded border bg-forest/40 px-3 py-2.5 transition-luxury',
          error
            ? 'border-red-400/50'
            : 'border-gold-subtle focus-within:border-gold'
        )}
      >
        {values.map((v, i) => (
          <span
            key={`${v}-${i}`}
            className="group inline-flex items-center gap-1.5 bg-sage/25 border border-gold/15 rounded-full pl-2 pr-1.5 py-0.5 text-[11px] text-cream"
          >
            {previewColor && (
              <span
                className="h-3 w-3 rounded-full border border-gold/30"
                style={{ backgroundColor: v }}
                aria-hidden
              />
            )}
            <span className="max-w-[180px] truncate">{v}</span>
            <button
              type="button"
              onClick={() => remove(i)}
              className="text-cream-muted hover:text-red-400 transition-luxury"
              aria-label={`Remove ${v}`}
            >
              <X size={11} />
            </button>
          </span>
        ))}
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKey}
          onBlur={add}
          placeholder={values.length === 0 ? placeholder : ''}
          className="flex-1 min-w-[120px] bg-transparent text-xs text-cream placeholder:text-cream-muted/50 focus:outline-none py-1"
        />
        {draft && (
          <button
            type="button"
            onClick={add}
            className="text-gold hover:text-gold-light transition-luxury"
            aria-label="Add entry"
          >
            <Plus size={14} />
          </button>
        )}
      </div>
      {error && <p className="text-[11px] text-red-400">{error}</p>}
    </div>
  );
}
