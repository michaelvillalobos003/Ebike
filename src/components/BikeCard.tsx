import { ArrowUpRight, Bookmark, Check, Heart, Star } from 'lucide-react';
import type { Bike } from '../types/bike';
import { BikeVisual } from './BikeVisual';

interface BikeCardProps {
  bike: Bike;
  isSaved: boolean;
  isFavorited?: boolean;
  onInspect: (bikeId: string) => void;
  onToggleSave: (bikeId: string) => void;
  onToggleFavorite?: (bikeId: string) => void;
}

export function BikeCard({
  bike,
  isSaved,
  isFavorited = false,
  onInspect,
  onToggleSave,
  onToggleFavorite,
}: BikeCardProps) {
  return (
    <article
      onClick={() => onInspect(bike.id)}
      className="group cursor-pointer flex flex-col overflow-hidden rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] transition-transform duration-200 ease-out hover:-translate-y-0.5"
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onInspect(bike.id);
        }}
        className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#007C8C] dark:focus-visible:ring-[#CCFF00]"
        aria-label={`Inspect ${bike.name}`}
      >
        <BikeVisual
          name={bike.name}
          category={bike.category}
          imageSrc={bike.imageSrc}
          svgVariant={bike.svgVariant}
        />
      </button>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[#007C8C] dark:text-[#00E5FF] font-semibold">
                {bike.category}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{bike.batterySpec}</span>
            </div>
            <div className="flex items-center gap-1 font-mono tabular-nums text-[#0D0F12] dark:text-slate-200 shrink-0">
              <Star
                className="h-3.5 w-3.5 fill-[#CCFF00] text-[#4D6600] dark:text-[#CCFF00]"
                aria-hidden="true"
              />
              <span>{bike.rating.toFixed(1)}</span>
            </div>
          </div>

          <div className="mt-1.5 flex items-baseline justify-between gap-3">
            <h3 className="font-display text-lg font-semibold text-[#0D0F12] dark:text-white leading-snug">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onInspect(bike.id);
                }}
                className="text-left hover:text-[#007C8C] dark:hover:text-[#CCFF00] transition-colors focus-visible:outline-none focus-visible:underline"
              >
                {bike.name}
              </button>
            </h3>
            <span className="font-mono text-base font-semibold tabular-nums text-[#0D0F12] dark:text-[#CCFF00] shrink-0">
              ${bike.priceUsd.toLocaleString()}
            </span>
          </div>

          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {bike.summary}
          </p>
        </div>

        <div className="mt-5">
          <dl className="grid grid-cols-4 border-t border-b border-slate-200 dark:border-white/10 py-3 gap-2">
            <div>
              <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Top Speed
              </dt>
              <dd className="mt-0.5 font-mono text-xs sm:text-sm font-semibold tabular-nums text-[#0D0F12] dark:text-white">
                {bike.topSpeedLabel}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Peak Power
              </dt>
              <dd className="mt-0.5 font-mono text-xs sm:text-sm font-semibold tabular-nums text-[#0D0F12] dark:text-white">
                {bike.peakKw} kW
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Range
              </dt>
              <dd className="mt-0.5 font-mono text-xs sm:text-sm font-semibold tabular-nums text-[#0D0F12] dark:text-white">
                {bike.rangeMiles} mi
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Weight
              </dt>
              <dd className="mt-0.5 font-mono text-xs sm:text-sm font-semibold tabular-nums text-[#0D0F12] dark:text-white">
                {bike.weightLbs} lbs
              </dd>
            </div>
          </dl>

          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onInspect(bike.id);
              }}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0D0F12] dark:bg-[#CCFF00] px-4 py-2 text-xs font-semibold text-white dark:text-[#0D0F12] hover:opacity-90 transition-opacity whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007C8C] dark:focus-visible:ring-[#CCFF00]"
            >
              <span>Inspect Specs</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {onToggleFavorite && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(bike.id);
                }}
                aria-pressed={isFavorited}
                aria-label={isFavorited ? `Unfavorite ${bike.name}` : `Favorite ${bike.name}`}
                className={`inline-flex min-h-[40px] w-[40px] items-center justify-center rounded-lg border transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007C8C] dark:focus-visible:ring-[#CCFF00] ${
                  isFavorited
                    ? 'border-[#007C8C] bg-[#007C8C]/10 text-[#007C8C] dark:border-[#00E5FF]/50 dark:bg-[#00E5FF]/10 dark:text-[#00E5FF]'
                    : 'border-slate-300 dark:border-white/15 bg-transparent text-slate-600 dark:text-slate-300 hover:border-slate-400 dark:hover:border-white/30'
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${isFavorited ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave(bike.id);
              }}
              aria-pressed={isSaved}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007C8C] dark:focus-visible:ring-[#CCFF00] ${
                isSaved
                  ? 'border-[#007C8C] bg-[#007C8C]/10 text-[#007C8C] dark:border-[#00E5FF]/50 dark:bg-[#00E5FF]/10 dark:text-[#00E5FF]'
                  : 'border-slate-300 dark:border-white/15 bg-transparent text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-white/30'
              }`}
            >
              {isSaved ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Saved</span>
                </>
              ) : (
                <>
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
