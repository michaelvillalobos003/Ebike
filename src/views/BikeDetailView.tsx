import { ArrowLeft, Bookmark, Check, Gauge } from 'lucide-react';
import type { Bike, NavView } from '../types/bike';
import { BikeVisual } from '../components/BikeVisual';

interface BikeDetailViewProps {
  bikes: Bike[];
  selectedBike: Bike;
  isSaved: boolean;
  onSelectBike: (bikeId: string) => void;
  onToggleSave: (bikeId: string) => void;
  onSendToDragStrip: (bikeId: string) => void;
  onNavigate: (view: NavView) => void;
}

export function BikeDetailView({
  bikes,
  selectedBike,
  isSaved,
  onSelectBike,
  onToggleSave,
  onSendToDragStrip,
  onNavigate,
}: BikeDetailViewProps) {
  const wattHours = selectedBike.voltage * selectedBike.ampHours;
  const wattsPerLb = Math.round((selectedBike.peakKw * 1000) / selectedBike.weightLbs);

  const maxSpeed = Math.max(...bikes.map((b) => b.topSpeedMph));
  const maxPower = Math.max(...bikes.map((b) => b.peakKw));
  const maxRange = Math.max(...bikes.map((b) => b.rangeMiles));
  const maxWattsPerLb = Math.max(
    ...bikes.map((b) => Math.round((b.peakKw * 1000) / b.weightLbs))
  );

  const benchmarks = [
    {
      label: 'Top Speed',
      value: selectedBike.topSpeedLabel,
      percent: Math.round((selectedBike.topSpeedMph / maxSpeed) * 100),
      leader: `${maxSpeed} mph max`,
    },
    {
      label: 'Peak Output',
      value: `${selectedBike.peakKw} kW`,
      percent: Math.round((selectedBike.peakKw / maxPower) * 100),
      leader: `${maxPower} kW max`,
    },
    {
      label: 'Estimated Range',
      value: `${selectedBike.rangeMiles} mi`,
      percent: Math.round((selectedBike.rangeMiles / maxRange) * 100),
      leader: `${maxRange} mi max`,
    },
    {
      label: 'Power-to-Weight',
      value: `${wattsPerLb} W/lb`,
      percent: Math.round((wattsPerLb / maxWattsPerLb) * 100),
      leader: `${maxWattsPerLb} W/lb max`,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Top Bar: Back + Machine Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('showroom')}
          className="inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0D0F12] dark:text-slate-400 dark:hover:text-white transition-colors self-start"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Showroom</span>
        </button>

        <div className="flex items-center gap-3">
          <label
            htmlFor="bike-detail-switcher"
            className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap"
          >
            Select Model
          </label>
          <select
            id="bike-detail-switcher"
            value={selectedBike.id}
            onChange={(e) => onSelectBike(e.target.value)}
            className="min-h-[40px] rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#161A20] px-3 py-2 text-sm font-medium text-[#0D0F12] dark:text-white focus:border-[#007C8C] dark:focus:border-[#CCFF00] focus:outline-none"
          >
            {bikes.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.category})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main 2-Column Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 overflow-hidden rounded-xl border border-slate-200 dark:border-white/10 bg-[#12151B]">
          <BikeVisual
            name={selectedBike.name}
            category={selectedBike.category}
            imageSrc={selectedBike.imageSrc}
            svgVariant={selectedBike.svgVariant}
            aspectClass="aspect-[4/3] lg:h-full lg:min-h-[420px]"
          />
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-6 sm:p-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span className="text-[#007C8C] dark:text-[#00E5FF]">
                {selectedBike.category}
              </span>
              <span aria-hidden="true">·</span>
              <span>{selectedBike.brand}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{selectedBike.batterySpec}</span>
            </div>

            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-3">
              <h1 className="font-display text-3xl font-bold tracking-tight text-[#0D0F12] dark:text-white">
                {selectedBike.name}
              </h1>
              <span className="font-mono text-2xl font-bold tabular-nums text-[#0D0F12] dark:text-[#CCFF00]">
                ${selectedBike.priceUsd.toLocaleString()}
              </span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {selectedBike.summary}
            </p>

            {/* Primary 6-Metric Grid */}
            <dl className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-b border-slate-200 dark:border-white/10 py-5">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Top Speed</dt>
                <dd className="mt-1 font-mono text-base font-bold tabular-nums text-[#0D0F12] dark:text-white">
                  {selectedBike.topSpeedLabel}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Battery</dt>
                <dd className="mt-1 font-mono text-base font-bold tabular-nums text-[#0D0F12] dark:text-white">
                  {selectedBike.batterySpec}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Peak Power</dt>
                <dd className="mt-1 font-mono text-base font-bold tabular-nums text-[#0D0F12] dark:text-white">
                  {selectedBike.peakKw} kW
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Range</dt>
                <dd className="mt-1 font-mono text-base font-bold tabular-nums text-[#0D0F12] dark:text-white">
                  {selectedBike.rangeMiles} mi
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Curb Weight</dt>
                <dd className="mt-1 font-mono text-base font-bold tabular-nums text-[#0D0F12] dark:text-white">
                  {selectedBike.weightLbs} lbs
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Energy Pack</dt>
                <dd className="mt-1 font-mono text-base font-bold tabular-nums text-[#007C8C] dark:text-[#00E5FF]">
                  {wattHours.toLocaleString()} Wh
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => onToggleSave(selectedBike.id)}
              aria-pressed={isSaved}
              className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                isSaved
                  ? 'border border-[#007C8C] bg-[#007C8C]/10 text-[#007C8C] dark:border-[#00E5FF]/50 dark:bg-[#00E5FF]/10 dark:text-[#00E5FF]'
                  : 'bg-[#0D0F12] text-white dark:bg-[#CCFF00] dark:text-[#0D0F12] hover:opacity-90'
              }`}
            >
              {isSaved ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Saved in My Garage</span>
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                  <span>Save to My Garage</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onSendToDragStrip(selectedBike.id)}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-white/15 px-4 py-2.5 text-sm font-semibold text-[#0D0F12] dark:text-white hover:border-slate-400 dark:hover:border-[#CCFF00]/60 transition-colors whitespace-nowrap"
            >
              <Gauge className="h-4 w-4 text-[#007C8C] dark:text-[#00E5FF]" aria-hidden="true" />
              <span>Race on Drag Strip</span>
            </button>
          </div>
        </div>
      </section>

      {/* Chassis Hardware & Fleet Comparison */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-6">
          <h2 className="font-display text-lg font-semibold text-[#0D0F12] dark:text-white">
            Chassis &amp; Hardware Architecture
          </h2>
          <dl className="mt-4 divide-y divide-slate-200 dark:divide-white/10 text-sm">
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Drivetrain</dt>
              <dd className="font-medium text-right text-[#0D0F12] dark:text-slate-200">
                {selectedBike.drivetrain}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Suspension</dt>
              <dd className="font-medium text-right text-[#0D0F12] dark:text-slate-200">
                {selectedBike.suspension}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Power-to-Weight Ratio</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#0D0F12] dark:text-[#CCFF00]">
                {wattsPerLb} W/lb
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Cost per Watt-Hour</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#0D0F12] dark:text-slate-200">
                ${(selectedBike.priceUsd / wattHours).toFixed(2)} / Wh
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-6">
          <h2 className="font-display text-lg font-semibold text-[#0D0F12] dark:text-white">
            Fleet Percentile Comparison
          </h2>
          <div className="mt-5 space-y-4">
            {benchmarks.map((item) => (
              <div key={item.label}>
                <div className="flex items-baseline justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    {item.label}
                  </span>
                  <div className="flex items-baseline gap-2 font-mono tabular-nums">
                    <span className="font-semibold text-[#0D0F12] dark:text-white">
                      {item.value}
                    </span>
                    <span className="text-slate-400">/ {item.leader}</span>
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#007C8C] dark:bg-[#CCFF00] transition-transform duration-300 origin-left"
                    style={{ transform: `scaleX(${Math.max(0.06, item.percent / 100)})` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
