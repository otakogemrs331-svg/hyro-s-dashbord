import Link from 'next/link';

export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M16 2 L29 9 V23 L16 30 L3 23 V9 Z"
        stroke="#D4AF37"
        strokeWidth="1.2"
        fill="rgba(13,25,22,0.6)"
      />
      <path
        d="M16 7 L23 11 V21 L16 25 L9 21 V11 Z"
        stroke="#E6C662"
        strokeWidth="0.8"
        fill="none"
      />
      <path
        d="M16 12 L16 20 M12 14 L20 14"
        stroke="#D4AF37"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BrandLockup({
  href = '/admin',
  className = '',
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 transition-luxury hover:opacity-90 ${className}`}
    >
      <BrandMark size={30} />
      <span className="font-serif text-base tracking-[0.2em] uppercase text-cream">
        Antigravity
      </span>
    </Link>
  );
}
