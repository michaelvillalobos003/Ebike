import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { Bike, BikeCategory } from '../types/bike';
import { BikeCard } from '../components/BikeCard';

interface ShowroomViewProps {
  bikes: Bike[];
  garageIds: string[];
  favoriteIds: string[];
  onInspectBike: (bikeId: string) => void;
  onToggleSave: (bikeId: string) => void;
  onToggleFavorite: (bikeId: string) => void;
}

type CategoryFilter = 'All' | BikeCategory;
type SortKey =
  | 'default'
  | 'speed-desc'
  | 'price-asc'
  | 'rating-desc'
  | 'power-desc'
  | 'range-desc';

const CATEGORIES: CategoryFilter[] = ['All', 'E-Moto', 'Moped-Style', 'Fat Tire'];

export function ShowroomView({
  bikes,
  garageIds,
  favoriteIds,
  onInspectBike,
  onToggleSave,
  onToggleFavorite,
}: ShowroomViewProps) {
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('default');

  const filteredBikes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const list = bikes.filter((bike) => {
      const matchesCat = category === 'All' || bike.category === category;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        bike.name.toLowerCase().includes(normalizedQuery) ||
        bike.brand.toLowerCase().includes(normalizedQuery) ||
        bike.batterySpec.toLowerCase().includes(normalizedQuery) ||
        bike.category.toLowerCase().includes(normalizedQuery);
      return matchesCat && matchesQuery;
    });

    if (sortBy === 'speed-desc') {
      return [...list].sort((a, b) => b.topSpeedMph - a.topSpeedMph);
    }
    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.priceUsd - b.priceUsd);
    }
    if (sortBy === 'rating-desc') {
      return [...list].sort((a, b) => b.rating - a.rating);
    }
    if (sortBy === 'power-desc') {
      return [...list].sort((a, b) => b.peakKw - a.peakKw);
    }
    if (sortBy === 'range-desc') {
      return [...list].sort((a, b) => b.rangeMiles - a.rangeMiles);
    }
    return list;
  }, [bikes, category, query, sortBy]);

  const resetFilters = () => {
    setCategory('All');
    setQuery('');
    setSortBy('default');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0D0F12] dark:text-white">
            Showroom Lineup
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Browse all {bikes.length} seeded electric bikes and e-motos across performance categories.
          </p>
        </div>
        <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
          Showing {filteredBikes.length} of {bikes.length} models
        </p>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-4">
        {/* Category Segmented Filter */}
        <div
          role="group"
          aria-label="Filter by bike category"
          className="flex flex-wrap items-center gap-1.5"
        >
          {CATEGORIES.map((cat) => {
            const count =
              cat === 'All'
                ? bikes.length
                : bikes.filter((b) => b.category === cat).length;
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                aria-pressed={active}
                className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007C8C] dark:focus-visible:ring-[#CCFF00] ${
                  active
                    ? 'bg-[#0D0F12] text-white dark:bg-[#CCFF00] dark:text-[#0D0F12]'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#0D0F12] dark:text-slate-300 dark:hover:bg-white/5'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        {/* Search + Sort */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or brand..."
              aria-label="Search bikes by name or brand"
              className="min-h-[40px] w-full rounded-lg border border-slate-300 dark:border-white/15 bg-[#F4F6F8] dark:bg-[#0D0F12] pl-9 pr-3 py-2 text-sm text-[#0D0F12] dark:text-white placeholder:text-slate-400 focus:border-[#007C8C] dark:focus:border-[#CCFF00] focus:outline-none"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            aria-label="Sort bikes"
            className="min-h-[40px] rounded-lg border border-slate-300 dark:border-white/15 bg-[#F4F6F8] dark:bg-[#0D0F12] px-3 py-2 text-sm font-medium text-[#0D0F12] dark:text-white focus:border-[#007C8C] dark:focus:border-[#CCFF00] focus:outline-none"
          >
            <option value="default">Sort: Featured</option>
            <option value="speed-desc">Top Speed: High to Low</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="rating-desc">Rating: High to Low</option>
            <option value="power-desc">Peak Power: High to Low</option>
            <option value="range-desc">Range: High to Low</option>
          </select>
        </div>
      </div>

      {/* Grid or Empty State */}
      {filteredBikes.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBikes.map((bike) => (
            <BikeCard
              key={bike.id}
              bike={bike}
              isSaved={garageIds.includes(bike.id)}
              isFavorited={favoriteIds.includes(bike.id)}
              onInspect={onInspectBike}
              onToggleSave={onToggleSave}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-12 text-center">
          <p className="font-display text-lg font-semibold text-[#0D0F12] dark:text-white">
            No matching bikes found
          </p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Adjust your category filter or search term to view the full lineup.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 inline-flex min-h-[40px] items-center rounded-lg bg-[#0D0F12] dark:bg-[#CCFF00] px-4 py-2 text-xs font-semibold text-white dark:text-[#0D0F12]"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}
