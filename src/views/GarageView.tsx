import { ArrowRight } from 'lucide-react';
import type { Bike, NavView } from '../types/bike';
import { BikeCard } from '../components/BikeCard';

interface GarageViewProps {
  bikes: Bike[];
  garageIds: string[];
  onInspectBike: (bikeId: string) => void;
  onToggleSave: (bikeId: string) => void;
  onNavigate: (view: NavView) => void;
}

export function GarageView({
  bikes,
  garageIds,
  onInspectBike,
  onToggleSave,
  onNavigate,
}: GarageViewProps) {
  const savedBikes = bikes.filter((b) => garageIds.includes(b.id));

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
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0D0F12] dark:text-white">
            My Garage
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track your saved e-bikes and e-motos, total battery capacity, and fleet value.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('showroom')}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#007C8C] dark:text-[#CCFF00] hover:underline self-start sm:self-auto"
        >
          <span>Add bikes from Showroom</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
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

      {savedBikes.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedBikes.map((bike) => (
            <BikeCard
              key={bike.id}
              bike={bike}
              isSaved={true}
              onInspect={onInspectBike}
              onToggleSave={onToggleSave}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-12 text-center">
          <h2 className="font-display text-lg font-semibold text-[#0D0F12] dark:text-white">
            Your garage is empty
          </h2>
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
    </div>
  );
}
