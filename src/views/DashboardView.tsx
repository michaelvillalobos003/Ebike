import { ArrowRight, Gauge } from 'lucide-react';
import { HERO_FLAGSHIP_IMAGE } from '../data/bikes';
import type { Bike, NavView } from '../types/bike';
import { BikeCard } from '../components/BikeCard';

interface DashboardViewProps {
  bikes: Bike[];
  garageIds: string[];
  onNavigate: (view: NavView) => void;
  onInspectBike: (bikeId: string) => void;
  onToggleSave: (bikeId: string) => void;
}

export function DashboardView({
  bikes,
  garageIds,
  onNavigate,
  onInspectBike,
  onToggleSave,
}: DashboardViewProps) {
  const featuredIds = [
    'e-ride-pro-ss-2',
    'sur-ron-light-bee-x',
    'super73-rx-mojave',
  ];
  const featuredBikes = bikes.filter((b) => featuredIds.includes(b.id));

  const maxSpeedBike = bikes.reduce((best, curr) =>
    curr.topSpeedMph > best.topSpeedMph ? curr : best
  );
  const maxPowerBike = bikes.reduce((best, curr) =>
    curr.peakKw > best.peakKw ? curr : best
  );
  const maxRangeBike = bikes.reduce((best, curr) =>
    curr.rangeMiles > best.rangeMiles ? curr : best
  );
  const minPriceBike = bikes.reduce((best, curr) =>
    curr.priceUsd < best.priceUsd ? curr : best
  );

  return (
    <div className="space-y-12">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-6 sm:p-8">
          <div>
            <p className="text-xs font-semibold tracking-wider uppercase text-[#007C8C] dark:text-[#00E5FF]">
              Electric Performance Lineup
            </p>
            <h1 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[#0D0F12] dark:text-white leading-[1.1] text-balance">
              Instant Torque. Zero Compromise.
            </h1>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-prose">
              Compare 8 benchmark e-motos, moped-style cruisers, and fat-tire electric bikes with verified battery architecture, peak power output, and head-to-head drag strip telemetry.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('showroom')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0D0F12] dark:bg-[#CCFF00] px-5 py-2.5 text-sm font-semibold text-white dark:text-[#0D0F12] hover:opacity-90 transition-opacity whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007C8C] dark:focus-visible:ring-[#CCFF00]"
            >
              <span>Browse Showroom</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('drag-strip')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 dark:border-white/15 bg-transparent px-4 py-2.5 text-sm font-semibold text-[#0D0F12] dark:text-white hover:border-slate-400 dark:hover:border-[#00E5FF]/60 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007C8C] dark:focus-visible:ring-[#CCFF00]"
            >
              <Gauge className="h-4 w-4 text-[#007C8C] dark:text-[#00E5FF]" aria-hidden="true" />
              <span>Drag Strip</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 relative overflow-hidden rounded-xl border border-slate-200 dark:border-white/10 bg-[#12151B] min-h-[260px]">
          <img
            src={HERO_FLAGSHIP_IMAGE}
            alt="High-voltage matte black electric dirt bike in dark concrete garage"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover lg:h-full"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 p-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#00E5FF]">
                Flagship Speed Benchmark · 72V 40Ah
              </p>
              <p className="mt-1 font-display text-xl sm:text-2xl font-bold text-white">
                E Ride Pro SS 2.0
              </p>
            </div>
            <button
              type="button"
              onClick={() => onInspectBike('e-ride-pro-ss-2')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#CCFF00] px-4 py-2 text-xs font-semibold text-[#0D0F12] hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <span>Inspect Machine</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Fleet Benchmark Strip */}
      <section aria-label="Fleet Benchmarks">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Top Speed Leader
            </p>
            <p className="mt-2 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#0D0F12] dark:text-[#CCFF00]">
              {maxSpeedBike.topSpeedLabel}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 truncate">
              {maxSpeedBike.name}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Peak Output Leader
            </p>
            <p className="mt-2 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#0D0F12] dark:text-[#00E5FF]">
              {maxPowerBike.peakKw} kW
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 truncate">
              {maxPowerBike.name}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Longest Range
            </p>
            <p className="mt-2 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#0D0F12] dark:text-white">
              {maxRangeBike.rangeMiles} mi
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 truncate">
              {maxRangeBike.name}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Entry Price
            </p>
            <p className="mt-2 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#0D0F12] dark:text-white">
              ${minPriceBike.priceUsd.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 truncate">
              {minPriceBike.name}
            </p>
          </div>
        </div>
      </section>

      {/* Featured Lineup */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0D0F12] dark:text-white">
              Featured Machines
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Highlighted builds across high-voltage E-Moto and street Moped-Style platforms.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('showroom')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#007C8C] dark:text-[#CCFF00] hover:underline whitespace-nowrap"
          >
            <span>View all {bikes.length} bikes</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredBikes.map((bike) => (
            <BikeCard
              key={bike.id}
              bike={bike}
              isSaved={garageIds.includes(bike.id)}
              onInspect={onInspectBike}
              onToggleSave={onToggleSave}
            />
          ))}
        </div>
      </section>

      {/* Complete Fleet Spec Matrix */}
      <section>
        <div className="mb-5">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0D0F12] dark:text-white">
            Full Fleet Specification Matrix
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Select any model row to open its full technical breakdown.
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20]">
          <table className="w-full min-w-[760px] text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-5">Model</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4 text-right">Top Speed</th>
                <th className="py-3.5 px-4 text-right">Battery</th>
                <th className="py-3.5 px-4 text-right">Peak Power</th>
                <th className="py-3.5 px-4 text-right">Range</th>
                <th className="py-3.5 px-4 text-right">Weight</th>
                <th className="py-3.5 px-5 text-right">Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/10 text-sm">
              {bikes.map((bike) => (
                <tr
                  key={bike.id}
                  onClick={() => onInspectBike(bike.id)}
                  className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                >
                  <td className="py-3.5 px-5 font-semibold text-[#0D0F12] dark:text-white">
                    {bike.name}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium text-[#007C8C] dark:text-[#00E5FF]">
                    {bike.category}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#0D0F12] dark:text-slate-200">
                    {bike.topSpeedLabel}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {bike.batterySpec}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#0D0F12] dark:text-slate-200">
                    {bike.peakKw} kW
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {bike.rangeMiles} mi
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {bike.weightLbs} lbs
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono font-semibold tabular-nums text-[#0D0F12] dark:text-[#CCFF00]">
                    ${bike.priceUsd.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
