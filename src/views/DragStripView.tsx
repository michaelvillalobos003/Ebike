import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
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

function estimateRun(bike: Bike, distance: RaceDistance): RunResult {
  // Physics-inspired simulation grounded in power-to-weight (kW / lbs) and top-speed ceiling
  const powerToWeight = (bike.peakKw * 1000) / bike.weightLbs;
  const distMiles = distance === 'eighth' ? 0.125 : 0.25;
  const baseAccelFactor = Math.max(0.28, Math.min(1.65, powerToWeight / 55));
  const rawSeconds =
    (distance === 'eighth' ? 7.6 : 12.2) / Math.pow(baseAccelFactor, 0.36) +
    (distMiles * 3600) / Math.max(24, bike.topSpeedMph) * 0.42;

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

  // Scale animation duration cleanly to ~3.5s max real time for snappy visual feedback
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
  const winner =
    resultA.finishSeconds < resultB.finishSeconds
      ? `${bikeA.name} wins by ${(resultB.finishSeconds - resultA.finishSeconds).toFixed(2)}s`
      : resultB.finishSeconds < resultA.finishSeconds
      ? `${bikeB.name} wins by ${(resultA.finishSeconds - resultB.finishSeconds).toFixed(2)}s`
      : 'Dead heat finish';

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0D0F12] dark:text-white">
            Drag Strip Simulator
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Compare head-to-head electric acceleration calculated from peak kW output, curb weight, and top speed.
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

      {/* Lane Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-5">
          <label
            htmlFor="lane-a-select"
            className="text-xs font-semibold uppercase tracking-wider text-[#4D6600] dark:text-[#CCFF00]"
          >
            Lane A Machine
          </label>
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
          <div className="mt-4 flex items-center gap-4 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
            <span>{bikeA.peakKw} kW</span>
            <span aria-hidden="true">·</span>
            <span>{bikeA.weightLbs} lbs</span>
            <span aria-hidden="true">·</span>
            <span>{bikeA.topSpeedLabel}</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-5">
          <label
            htmlFor="lane-b-select"
            className="text-xs font-semibold uppercase tracking-wider text-[#007C8C] dark:text-[#00E5FF]"
          >
            Lane B Machine
          </label>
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
          <div className="mt-4 flex items-center gap-4 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
            <span>{bikeB.peakKw} kW</span>
            <span aria-hidden="true">·</span>
            <span>{bikeB.weightLbs} lbs</span>
            <span aria-hidden="true">·</span>
            <span>{bikeB.topSpeedLabel}</span>
          </div>
        </div>
      </div>

      {/* Track Surface */}
      <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-baseline gap-3">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Run Clock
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
              {winner}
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
