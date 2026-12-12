import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import promoNewArrivalsImg from '../assets/images/promo_new_arrivals.jpg';
import promoBeautyImg from '../assets/images/promo_beauty_skincare.jpg';
import promoGiftSetsImg from '../assets/images/promo_gift_sets.jpg';
import promoEverydayCarryImg from '../assets/images/promo_everyday_carry.jpg';
import type { CategoryId } from '../types/menu';

interface PromoSlide {
  id: string;
  categoryId: CategoryId;
  kicker: string;
  title: string;
  subtitle: string;
  imageSrc: string;
  imageAlt: string;
}

const PROMO_SLIDES: PromoSlide[] = [
  {
    id: 'new-arrivals',
    categoryId: 'new-arrivals',
    kicker: 'New Season · Code WELCOME10',
    title: 'Everyday Essentials',
    subtitle: 'Breathable linen apparel and carry-all totes for daily wear.',
    imageSrc: promoNewArrivalsImg,
    imageAlt: 'Folded linen apparel and canvas tote bag arranged on a sunlit travertine shelf',
  },
  {
    id: 'beauty-skincare',
    categoryId: 'beauty',
    kicker: 'Botanical Care · Code SAVE5',
    title: 'Daily Skincare Rituals',
    subtitle: 'Gentle serums, barrier creams, and nourishing body essentials.',
    imageSrc: promoBeautyImg,
    imageAlt: 'Frosted amber glass skincare serum bottles and cream jars on a stone pedestal',
  },
  {
    id: 'gift-sets',
    categoryId: 'gifts',
    kicker: 'Curated Boxes · Code GIFT15',
    title: 'Thoughtful Gift Sets',
    subtitle: 'Hand-packed hampers with ribbon wrap and handwritten notes.',
    imageSrc: promoGiftSetsImg,
    imageAlt: 'Curated gift box with forest-green ribbon, ceramic scented candle, and kraft card',
  },
  {
    id: 'everyday-carry',
    categoryId: 'accessories',
    kicker: 'Desk & Travel · Bestsellers',
    title: 'Everyday Carry & Tech',
    subtitle: 'Insulated tumblers, leather cardholders, and compact audio gear.',
    imageSrc: promoEverydayCarryImg,
    imageAlt: 'Insulated tumbler, leather cardholder, wireless earbuds, and wristwatch on an oak desk',
  },
];

interface PromoGalleryProps {
  onSelectCategory: (categoryId: CategoryId) => void;
}

export const PromoGallery: React.FC<PromoGalleryProps> = ({ onSelectCategory }) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const scrollTimeoutRef = useRef<number | null>(null);

  const scrollToSlide = useCallback((index: number) => {
    const normalized = (index + PROMO_SLIDES.length) % PROMO_SLIDES.length;
    setActiveIndex(normalized);
    const el = trackRef.current;
    if (el) {
      el.scrollTo({
        left: normalized * el.clientWidth,
        behavior: 'smooth',
      });
    }
  }, []);

  // Auto-advance gallery while respecting user interaction and reduced-motion preference
  useEffect(() => {
    if (isPaused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % PROMO_SLIDES.length;
        const el = trackRef.current;
        if (el) {
          el.scrollTo({
            left: next * el.clientWidth,
            behavior: 'smooth',
          });
        }
        return next;
      });
    }, 5500);

    return () => window.clearInterval(timer);
  }, [isPaused]);

  const handleTrackScroll = () => {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0) return;

    if (scrollTimeoutRef.current) {
      window.clearTimeout(scrollTimeoutRef.current);
    }
    scrollTimeoutRef.current = window.setTimeout(() => {
      const nextIdx = Math.round(el.scrollLeft / el.clientWidth);
      const clamped = Math.max(0, Math.min(PROMO_SLIDES.length - 1, nextIdx));
      setActiveIndex(clamped);
    }, 60);
  };

  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        window.clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Promotional offers"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      className="relative w-full overflow-hidden border-b border-[var(--theme-border)] bg-[var(--theme-card)] select-none"
    >
      {/* Horizontal Snap Gallery Track */}
      <div
        ref={trackRef}
        onScroll={handleTrackScroll}
        className="flex w-full overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar"
      >
        {PROMO_SLIDES.map((slide, idx) => {
          const hasError = failedImages[slide.id];
          return (
            <button
              key={slide.id}
              type="button"
              aria-label={`${slide.title} — ${slide.subtitle}`}
              onClick={() => onSelectCategory(slide.categoryId)}
              className="relative w-full shrink-0 snap-start h-[176px] sm:h-[212px] md:h-[252px] text-left overflow-hidden cursor-pointer group focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
            >
              {/* Background Image with Resilient Fallback */}
              {!hasError ? (
                <img
                  src={slide.imageSrc}
                  alt={slide.imageAlt}
                  referrerPolicy="no-referrer"
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  onError={() =>
                    setFailedImages((prev) => ({
                      ...prev,
                      [slide.id]: true,
                    }))
                  }
                  className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-br from-[var(--theme-primary)] to-[var(--theme-banner-end)]"
                />
              )}

              {/* Measured Directional Scrim for High-Contrast Legibility */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-black/78 via-black/48 to-black/10"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15"
              />

              {/* Editorial Promo Copy */}
              <div className="relative z-10 h-full flex flex-col justify-end pb-9 sm:pb-10 px-4 sm:px-6 md:px-7 max-w-[78%] sm:max-w-[62%]">
                <span className="text-[11px] sm:text-[12px] font-medium text-white/85 tracking-normal leading-tight">
                  {slide.kicker}
                </span>
                <h2 className="mt-1 font-display text-[20px] sm:text-[25px] md:text-[28px] font-bold text-white leading-[1.12] tracking-[-0.02em] text-balance">
                  {slide.title}
                </h2>
                <p className="mt-1 text-[12px] sm:text-[13px] text-white/85 leading-snug line-clamp-1">
                  {slide.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom Controls Overlay: Slide Indicators + Counter + Desktop Arrows */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-between px-4 sm:px-6 md:px-7 pb-1.5 sm:pb-2">
        <div
          role="tablist"
          aria-label="Choose promotional slide"
          className="pointer-events-auto flex items-center gap-1"
        >
          {PROMO_SLIDES.map((slide, idx) => {
            const isCurrent = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                aria-label={`View slide ${idx + 1}: ${slide.title}`}
                onClick={() => scrollToSlide(idx)}
                className="min-h-[32px] py-2 px-0.5 flex items-center cursor-pointer focus-visible:outline-2 focus-visible:outline-white rounded-sm"
              >
                <span
                  className={`block h-[3px] rounded-full transition-all duration-200 ${
                    isCurrent ? 'w-6 bg-white' : 'w-2.5 bg-white/45 hover:bg-white/75'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <span className="font-mono text-[11px] font-medium text-white/85 tabular-nums">
            {String(activeIndex + 1).padStart(2, '0')} / {String(PROMO_SLIDES.length).padStart(2, '0')}
          </span>

          <div className="hidden sm:flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous promotion"
              onClick={() => scrollToSlide(activeIndex - 1)}
              className="w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-xs text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next promotion"
              onClick={() => scrollToSlide(activeIndex + 1)}
              className="w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-xs text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
