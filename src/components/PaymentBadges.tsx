import { useState } from 'react';
import { ShieldCheck, Truck, Award, Star, Sparkles } from 'lucide-react';
import { IMAGES } from '../data/product';

export function SafeImage({
  src,
  alt,
  className = '',
  style,
}: {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#FBF3F7] to-[#EEDBE4] text-[#963F68] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sparkles className="w-6 h-6 mb-1.5 opacity-70" />
        <span className="text-xs font-medium leading-tight max-w-[160px]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      style={style}
      onError={() => setFailed(true)}
    />
  );
}

export function DualKitVisual({
  className = '',
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-gradient-to-br from-[#642040] via-[#8F355F] to-[#4A162F] flex items-center justify-center ${className}`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(248,205,222,0.28),transparent_65%)]" />
      <div
        className={`relative flex items-center justify-center ${
          compact ? 'gap-0.5 scale-95' : 'gap-2 sm:gap-4'
        }`}
      >
        <div
          className={`overflow-hidden rounded-2xl shadow-2xl border border-white/20 bg-white -rotate-6 -translate-y-1 ${
            compact ? 'w-12 h-14' : 'w-32 h-44 sm:w-44 sm:h-60'
          }`}
        >
          <SafeImage
            src={IMAGES.frente}
            alt="Primeira escova rosa do kit"
            className="w-full h-full object-cover object-center"
          />
        </div>
        <div
          className={`overflow-hidden rounded-2xl shadow-2xl border border-white/20 bg-white rotate-6 translate-y-2 ${
            compact ? 'w-12 h-14' : 'w-32 h-44 sm:w-44 sm:h-60'
          }`}
        >
          <SafeImage
            src={IMAGES.frente}
            alt="Segunda escova rosa do kit"
            className="w-full h-full object-cover object-center"
          />
        </div>
      </div>
    </div>
  );
}

export function StarRating({
  rating = 5,
  size = 'sm',
}: {
  rating?: number;
  size?: 'xs' | 'sm' | 'md';
}) {
  const iconSize =
    size === 'xs' ? 'w-3 h-3' : size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';

  return (
    <div className="flex items-center gap-0.5" aria-label={`Nota ${rating.toFixed(1)} de 5`}>
      {[1, 2, 3, 4, 5].map((index) => (
        <Star
          key={index}
          className={`${iconSize} ${
            index <= Math.round(rating)
              ? 'fill-[#F5A623] text-[#F5A623]'
              : 'fill-neutral-200 text-neutral-200'
          }`}
        />
      ))}
    </div>
  );
}

export function TrustRow({
  centered = false,
  compact = false,
}: {
  centered?: boolean;
  compact?: boolean;
}) {
  const items = [
    { icon: ShieldCheck, label: 'Pagamento seguro' },
    { icon: Truck, label: 'Frete grátis' },
    { icon: Award, label: 'Garantia legal' },
  ];

  return (
    <div
      className={`flex flex-wrap items-center gap-x-5 gap-y-2 ${
        centered ? 'justify-center' : 'justify-start sm:justify-between'
      } ${compact ? 'text-[11px]' : 'text-xs'} text-[#665860]`}
    >
      {items.map(({ icon: Icon, label }) => (
        <span key={label} className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <Icon className={compact ? 'w-3.5 h-3.5 text-[#963F68]' : 'w-4 h-4 text-[#963F68]'} />
          <span>{label}</span>
        </span>
      ))}
    </div>
  );
}

export function PaymentBadges({ centered = false }: { centered?: boolean }) {
  return (
    <div
      className={`flex flex-wrap items-center gap-1.5 ${
        centered ? 'justify-center' : 'justify-start'
      }`}
      aria-label="Formas de pagamento aceitas"
    >
      {/* Pix */}
      <span className="inline-flex items-center gap-1 px-2 py-1 rounded border border-neutral-200 bg-white text-[11px] font-semibold text-[#1A1A1A]">
        <svg className="w-3.5 h-3.5 text-[#32BCAD]" viewBox="0 0 24 24" fill="currentColor">
          <path d="M17.34 14.34l-3.68-3.68a2.34 2.34 0 00-3.32 0l-3.68 3.68a.8.8 0 01-1.13 0L3.3 12.11a.8.8 0 010-1.13l2.23-2.23a.8.8 0 011.13 0l3.68 3.68a2.34 2.34 0 003.32 0l3.68-3.68a.8.8 0 011.13 0l2.23 2.23a.8.8 0 010 1.13l-2.23 2.23a.8.8 0 01-1.13 0z" />
          <path d="M12 2L9.4 4.6a2.34 2.34 0 003.32 3.32L12 8.64l-0.72-.72a2.34 2.34 0 003.32-3.32L12 2z" opacity="0.6" />
        </svg>
        Pix
      </span>

      {/* Visa */}
      <span className="inline-flex items-center justify-center px-2 py-1 rounded border border-neutral-200 bg-white text-[11px] font-extrabold italic tracking-tight text-[#1434CB]">
        VISA
      </span>

      {/* Mastercard */}
      <span
        className="inline-flex items-center justify-center px-2 py-1 rounded border border-neutral-200 bg-white"
        aria-label="Mastercard"
      >
        <svg className="w-5 h-3.5" viewBox="0 0 32 20" fill="none">
          <circle cx="12" cy="10" r="8" fill="#EB001B" />
          <circle cx="20" cy="10" r="8" fill="#F79E1B" fillOpacity="0.9" />
        </svg>
      </span>

      {/* Elo */}
      <span className="inline-flex items-center gap-0.5 px-2 py-1 rounded border border-neutral-200 bg-white text-[11px] font-bold text-[#1A1A1A]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#EF4123]" />
        <span className="w-1.5 h-1.5 rounded-full bg-[#FDB913]" />
        <span className="ml-0.5">elo</span>
      </span>

      {/* Amex */}
      <span className="inline-flex items-center justify-center px-2 py-1 rounded bg-[#006FCF] text-[10px] font-bold tracking-tight text-white">
        AMEX
      </span>

      {/* Hiper */}
      <span className="inline-flex items-center justify-center px-2 py-1 rounded bg-[#B3131B] text-[10px] font-bold tracking-tight text-white italic">
        Hiper
      </span>
    </div>
  );
}
