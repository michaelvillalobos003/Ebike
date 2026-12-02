import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, RotateCcw, Trophy } from 'lucide-react';
import type { Bike } from '../types/bike';

interface DragStripViewProps {
  bikes: Bike[];
  laneAId: string;
  laneBId: string;
  onChangeLaneA: (id: string) => void;
  onChangeLaneB: (id: string) => void;
}

type RaceDistance = 'eighth' | 'quarter';

interface RunResult {
  finishSeconds: number;
  trapMph: number;
}

interface SpecComparisonRow {
  label: string;
  hint: string;
  aVal: number;
  bVal: number;
  aDisplay: string;
  bDisplay: string;
  higherWins: boolean;
  maxScale: number;
}

function estimateRun(bike: Bike, distance: RaceDistance): RunResult {
  const powerToWeight = (bike.peakKw * 1000) / bike.weightLbs;
  const distMiles = distance === 'eighth' ? 0.125 : 0.25;
  const baseAccelFactor = Math.max(0.28, Math.min(1.65, powerToWeight / 55));
  const rawSeconds =
    (distance === 'eighth' ? 7.6 : 12.2) / Math.pow(baseAccelFactor, 0.36) +
    ((distMiles * 3600) / Math.max(24, bike.topSpeedMph)) * 0.42;

  const finishSeconds = Number(rawSeconds.toFixed(2));
  const trapMph = Math.min(
    bike.topSpeedMph,
    Math.round(bike.topSpeedMph * (distance === 'quarter' ? 0.98 : 0.89))
  );
  return { finishSeconds, trapMph };
}

export function DragStripView({
  bikes,
  laneAId,
  laneBId,
  onChangeLaneA,
  onChangeLaneB,
}: DragStripViewProps) {
  const [distance, setDistance] = useState<RaceDistance>('eighth');
  const [isRunning, setIsRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const bikeA = useMemo(
    () => bikes.find((b) => b.id === laneAId) ?? bikes[0],
    [bikes, laneAId]
  );
  const bikeB = useMemo(
    () => bikes.find((b) => b.id === laneBId) ?? bikes[1],
    [bikes, laneBId]
  );

  const resultA = useMemo(() => estimateRun(bikeA, distance), [bikeA, distance]);
  const resultB = useMemo(() => estimateRun(bikeB, distance), [bikeB, distance]);

  const simMaxSeconds = Math.max(resultA.finishSeconds, resultB.finishSeconds);
  const animScale = simMaxSeconds > 0 ? 3.2 / simMaxSeconds : 1;

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const resetRun = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsRunning(false);
    setElapsed(0);
  };

  const launchRun = () => {
    resetRun();
    setIsRunning(true);
    startTimeRef.current = performance.now();

    const step = (now: number) => {
      const realDelta = (now - startTimeRef.current) / 1000;
      const simElapsed = Math.min(simMaxSeconds, realDelta / animScale);
      setElapsed(simElapsed);

      if (simElapsed < simMaxSeconds) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setIsRunning(false);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(step);
  };

  const progressA =
    elapsed === 0 ? 0 : Math.min(1, elapsed / resultA.finishSeconds);
  const progressB =
    elapsed === 0 ? 0 : Math.min(1, elapsed / resultB.finishSeconds);

  const finished = !isRunning && elapsed >= simMaxSeconds && elapsed > 0;
  const raceWinner =
    resultA.finishSeconds < resultB.finishSeconds
      ? `${bikeA.name} wins by ${(resultB.finishSeconds - resultA.finishSeconds).toFixed(2)}s`
      : resultB.finishSeconds < resultA.finishSeconds
      ? `${bikeB.name} wins by ${(resultA.finishSeconds - resultB.finishSeconds).toFixed(2)}s`
      : 'Dead heat finish';

  const specRows: SpecComparisonRow[] = useMemo(() => {
    const maxSpeed = Math.max(...bikes.map((b) => b.topSpeedMph));
    const maxPower = Math.max(...bikes.map((b) => b.peakKw));
    const maxVoltage = Math.max(...bikes.map((b) => b.voltage));
    const maxRange = Math.max(...bikes.map((b) => b.rangeMiles));
    const maxWeight = Math.max(...bikes.map((b) => b.weightLbs));
    const maxPrice = Math.max(...bikes.map((b) => b.priceUsd));

    return [
      {
        label: 'Top Speed (MPH)',
        hint: 'Higher wins',
        aVal: bikeA.topSpeedMph,
        bVal: bikeB.topSpeedMph,
        aDisplay: bikeA.topSpeedLabel,
        bDisplay: bikeB.topSpeedLabel,
        higherWins: true,
        maxScale: maxSpeed,
      },
      {
        label: 'Peak Power (kW)',
        hint: 'Higher wins',
        aVal: bikeA.peakKw,
        bVal: bikeB.peakKw,
        aDisplay: `${bikeA.peakKw} kW`,
        bDisplay: `${bikeB.peakKw} kW`,
        higherWins: true,
        maxScale: maxPower,
      },
      {
        label: 'Battery Voltage',
        hint: 'Higher wins',
        aVal: bikeA.voltage,
        bVal: bikeB.voltage,
        aDisplay: bikeA.batterySpec,
        bDisplay: bikeB.batterySpec,
        higherWins: true,
        maxScale: maxVoltage,
      },
      {
        label: 'Range',
        hint: 'Higher wins',
        aVal: bikeA.rangeMiles,
        bVal: bikeB.rangeMiles,
        aDisplay: `${bikeA.rangeMiles} mi`,
        bDisplay: `${bikeB.rangeMiles} mi`,
        higherWins: true,
        maxScale: maxRange,
      },
      {
        label: 'Weight',
        hint: 'Lighter wins',
        aVal: bikeA.weightLbs,
        bVal: bikeB.weightLbs,
        aDisplay: `${bikeA.weightLbs} lbs`,
        bDisplay: `${bikeB.weightLbs} lbs`,
        higherWins: false,
        maxScale: maxWeight,
      },
      {
        label: 'Price',
        hint: 'Lower price wins',
        aVal: bikeA.priceUsd,
        bVal: bikeB.priceUsd,
        aDisplay: `$${bikeA.priceUsd.toLocaleString()}`,
        bDisplay: `$${bikeB.priceUsd.toLocaleString()}`,
        higherWins: false,
        maxScale: maxPrice,
      },
    ];
  }, [bikes, bikeA, bikeB]);

  const scoreSummary = specRows.reduce(
    (acc, row) => {
      if (row.aVal === row.bVal) return acc;
      const aWins = row.higherWins ? row.aVal > row.bVal : row.aVal < row.bVal;
      return aWins
        ? { a: acc.a + 1, b: acc.b }
        : { a: acc.a, b: acc.b + 1 };
    },
    { a: 0, b: 0 }
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0D0F12] dark:text-white">
            Drag Strip &amp; Comparison Tool
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Select Bike A and Bike B to compare every key telemetry metric side-by-side and run a simulated head-to-head drag launch.
          </p>
        </div>

        {/* Distance Toggle */}
        <div
          role="group"
          aria-label="Race distance"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-1 self-start"
        >
          <button
            type="button"
            onClick={() => {
              resetRun();
              setDistance('eighth');
            }}
            className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              distance === 'eighth'
                ? 'bg-[#0D0F12] text-white dark:bg-[#CCFF00] dark:text-[#0D0F12]'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#0D0F12] dark:hover:text-white'
            }`}
          >
            1/8 Mile (660 ft)
          </button>
          <button
            type="button"
            onClick={() => {
              resetRun();
              setDistance('quarter');
            }}
            className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              distance === 'quarter'
                ? 'bg-[#0D0F12] text-white dark:bg-[#CCFF00] dark:text-[#0D0F12]'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#0D0F12] dark:hover:text-white'
            }`}
          >
            1/4 Mile (1,320 ft)
          </button>
        </div>
      </div>

      {/* Bike A & Bike B Dropdown Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="lane-a-select"
              className="text-xs font-semibold uppercase tracking-wider text-[#4D6600] dark:text-[#CCFF00]"
            >
              Bike A (Lane A)
            </label>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {scoreSummary.a} spec wins
            </span>
          </div>
          <select
            id="lane-a-select"
            value={bikeA.id}
            onChange={(e) => {
              resetRun();
              onChangeLaneA(e.target.value);
            }}
            className="mt-2 min-h-[42px] w-full rounded-lg border border-slate-300 dark:border-white/15 bg-[#F4F6F8] dark:bg-[#0D0F12] px-3 py-2 text-sm font-semibold text-[#0D0F12] dark:text-white focus:border-[#007C8C] dark:focus:border-[#CCFF00] focus:outline-none"
          >
            {bikes.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} — {b.peakKw} kW / {b.topSpeedLabel}
              </option>
            ))}
          </select>
          <div className="mt-3 flex items-center gap-3 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
            <span>{bikeA.category}</span>
            <span aria-hidden="true">·</span>
            <span>{bikeA.batterySpec}</span>
            <span aria-hidden="true">·</span>
            <span>${bikeA.priceUsd.toLocaleString()}</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="lane-b-select"
              className="text-xs font-semibold uppercase tracking-wider text-[#007C8C] dark:text-[#00E5FF]"
            >
              Bike B (Lane B)
            </label>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {scoreSummary.b} spec wins
            </span>
          </div>
          <select
            id="lane-b-select"
            value={bikeB.id}
            onChange={(e) => {
              resetRun();
              onChangeLaneB(e.target.value);
            }}
            className="mt-2 min-h-[42px] w-full rounded-lg border border-slate-300 dark:border-white/15 bg-[#F4F6F8] dark:bg-[#0D0F12] px-3 py-2 text-sm font-semibold text-[#0D0F12] dark:text-white focus:border-[#007C8C] dark:focus:border-[#CCFF00] focus:outline-none"
          >
            {bikes.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} — {b.peakKw} kW / {b.topSpeedLabel}
              </option>
            ))}
          </select>
          <div className="mt-3 flex items-center gap-3 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
            <span>{bikeB.category}</span>
            <span aria-hidden="true">·</span>
            <span>{bikeB.batterySpec}</span>
            <span aria-hidden="true">·</span>
            <span>${bikeB.priceUsd.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Side-by-Side Spec Comparison Tool */}
      <section
        aria-label="Side-by-side specification comparison"
        className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-6"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0D0F12] dark:text-white">
              Side-by-Side Spec Comparison
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Visual stat bars highlight which machine wins each specification.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="text-[#4D6600] dark:text-[#CCFF00]">
              Bike A: {bikeA.name}
            </span>
            <span className="text-slate-400">vs</span>
            <span className="text-[#007C8C] dark:text-[#00E5FF]">
              Bike B: {bikeB.name}
            </span>
          </div>
        </div>

        <div className="mt-5 space-y-5">
          {specRows.map((row) => {
            const isTie = row.aVal === row.bVal;
            const aWins =
              !isTie && (row.higherWins ? row.aVal > row.bVal : row.aVal < row.bVal);
            const bWins = !isTie && !aWins;

            const aScale = Math.max(0.08, row.aVal / row.maxScale);
            const bScale = Math.max(0.08, row.bVal / row.maxScale);

            return (
              <div
                key={row.label}
                className="border-b last:border-b-0 border-slate-100 dark:border-white/5 pb-4 last:pb-0"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-semibold text-[#0D0F12] dark:text-white">
                      {row.label}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      ({row.hint})
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    {isTie ? (
                      <span className="text-slate-500 dark:text-slate-400">Tie</span>
                    ) : (
                      <>
                        <Trophy
                          className={`h-3.5 w-3.5 ${
                            aWins
                              ? 'text-[#4D6600] dark:text-[#CCFF00]'
                              : 'text-[#007C8C] dark:text-[#00E5FF]'
                          }`}
                          aria-hidden="true"
                        />
                        <span
                          className={
                            aWins
                              ? 'text-[#4D6600] dark:text-[#CCFF00]'
                              : 'text-[#007C8C] dark:text-[#00E5FF]'
                          }
                        >
                          {aWins ? `${bikeA.name} wins` : `${bikeB.name} wins`}
                        </span>
                      </>
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Bike A Bar */}
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="truncate text-slate-600 dark:text-slate-400">
                        {bikeA.name}
                      </span>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          aWins
                            ? 'text-[#4D6600] dark:text-[#CCFF00]'
                            : 'text-[#0D0F12] dark:text-slate-300'
                        }`}
                      >
                        {row.aDisplay}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#0D0F12]">
                      <div
                        className={`h-full rounded-full origin-left transition-transform duration-300 ${
                          aWins
                            ? 'bg-[#0D0F12] dark:bg-[#CCFF00]'
                            : 'bg-slate-400 dark:bg-slate-600'
                        }`}
                        style={{ transform: `scaleX(${aScale})` }}
                      />
                    </div>
                  </div>

                  {/* Bike B Bar */}
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="truncate text-slate-600 dark:text-slate-400">
                        {bikeB.name}
                      </span>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          bWins
                            ? 'text-[#007C8C] dark:text-[#00E5FF]'
                            : 'text-[#0D0F12] dark:text-slate-300'
                        }`}
                      >
                        {row.bDisplay}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#0D0F12]">
                      <div
                        className={`h-full rounded-full origin-left transition-transform duration-300 ${
                          bWins
                            ? 'bg-[#007C8C] dark:bg-[#00E5FF]'
                            : 'bg-slate-400 dark:bg-slate-600'
                        }`}
                        style={{ transform: `scaleX(${bScale})` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Drag Launch Track Surface */}
      <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-baseline gap-3">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Launch Simulator Clock
            </span>
            <span className="font-mono text-2xl font-bold tabular-nums text-[#0D0F12] dark:text-white">
              {elapsed.toFixed(2)}s
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={launchRun}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0D0F12] dark:bg-[#CCFF00] px-5 py-2 text-sm font-semibold text-white dark:text-[#0D0F12] hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>{isRunning ? 'Restart Run' : 'Launch Run'}</span>
            </button>
            <button
              type="button"
              onClick={resetRun}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-white/30 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Lane A Progress */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-semibold text-[#0D0F12] dark:text-white">
              {bikeA.name}
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
              {finished || progressA >= 1
                ? `${resultA.finishSeconds.toFixed(2)}s @ ${resultA.trapMph} mph`
                : 'Ready'}
            </span>
          </div>
          <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#0D0F12]">
            <div
              className="h-full rounded-full bg-[#0D0F12] dark:bg-[#CCFF00] origin-left"
              style={{ transform: `scaleX(${Math.max(0.02, progressA)})` }}
            />
          </div>
        </div>

        {/* Lane B Progress */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-semibold text-[#0D0F12] dark:text-white">
              {bikeB.name}
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
              {finished || progressB >= 1
                ? `${resultB.finishSeconds.toFixed(2)}s @ ${resultB.trapMph} mph`
                : 'Ready'}
            </span>
          </div>
          <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#0D0F12]">
            <div
              className="h-full rounded-full bg-[#007C8C] dark:bg-[#00E5FF] origin-left"
              style={{ transform: `scaleX(${Math.max(0.02, progressB)})` }}
            />
          </div>
        </div>

        {finished && (
          <div className="border-t border-slate-200 dark:border-white/10 pt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="font-display text-base font-semibold text-[#0D0F12] dark:text-[#CCFF00]">
              {raceWinner}
            </p>
            <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              Distance: {distance === 'eighth' ? '1/8 Mile' : '1/4 Mile'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
