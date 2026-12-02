import { ArrowRight } from 'lucide-react';
import type { Bike, NavView } from '../types/bike';
import { BikeCard } from '../components/BikeCard';

interface GarageViewProps {
  bikes: Bike[];
  garageIds: string[];
  favoriteIds: string[];
  isSignedIn: boolean;
  onRequireAuth: () => void;
  onInspectBike: (bikeId: string) => void;
  onToggleSave: (bikeId: string) => void;
  onToggleFavorite: (bikeId: string) => void;
  onNavigate: (view: NavView) => void;
}

export function GarageView({
  bikes,
  garageIds,
  favoriteIds,
  isSignedIn,
  onRequireAuth,
  onInspectBike,
  onToggleSave,
  onToggleFavorite,
  onNavigate,
}: GarageViewProps) {
  const savedBikes = bikes.filter((b) => garageIds.includes(b.id));
  const favoritedBikes = bikes.filter((b) => favoriteIds.includes(b.id));

  const totalValue = savedBikes.reduce((sum, b) => sum + b.priceUsd, 0);
  const totalKwh = savedBikes.reduce(
    (sum, b) => sum + (b.voltage * b.ampHours) / 1000,
    0
  );
  const maxSpeed =
    savedBikes.length > 0
      ? Math.max(...savedBikes.map((b) => b.topSpeedMph))
      : 0;

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0D0F12] dark:text-white">
            My Garage
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isSignedIn
              ? 'Synced permanently with your Firebase profile across devices.'
              : 'Track your saved machines and favorites. Sign in to sync permanently across sessions.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          {!isSignedIn && (
            <button
              type="button"
              onClick={onRequireAuth}
              className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#161A20] px-3.5 py-2 text-xs font-semibold text-[#0D0F12] dark:text-white hover:border-slate-400 dark:hover:border-[#CCFF00]/60 transition-colors"
            >
              Sign in to Sync
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('showroom')}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#007C8C] dark:text-[#CCFF00] hover:underline"
          >
            <span>Add bikes from Showroom</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Garage Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Saved Machines
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#0D0F12] dark:text-white">
            {savedBikes.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Combined Battery Energy
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#007C8C] dark:text-[#00E5FF]">
            {totalKwh.toFixed(2)} kWh
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Garage Value · Top Speed
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#0D0F12] dark:text-[#CCFF00]">
            ${totalValue.toLocaleString()} · {maxSpeed} mph
          </p>
        </div>
      </div>

      {/* Saved Garage Machines */}
      <section>
        <h2 className="font-display text-xl font-bold text-[#0D0F12] dark:text-white mb-4">
          Saved in Garage ({savedBikes.length})
        </h2>

        {savedBikes.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedBikes.map((bike) => (
              <BikeCard
                key={bike.id}
                bike={bike}
                isSaved={true}
                isFavorited={favoriteIds.includes(bike.id)}
                onInspect={onInspectBike}
                onToggleSave={onToggleSave}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-12 text-center">
            <h3 className="font-display text-lg font-semibold text-[#0D0F12] dark:text-white">
              Your garage is empty
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Save any machine from the Showroom or Bike Detail view to track it here.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('showroom')}
              className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0D0F12] dark:bg-[#CCFF00] px-5 py-2 text-sm font-semibold text-white dark:text-[#0D0F12]"
            >
              <span>Browse Showroom</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {/* Favorited Machines */}
      {favoritedBikes.length > 0 && (
        <section>
          <h2 className="font-display text-xl font-bold text-[#0D0F12] dark:text-white mb-4">
            Favorited Bikes ({favoritedBikes.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {favoritedBikes.map((bike) => (
              <BikeCard
                key={bike.id}
                bike={bike}
                isSaved={garageIds.includes(bike.id)}
                isFavorited={true}
                onInspect={onInspectBike}
                onToggleSave={onToggleSave}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
