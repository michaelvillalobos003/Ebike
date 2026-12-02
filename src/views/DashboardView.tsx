import { useState } from 'react';
import { ArrowRight, Check, Gauge } from 'lucide-react';
import { HERO_FLAGSHIP_IMAGE } from '../data/bikes';
import type { PollCounts, PollOptionId } from '../hooks/useFirebaseSync';
import type { Bike, NavView } from '../types/bike';
import { BikeCard } from '../components/BikeCard';
import { BikeVisual } from '../components/BikeVisual';

interface DashboardViewProps {
  bikes: Bike[];
  garageIds: string[];
  favoriteIds: string[];
  pollCounts: PollCounts;
  pollLoaded: boolean;
  userPollVote: PollOptionId | null;
  isSignedIn: boolean;
  onVotePoll: (optionId: PollOptionId) => Promise<boolean>;
  onRequireAuth: (reason: string) => void;
  onNavigate: (view: NavView) => void;
  onInspectBike: (bikeId: string) => void;
  onToggleSave: (bikeId: string) => void;
  onToggleFavorite: (bikeId: string) => void;
}

const POLL_OPTIONS: {
  id: PollOptionId;
  label: string;
  sublabel: string;
  countKey: keyof Omit<PollCounts, 'totalVotes'>;
}[] = [
  {
    id: 'sur-ron-light-bee-x',
    label: 'Sur-Ron Light Bee X',
    sublabel: '$4,499 · 50 mph · 10 kW',
    countKey: 'optSurRon',
  },
  {
    id: 'talaria-sting-r-mx4',
    label: 'Talaria Sting R MX4',
    sublabel: '$4,500 · 53 mph · 8 kW',
    countKey: 'optTalaria',
  },
  {
    id: 'super73-rx-mojave',
    label: 'Super73-RX Mojave',
    sublabel: '$3,995 · 28+ mph · 2 kW',
    countKey: 'optSuper73',
  },
  {
    id: 'ridstar-q20',
    label: 'Ridstar Q20',
    sublabel: '$1,099 · 33 mph · 1.5 kW',
    countKey: 'optRidstar',
  },
];

export function DashboardView({
  bikes,
  garageIds,
  favoriteIds,
  pollCounts,
  pollLoaded,
  userPollVote,
  isSignedIn,
  onVotePoll,
  onRequireAuth,
  onNavigate,
  onInspectBike,
  onToggleSave,
  onToggleFavorite,
}: DashboardViewProps) {
  const [votingOption, setVotingOption] = useState<PollOptionId | null>(null);
  const [voteNotice, setVoteNotice] = useState<string | null>(null);

  const featuredIds = [
    'e-ride-pro-ss-2',
    'sur-ron-light-bee-x',
    'super73-rx-mojave',
  ];
  const featuredBikes = bikes.filter((b) => featuredIds.includes(b.id));
  const spotlightBike =
    bikes.find((b) => b.id === 'sur-ron-light-bee-x') ?? bikes[0];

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

  const handleCastVote = async (optionId: PollOptionId) => {
    if (!isSignedIn) {
      onRequireAuth('Sign in with Google or Email to save your poll vote.');
      return;
    }

    setVotingOption(optionId);
    setVoteNotice(null);
    try {
      const ok = await onVotePoll(optionId);
      if (ok) {
        const picked = POLL_OPTIONS.find((o) => o.id === optionId);
        setVoteNotice(`Vote recorded for ${picked?.label ?? 'your selection'}.`);
      }
    } finally {
      setVotingOption(null);
    }
  };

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

      {/* Featured Bike Spotlight + Community Poll */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Featured Bike Spotlight */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] overflow-hidden">
          <div className="grid grid-cols-1 sm:grid-cols-12 h-full items-stretch">
            <div className="sm:col-span-6 bg-[#12151B]">
              <BikeVisual
                name={spotlightBike.name}
                category={spotlightBike.category}
                imageSrc={spotlightBike.imageSrc}
                svgVariant={spotlightBike.svgVariant}
                aspectClass="aspect-[4/3] sm:h-full"
              />
            </div>

            <div className="sm:col-span-6 flex flex-col justify-between p-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#007C8C] dark:text-[#00E5FF]">
                  Featured Bike Spotlight
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold text-[#0D0F12] dark:text-white">
                  {spotlightBike.name}
                </h2>
                <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#0D0F12] dark:text-[#CCFF00]">
                  ${spotlightBike.priceUsd.toLocaleString()} · {spotlightBike.batterySpec}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {spotlightBike.summary}
                </p>

                <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-200 dark:border-white/10 pt-4 text-xs">
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Top Speed</dt>
                    <dd className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#0D0F12] dark:text-white">
                      {spotlightBike.topSpeedLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Peak Power</dt>
                    <dd className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#0D0F12] dark:text-white">
                      {spotlightBike.peakKw} kW
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Range</dt>
                    <dd className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#0D0F12] dark:text-white">
                      {spotlightBike.rangeMiles} mi
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Weight</dt>
                    <dd className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#0D0F12] dark:text-white">
                      {spotlightBike.weightLbs} lbs
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onInspectBike(spotlightBike.id)}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0D0F12] dark:bg-[#CCFF00] px-4 py-2 text-xs font-semibold text-white dark:text-[#0D0F12] hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <span>Full Telemetry</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Poll / Voting Widget */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-6">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#007C8C] dark:text-[#00E5FF]">
                Community Poll
              </p>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {pollLoaded ? `${pollCounts.totalVotes} votes` : 'Loading...'}
              </span>
            </div>

            <h2 className="mt-2 font-display text-xl font-bold text-[#0D0F12] dark:text-white">
              Best E-Moto Under $4,500?
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Cast or update your vote to see live community percentages.
            </p>

            <div className="mt-5 space-y-3">
              {POLL_OPTIONS.map((opt) => {
                const count = pollCounts[opt.countKey];
                const pct =
                  pollCounts.totalVotes > 0
                    ? Math.round((count / pollCounts.totalVotes) * 100)
                    : 0;
                const isSelected = userPollVote === opt.id;
                const isBusy = votingOption === opt.id;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={votingOption !== null}
                    onClick={() => void handleCastVote(opt.id)}
                    aria-pressed={isSelected}
                    className={`relative w-full overflow-hidden rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007C8C] dark:focus-visible:ring-[#CCFF00] ${
                      isSelected
                        ? 'border-[#007C8C] dark:border-[#CCFF00]'
                        : 'border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/25'
                    }`}
                  >
                    {/* Live Percentage Bar */}
                    <div
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 origin-left transition-transform duration-300 ${
                        isSelected
                          ? 'bg-[#007C8C]/15 dark:bg-[#CCFF00]/15'
                          : 'bg-slate-200/70 dark:bg-white/[0.06]'
                      }`}
                      style={{
                        width: '100%',
                        transform: `scaleX(${pct / 100})`,
                      }}
                    />

                    <div className="relative z-10 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {isSelected && (
                            <Check
                              className="h-3.5 w-3.5 text-[#007C8C] dark:text-[#CCFF00] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span className="truncate text-sm font-semibold text-[#0D0F12] dark:text-white">
                            {opt.label}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                          {opt.sublabel}
                        </p>
                      </div>

                      <div className="text-right font-mono tabular-nums shrink-0">
                        <span className="text-sm font-bold text-[#0D0F12] dark:text-white">
                          {isBusy ? '...' : `${pct}%`}
                        </span>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {count}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 text-xs">
            {voteNotice ? (
              <p role="status" className="font-medium text-[#007C8C] dark:text-[#CCFF00]">
                {voteNotice}
              </p>
            ) : (
              <p className="text-slate-500 dark:text-slate-400">
                {isSignedIn
                  ? userPollVote
                    ? 'Your vote is saved in Firestore.'
                    : 'Click any contender to vote.'
                  : 'Sign in to cast and save your vote.'}
              </p>
            )}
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
              isFavorited={favoriteIds.includes(bike.id)}
              onInspect={onInspectBike}
              onToggleSave={onToggleSave}
              onToggleFavorite={onToggleFavorite}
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
