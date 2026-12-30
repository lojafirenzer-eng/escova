import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { GalleryItem } from '../data/product';
import { DualKitVisual, SafeImage } from './PaymentBadges';

interface ProductGalleryProps {
  items: GalleryItem[];
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  onOpenLightbox: (index: number) => void;
}

export function ProductGallery({
  items,
  activeIndex,
  onChangeIndex,
  onOpenLightbox,
}: ProductGalleryProps) {
  const current = items[activeIndex] ?? items[0];

  const handlePrev = () => {
    onChangeIndex((activeIndex - 1 + items.length) % items.length);
  };

  const handleNext = () => {
    onChangeIndex((activeIndex + 1) % items.length);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Main Display Frame */}
      <div className="relative group aspect-square w-full overflow-hidden rounded-xl bg-[#FAF7F8] border border-neutral-100">
        <button
          type="button"
          onClick={() => onOpenLightbox(activeIndex)}
          className="block w-full h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#963F68] cursor-zoom-in"
          aria-label={`Ampliar imagem: ${current.alt}`}
        >
          {current.isDualKit ? (
            <DualKitVisual className="w-full h-full" />
          ) : (
            <SafeImage
              src={current.src}
              alt={current.alt}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              style={{
                objectPosition: current.objectPosition ?? 'center',
                transform: current.scale ? `scale(${current.scale})` : undefined,
              }}
            />
          )}
        </button>

        {/* Bottom-left counter */}
        <div
          className="pointer-events-none absolute left-3.5 bottom-3.5 rounded-full bg-white/90 backdrop-blur-sm px-2.5 py-1 text-xs font-medium text-[#1C1418] tabular-nums shadow-sm"
          aria-live="polite"
        >
          {activeIndex + 1} / {items.length}
        </div>

        {/* Subtle expand cue on hover */}
        <button
          type="button"
          onClick={() => onOpenLightbox(activeIndex)}
          className="absolute right-3.5 top-3.5 w-9 h-9 rounded-full bg-white/85 backdrop-blur-sm flex items-center justify-center text-[#1C1418] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity shadow-sm hover:bg-white"
          aria-label="Abrir em tela cheia"
        >
          <Maximize2 className="w-4 h-4" />
        </button>

        {/* Bottom-right navigation arrows */}
        <div className="absolute right-3.5 bottom-3.5 flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrev}
            className="w-9 h-9 rounded-full bg-white/95 border border-neutral-200/80 shadow-sm flex items-center justify-center text-[#1C1418] hover:border-[#963F68] hover:text-[#963F68] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#963F68]"
            aria-label="Foto anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="w-9 h-9 rounded-full bg-white/95 border border-neutral-200/80 shadow-sm flex items-center justify-center text-[#1C1418] hover:border-[#963F68] hover:text-[#963F68] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#963F68]"
            aria-label="Próxima foto"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Thumbnails Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
        {items.map((item, index) => {
          const isActive = index === activeIndex;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeIndex(index)}
              aria-label={`Ver imagem ${index + 1}: ${item.alt}`}
              aria-current={isActive ? 'true' : undefined}
              className={`relative shrink-0 w-16 h-16 sm:w-[70px] sm:h-[70px] overflow-hidden rounded-lg transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#963F68] ${
                isActive
                  ? 'border-2 border-[#963F68] opacity-100'
                  : 'border border-neutral-200 opacity-70 hover:opacity-100 hover:border-neutral-300'
              }`}
            >
              {item.isDualKit ? (
                <DualKitVisual compact className="w-full h-full" />
              ) : (
                <SafeImage
                  src={item.src}
                  alt={item.alt}
                  className="w-full h-full object-cover"
                  style={{
                    objectPosition: item.objectPosition ?? 'center',
                    transform: item.scale ? `scale(${Math.min(item.scale, 1.25)})` : undefined,
                  }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
