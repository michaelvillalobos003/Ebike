import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Edit3,
  Lock,
  Plus,
  Save,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import type { AuthModalMode } from '../components/AuthModal';
import { BikeCard } from '../components/BikeCard';
import { BikeVisual } from '../components/BikeVisual';
import {
  MOD_CHECKLIST_ITEMS,
  type Bike,
  type BuildCategory,
  type CreateGarageBuildInput,
  type GarageBuild,
  type ModChecklist,
  type NavView,
  type OwnershipStatus,
  type SvgVariant,
  type UpdateGarageBuildInput,
} from '../types/bike';

interface GarageViewProps {
  bikes: Bike[];
  garageIds: string[];
  garageBuilds: GarageBuild[];
  favoriteIds: string[];
  isSignedIn: boolean;
  authReady: boolean;
  buildsLoaded: boolean;
  onRequireAuth: (mode: AuthModalMode, reason?: string) => void;
  onCreateBuild: (input: CreateGarageBuildInput) => Promise<void>;
  onUpdateBuild: (buildId: string, patch: UpdateGarageBuildInput) => Promise<void>;
  onDeleteBuild: (buildId: string, catalogBikeId?: string) => Promise<void>;
  onInspectBike: (bikeId: string) => void;
  onToggleSave: (bikeId: string) => void;
  onToggleFavorite: (bikeId: string) => void;
  onNavigate: (view: NavView) => void;
}

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

function getSvgVariantForCategory(category: BuildCategory): SvgVariant {
  if (category === 'Moped-Style') return 'moped';
  if (category === 'Fat Tire') return 'fat-tire';
  return 'emoto';
}

function getModCompletion(mods: ModChecklist): { completed: number; total: number; percent: number } {
  const total = MOD_CHECKLIST_ITEMS.length;
  const completed = MOD_CHECKLIST_ITEMS.filter((item) => mods[item.key]).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, total, percent };
}

interface GarageBuildCardProps {
  build: GarageBuild;
  catalogBike?: Bike;
  onUpdate: (buildId: string, patch: UpdateGarageBuildInput, feedbackLabel: string) => Promise<void>;
  onDelete: (buildId: string, catalogBikeId?: string, buildNickname?: string) => Promise<void>;
  onInspectBike: (bikeId: string) => void;
}

function GarageBuildCard({
  build,
  catalogBike,
  onUpdate,
  onDelete,
  onInspectBike,
}: GarageBuildCardProps) {
  const [editingNickname, setEditingNickname] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState(build.nickname);
  const [nicknameError, setNicknameError] = useState<string | null>(null);

  const [notesDraft, setNotesDraft] = useState(build.notes);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  useEffect(() => {
    if (!editingNickname) {
      setNicknameDraft(build.nickname);
      setNicknameError(null);
    }
  }, [build.nickname, editingNickname]);

  useEffect(() => {
    setNotesDraft(build.notes);
  }, [build.notes]);

  const { completed, total, percent } = getModCompletion(build.mods);
  const notesDirty = notesDraft !== build.notes;
  const svgVariant = catalogBike?.svgVariant ?? getSvgVariantForCategory(build.category);

  const handleSaveNickname = async () => {
    const trimmed = nicknameDraft.trim();
    if (!trimmed) {
      setNicknameError('Build nickname cannot be empty.');
      return;
    }
    setNicknameError(null);
    setBusyAction('nickname');
    try {
      await onUpdate(
        build.id,
        {
          nickname: trimmed,
          ownershipStatus: build.ownershipStatus,
          notes: notesDraft,
          mods: build.mods,
        },
        `Updated nickname to "${trimmed}".`
      );
      setEditingNickname(false);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSetOwnership = async (nextStatus: OwnershipStatus) => {
    if (nextStatus === build.ownershipStatus) return;
    setBusyAction('ownership');
    try {
      await onUpdate(
        build.id,
        {
          nickname: build.nickname,
          ownershipStatus: nextStatus,
          notes: notesDraft,
          mods: build.mods,
        },
        `Marked "${build.nickname}" as ${nextStatus}.`
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleMod = async (key: keyof ModChecklist, label: string) => {
    const nextMods: ModChecklist = {
      ...build.mods,
      [key]: !build.mods[key],
    };
    setBusyAction(`mod-${key}`);
    try {
      await onUpdate(
        build.id,
        {
          nickname: build.nickname,
          ownershipStatus: build.ownershipStatus,
          notes: notesDraft,
          mods: nextMods,
        },
        `${nextMods[key] ? 'Checked' : 'Unchecked'} ${label} on "${build.nickname}".`
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveNotes = async () => {
    setBusyAction('notes');
    try {
      await onUpdate(
        build.id,
        {
          nickname: build.nickname,
          ownershipStatus: build.ownershipStatus,
          notes: notesDraft,
          mods: build.mods,
        },
        `Saved personal notes for "${build.nickname}".`
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleConfirmDelete = async () => {
    setBusyAction('delete');
    try {
      await onDelete(build.id, build.catalogBikeId || undefined, build.nickname);
    } finally {
      setBusyAction(null);
      setConfirmingDelete(false);
    }
  };

  return (
    <article className="flex flex-col rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] overflow-hidden shadow-xs">
      {/* Visual header */}
      <div className="relative">
        <BikeVisual
          name={build.bikeName}
          category={build.category}
          imageSrc={catalogBike?.imageSrc}
          svgVariant={svgVariant}
          aspectClass="aspect-[16/9]"
        />
        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0D0F12]/80 to-transparent pointer-events-none" />
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-xs">
          <span className="font-mono font-semibold uppercase tracking-wider text-white/90 truncate">
            {build.category} · {build.bikeName}
          </span>
          {catalogBike && (
            <button
              type="button"
              onClick={() => onInspectBike(catalogBike.id)}
              className="shrink-0 rounded bg-[#0D0F12]/75 px-2 py-1 text-[11px] font-medium text-[#CCFF00] hover:bg-[#0D0F12] transition-colors"
            >
              View Spec Sheet
            </button>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col gap-5 p-5">
        {/* Title & Nickname Editor */}
        <div>
          {editingNickname ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={nicknameDraft}
                  onChange={(e) => {
                    setNicknameDraft(e.target.value);
                    if (nicknameError) setNicknameError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleSaveNickname();
                    } else if (e.key === 'Escape') {
                      setEditingNickname(false);
                      setNicknameDraft(build.nickname);
                      setNicknameError(null);
                    }
                  }}
                  maxLength={60}
                  aria-label="Edit build nickname"
                  className="flex-1 min-h-[38px] rounded-lg border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F12] px-3 text-sm font-semibold text-[#0D0F12] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#007C8C] dark:focus:ring-[#CCFF00]"
                  autoFocus
                />
                <button
                  type="button"
                  disabled={busyAction === 'nickname'}
                  onClick={() => void handleSaveNickname()}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#0D0F12] dark:bg-[#CCFF00] px-3 text-xs font-semibold text-white dark:text-[#0D0F12] disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingNickname(false);
                    setNicknameDraft(build.nickname);
                    setNicknameError(null);
                  }}
                  aria-label="Cancel nickname edit"
                  className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-300 dark:border-white/15 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {nicknameError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {nicknameError}
                </p>
              )}
            </div>
          ) : (
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-display text-lg font-bold text-[#0D0F12] dark:text-white truncate">
                  {build.nickname}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {build.bikeName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingNickname(true)}
                aria-label={`Edit nickname for ${build.nickname}`}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 dark:border-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/25 hover:text-[#0D0F12] dark:hover:text-white transition-colors"
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rename</span>
              </button>
            </div>
          )}

          {/* Ownership Toggle */}
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Status
            </span>
            <div
              role="group"
              aria-label={`Ownership status for ${build.nickname}`}
              className="inline-flex rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#0D0F12] p-0.5"
            >
              {(['Owned', 'Dream Build'] as OwnershipStatus[]).map((statusOption) => {
                const active = build.ownershipStatus === statusOption;
                return (
                  <button
                    key={statusOption}
                    type="button"
                    disabled={busyAction === 'ownership'}
                    onClick={() => void handleSetOwnership(statusOption)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? statusOption === 'Owned'
                          ? 'bg-[#0D0F12] text-white dark:bg-[#CCFF00] dark:text-[#0D0F12]'
                          : 'bg-white text-[#0D0F12] shadow-xs dark:bg-[#1E242D] dark:text-[#00E5FF]'
                        : 'text-slate-600 dark:text-slate-400 hover:text-[#0D0F12] dark:hover:text-white'
                    }`}
                  >
                    {statusOption}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Key Specs Grid */}
        <dl className="grid grid-cols-3 gap-2.5 rounded-lg border border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-[#0D0F12]/70 p-3 text-xs">
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Top Speed</dt>
            <dd className="mt-0.5 font-mono font-semibold tabular-nums text-[#0D0F12] dark:text-white">
              {build.topSpeedLabel}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Power</dt>
            <dd className="mt-0.5 font-mono font-semibold tabular-nums text-[#0D0F12] dark:text-white">
              {build.peakKw} kW
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Battery</dt>
            <dd className="mt-0.5 font-mono font-semibold tabular-nums text-[#0D0F12] dark:text-white truncate">
              {build.batterySpec}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Range</dt>
            <dd className="mt-0.5 font-mono font-semibold tabular-nums text-[#0D0F12] dark:text-white">
              {build.rangeMiles} mi
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Weight</dt>
            <dd className="mt-0.5 font-mono font-semibold tabular-nums text-[#0D0F12] dark:text-white">
              {build.weightLbs} lbs
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Price</dt>
            <dd className="mt-0.5 font-mono font-semibold tabular-nums text-[#0D0F12] dark:text-white">
              ${build.priceUsd.toLocaleString()}
            </dd>
          </div>
        </dl>

        {/* Mod Checklist & Live Progress Bar */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0D0F12] dark:text-white">
              <Wrench className="h-3.5 w-3.5 text-[#007C8C] dark:text-[#CCFF00]" aria-hidden="true" />
              <span>Mod Checklist</span>
            </div>
            <span className="font-mono text-xs font-bold tabular-nums text-[#007C8C] dark:text-[#CCFF00]">
              {completed}/{total} ({percent}%)
            </span>
          </div>

          <div
            className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Mod completion for ${build.nickname}`}
          >
            <div
              className="h-full rounded-full bg-[#007C8C] dark:bg-[#CCFF00] transition-transform duration-300 ease-out origin-left"
              style={{ transform: `scaleX(${percent / 100})` }}
            />
          </div>

          <ul className="space-y-1.5 pt-1">
            {MOD_CHECKLIST_ITEMS.map((item) => {
              const checked = build.mods[item.key];
              const isToggling = busyAction === `mod-${item.key}`;
              return (
                <li key={item.key}>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-xs hover:bg-slate-100 dark:hover:bg-white/5 transition-colors">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={isToggling}
                      onChange={() => void handleToggleMod(item.key, item.label)}
                      className="h-4 w-4 rounded border-slate-300 dark:border-white/25 accent-[#007C8C] dark:accent-[#CCFF00]"
                    />
                    <span
                      className={
                        checked
                          ? 'font-medium text-slate-500 dark:text-slate-400 line-through'
                          : 'font-medium text-[#0D0F12] dark:text-slate-200'
                      }
                    >
                      {item.label}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Personal Notes */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`notes-${build.id}`}
              className="text-xs font-semibold text-[#0D0F12] dark:text-white"
            >
              Personal Notes
            </label>
            <span className="font-mono text-[11px] tabular-nums text-slate-400">
              {notesDraft.length}/1000
            </span>
          </div>
          <textarea
            id={`notes-${build.id}`}
            rows={2}
            maxLength={1000}
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            placeholder="Add gearing ratios, upgrade plans, or tuning notes..."
            className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0D0F12] px-3 py-2 text-xs text-[#0D0F12] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#007C8C] dark:focus:ring-[#CCFF00]"
          />
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={!notesDirty || busyAction === 'notes'}
              onClick={() => void handleSaveNotes()}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0D0F12] px-3 text-xs font-semibold text-[#0D0F12] dark:text-white hover:border-slate-400 dark:hover:border-[#CCFF00]/60 disabled:opacity-40 transition-colors"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busyAction === 'notes' ? 'Saving...' : 'Save Notes'}</span>
            </button>

            {/* Delete with inline confirmation */}
            {confirmingDelete ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busyAction === 'delete'}
                  onClick={() => void handleConfirmDelete()}
                  className="inline-flex min-h-[34px] items-center rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 transition-colors"
                >
                  {busyAction === 'delete' ? 'Removing...' : 'Confirm Delete'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="inline-flex min-h-[34px] items-center rounded-lg border border-slate-300 dark:border-white/15 px-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export function GarageView({
  bikes,
  garageIds,
  garageBuilds,
  favoriteIds,
  isSignedIn,
  authReady,
  buildsLoaded,
  onRequireAuth,
  onCreateBuild,
  onUpdateBuild,
  onDeleteBuild,
  onInspectBike,
  onToggleSave,
  onToggleFavorite,
  onNavigate,
}: GarageViewProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [entryMode, setEntryMode] = useState<'catalog' | 'custom'>('catalog');
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>(bikes[0]?.id ?? '');

  // Shared build form fields
  const [nickname, setNickname] = useState<string>(bikes[0]?.name ? `${bikes[0].name} Build` : '');
  const [ownershipStatus, setOwnershipStatus] = useState<OwnershipStatus>('Dream Build');
  const [notes, setNotes] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submittingCreate, setSubmittingCreate] = useState(false);

  // Custom bike fields
  const [customBikeName, setCustomBikeName] = useState('');
  const [customCategory, setCustomCategory] = useState<BuildCategory>('Custom');
  const [customTopSpeed, setCustomTopSpeed] = useState('50 mph');
  const [customBattery, setCustomBattery] = useState('72V 40Ah');
  const [customPeakKw, setCustomPeakKw] = useState('12');
  const [customRange, setCustomRange] = useState('55');
  const [customWeight, setCustomWeight] = useState('135');
  const [customPrice, setCustomPrice] = useState('4500');

  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = (message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ id: Date.now(), message, tone });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleCatalogSelectionChange = (bikeId: string) => {
    setSelectedCatalogId(bikeId);
    const bike = bikes.find((b) => b.id === bikeId);
    if (bike) {
      setNickname(`${bike.name} Build`);
      setFormError(null);
    }
  };

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedNickname = nickname.trim();
    if (!trimmedNickname) {
      setFormError('Please enter a custom build nickname.');
      return;
    }

    if (entryMode === 'custom' && !customBikeName.trim()) {
      setFormError('Please enter a bike model name for your custom entry.');
      return;
    }

    setFormError(null);
    setSubmittingCreate(true);

    try {
      if (entryMode === 'catalog') {
        const bike = bikes.find((b) => b.id === selectedCatalogId) ?? bikes[0];
        if (!bike) return;
        await onCreateBuild({
          catalogBikeId: bike.id,
          bikeName: bike.name,
          category: bike.category,
          nickname: trimmedNickname,
          ownershipStatus,
          topSpeedLabel: bike.topSpeedLabel,
          batterySpec: bike.batterySpec,
          peakKw: bike.peakKw,
          rangeMiles: bike.rangeMiles,
          weightLbs: bike.weightLbs,
          priceUsd: bike.priceUsd,
          notes: notes.trim(),
        });
      } else {
        await onCreateBuild({
          catalogBikeId: '',
          bikeName: customBikeName.trim(),
          category: customCategory,
          nickname: trimmedNickname,
          ownershipStatus,
          topSpeedLabel: customTopSpeed.trim() || '45 mph',
          batterySpec: customBattery.trim() || '60V 32Ah',
          peakKw: Number(customPeakKw) || 0,
          rangeMiles: Number(customRange) || 0,
          weightLbs: Number(customWeight) || 0,
          priceUsd: Number(customPrice) || 0,
          notes: notes.trim(),
        });
      }

      showToast(`Added "${trimmedNickname}" to your garage.`);
      setShowCreateForm(false);
      setNotes('');
      setCustomBikeName('');
      const defaultCatalog = bikes.find((b) => b.id === selectedCatalogId) ?? bikes[0];
      setNickname(defaultCatalog ? `${defaultCatalog.name} Build` : '');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save build.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmittingCreate(false);
    }
  };

  const handleUpdateBuild = async (
    buildId: string,
    patch: UpdateGarageBuildInput,
    feedbackLabel: string
  ) => {
    try {
      await onUpdateBuild(buildId, patch);
      showToast(feedbackLabel, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update build.';
      showToast(msg, 'error');
    }
  };

  const handleDeleteBuild = async (
    buildId: string,
    catalogBikeId?: string,
    buildNickname?: string
  ) => {
    try {
      await onDeleteBuild(buildId, catalogBikeId);
      showToast(
        buildNickname
          ? `Removed "${buildNickname}" from your garage.`
          : 'Removed build from your garage.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to remove build.';
      showToast(msg, 'error');
    }
  };

  // Loading auth check
  if (!authReady) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-48 rounded-lg bg-slate-200 dark:bg-white/10 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="h-24 rounded-xl bg-slate-200 dark:bg-white/10 animate-pulse" />
          <div className="h-24 rounded-xl bg-slate-200 dark:bg-white/10 animate-pulse" />
          <div className="h-24 rounded-xl bg-slate-200 dark:bg-white/10 animate-pulse" />
        </div>
      </div>
    );
  }

  // Protected route gate for signed-out visitors
  if (!isSignedIn) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0D0F12] dark:text-white">
            My Garage
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Personal e-moto builds, mod checklists, and upgrade notes synced to your account.
          </p>
        </div>

        <section className="mx-auto max-w-xl rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-8 sm:p-10 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-[#0D0F12] border border-slate-200 dark:border-white/10 text-[#007C8C] dark:text-[#CCFF00]">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold text-[#0D0F12] dark:text-white">
            Sign in to unlock My Garage
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Log in or sign up with Google to create custom builds, track your 5-stage mod checklist, and save personal tuning notes permanently.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() =>
                onRequireAuth(
                  'login',
                  'Log in with Google or email to access and manage your personal builds.'
                )
              }
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0D0F12] dark:bg-[#CCFF00] px-5 py-2.5 text-sm font-semibold text-white dark:text-[#0D0F12] hover:opacity-90 transition-opacity"
            >
              Log In with Google
            </button>
            <button
              type="button"
              onClick={() =>
                onRequireAuth(
                  'signup',
                  'Create an account to save builds, mod checklists, and notes.'
                )
              }
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0D0F12] px-5 py-2.5 text-sm font-semibold text-[#0D0F12] dark:text-white hover:border-slate-400 dark:hover:border-[#CCFF00]/60 transition-colors"
            >
              Sign Up
            </button>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('showroom')}
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#007C8C] dark:text-[#00E5FF] hover:underline"
          >
            <span>Browse Showroom in the meantime</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </section>
      </div>
    );
  }

  const favoritedBikes = bikes.filter((b) => favoriteIds.includes(b.id));
  const ownedCount = garageBuilds.filter((b) => b.ownershipStatus === 'Owned').length;
  const avgCompletion =
    garageBuilds.length > 0
      ? Math.round(
          garageBuilds.reduce((sum, b) => sum + getModCompletion(b.mods).percent, 0) /
            garageBuilds.length
        )
      : 0;
  const totalValue = garageBuilds.reduce((sum, b) => sum + b.priceUsd, 0);

  return (
    <div className="space-y-10">
      {/* Header & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0D0F12] dark:text-white">
            My Garage
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Create custom builds, track your mod checklist, and save personal upgrade notes to Firestore.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              setShowCreateForm((prev) => !prev);
              setFormError(null);
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0D0F12] dark:bg-[#CCFF00] px-4 py-2 text-sm font-semibold text-white dark:text-[#0D0F12] hover:opacity-90 transition-opacity"
          >
            {showCreateForm ? (
              <>
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Close Builder</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add Build</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('showroom')}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#161A20] px-4 py-2 text-sm font-semibold text-[#0D0F12] dark:text-white hover:border-slate-400 dark:hover:border-[#CCFF00]/60 transition-colors"
          >
            <span>Browse Showroom</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Garage Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Saved Builds · Owned
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#0D0F12] dark:text-white">
            {garageBuilds.length} · {ownedCount} Owned
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Average Mod Completion
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#007C8C] dark:text-[#00E5FF]">
            {avgCompletion}%
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Estimated Build Value
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#0D0F12] dark:text-[#CCFF00]">
            ${totalValue.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Create Build Form */}
      {showCreateForm && (
        <section className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#161A20] p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/10">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0D0F12] dark:text-white">
                Add New Garage Build
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose one of the 8 catalog bikes or enter specs for a custom build.
              </p>
            </div>

            <div
              role="group"
              aria-label="Build source type"
              className="inline-flex rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#0D0F12] p-0.5 self-start sm:self-auto"
            >
              <button
                type="button"
                onClick={() => {
                  setEntryMode('catalog');
                  const bike = bikes.find((b) => b.id === selectedCatalogId) ?? bikes[0];
                  if (bike && !nickname.trim()) setNickname(`${bike.name} Build`);
                  setFormError(null);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  entryMode === 'catalog'
                    ? 'bg-white text-[#0D0F12] shadow-xs dark:bg-[#CCFF00] dark:text-[#0D0F12]'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Catalog Bike
              </button>
              <button
                type="button"
                onClick={() => {
                  setEntryMode('custom');
                  setFormError(null);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  entryMode === 'custom'
                    ? 'bg-white text-[#0D0F12] shadow-xs dark:bg-[#CCFF00] dark:text-[#0D0F12]'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Custom Bike
              </button>
            </div>
          </div>

          <form onSubmit={handleCreateSubmit} noValidate className="mt-5 space-y-5">
            {entryMode === 'catalog' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="catalog-bike-select"
                    className="block text-xs font-semibold text-[#0D0F12] dark:text-slate-200 mb-1.5"
                  >
                    Catalog Model
                  </label>
                  <select
                    id="catalog-bike-select"
                    value={selectedCatalogId}
                    onChange={(e) => handleCatalogSelectionChange(e.target.value)}
                    className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F12] px-3 text-sm text-[#0D0F12] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#007C8C] dark:focus:ring-[#CCFF00]"
                  >
                    {bikes.map((bike) => (
                      <option key={bike.id} value={bike.id}>
                        {bike.name} ({bike.category} · {bike.topSpeedLabel} · ${bike.priceUsd.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="build-nickname-input"
                    className="block text-xs font-semibold text-[#0D0F12] dark:text-slate-200 mb-1.5"
                  >
                    Custom Build Nickname <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="build-nickname-input"
                    type="text"
                    maxLength={60}
                    value={nickname}
                    onChange={(e) => {
                      setNickname(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="e.g., Street Sleeper 72V"
                    className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F12] px-3 text-sm text-[#0D0F12] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#007C8C] dark:focus:ring-[#CCFF00]"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="custom-bike-name"
                      className="block text-xs font-semibold text-[#0D0F12] dark:text-slate-200 mb-1.5"
                    >
                      Bike Model Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="custom-bike-name"
                      type="text"
                      maxLength={80}
                      value={customBikeName}
                      onChange={(e) => {
                        setCustomBikeName(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder="e.g., Stark Varg EX"
                      className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F12] px-3 text-sm text-[#0D0F12] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#007C8C] dark:focus:ring-[#CCFF00]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="build-nickname-input-custom"
                      className="block text-xs font-semibold text-[#0D0F12] dark:text-slate-200 mb-1.5"
                    >
                      Custom Build Nickname <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="build-nickname-input-custom"
                      type="text"
                      maxLength={60}
                      value={nickname}
                      onChange={(e) => {
                        setNickname(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder="e.g., Track Weapon"
                      className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F12] px-3 text-sm text-[#0D0F12] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#007C8C] dark:focus:ring-[#CCFF00]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="custom-category"
                      className="block text-xs font-semibold text-[#0D0F12] dark:text-slate-200 mb-1.5"
                    >
                      Category
                    </label>
                    <select
                      id="custom-category"
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value as BuildCategory)}
                      className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F12] px-3 text-sm text-[#0D0F12] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#007C8C] dark:focus:ring-[#CCFF00]"
                    >
                      <option value="Custom">Custom</option>
                      <option value="E-Moto">E-Moto</option>
                      <option value="Moped-Style">Moped-Style</option>
                      <option value="Fat Tire">Fat Tire</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div>
                    <label
                      htmlFor="custom-speed"
                      className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
                    >
                      Top Speed
                    </label>
                    <input
                      id="custom-speed"
                      type="text"
                      maxLength={24}
                      value={customTopSpeed}
                      onChange={(e) => setCustomTopSpeed(e.target.value)}
                      className="w-full min-h-[38px] rounded-lg border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F12] px-2.5 text-xs font-mono text-[#0D0F12] dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="custom-battery"
                      className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
                    >
                      Battery
                    </label>
                    <input
                      id="custom-battery"
                      type="text"
                      maxLength={32}
                      value={customBattery}
                      onChange={(e) => setCustomBattery(e.target.value)}
                      className="w-full min-h-[38px] rounded-lg border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F12] px-2.5 text-xs font-mono text-[#0D0F12] dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="custom-kw"
                      className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
                    >
                      Peak kW
                    </label>
                    <input
                      id="custom-kw"
                      type="number"
                      min={0}
                      max={100}
                      step="0.1"
                      value={customPeakKw}
                      onChange={(e) => setCustomPeakKw(e.target.value)}
                      className="w-full min-h-[38px] rounded-lg border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F12] px-2.5 text-xs font-mono text-[#0D0F12] dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="custom-range"
                      className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
                    >
                      Range (mi)
                    </label>
                    <input
                      id="custom-range"
                      type="number"
                      min={0}
                      max={500}
                      value={customRange}
                      onChange={(e) => setCustomRange(e.target.value)}
                      className="w-full min-h-[38px] rounded-lg border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F12] px-2.5 text-xs font-mono text-[#0D0F12] dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="custom-weight"
                      className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
                    >
                      Weight (lbs)
                    </label>
                    <input
                      id="custom-weight"
                      type="number"
                      min={0}
                      max={1000}
                      value={customWeight}
                      onChange={(e) => setCustomWeight(e.target.value)}
                      className="w-full min-h-[38px] rounded-lg border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F12] px-2.5 text-xs font-mono text-[#0D0F12] dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="custom-price"
                      className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
                    >
                      Price (USD)
                    </label>
                    <input
                      id="custom-price"
                      type="number"
                      min={0}
                      max={100000}
                      value={customPrice}
                      onChange={(e) => setCustomPrice(e.target.value)}
                      className="w-full min-h-[38px] rounded-lg border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F12] px-2.5 text-xs font-mono text-[#0D0F12] dark:text-white"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-semibold text-[#0D0F12] dark:text-slate-200 mb-1.5">
                  Ownership Status
                </span>
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#0D0F12] p-1">
                  {(['Owned', 'Dream Build'] as OwnershipStatus[]).map((statusOption) => (
                    <button
                      key={statusOption}
                      type="button"
                      onClick={() => setOwnershipStatus(statusOption)}
                      className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        ownershipStatus === statusOption
                          ? 'bg-[#0D0F12] text-white dark:bg-[#CCFF00] dark:text-[#0D0F12]'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {statusOption}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="create-build-notes"
                  className="block text-xs font-semibold text-[#0D0F12] dark:text-slate-200 mb-1.5"
                >
                  Initial Personal Notes (optional)
                </label>
                <input
                  id="create-build-notes"
                  type="text"
                  maxLength={1000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Planning Torp TC500 + 72V bypass pack"
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F12] px-3 text-sm text-[#0D0F12] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#007C8C] dark:focus:ring-[#CCFF00]"
                />
              </div>
            </div>

            {formError && (
              <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                {formError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="min-h-[40px] rounded-lg border border-slate-300 dark:border-white/15 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingCreate}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0D0F12] dark:bg-[#CCFF00] px-5 text-sm font-semibold text-white dark:text-[#0D0F12] disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{submittingCreate ? 'Saving Build...' : 'Save to Garage'}</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Garage Builds Grid */}
      <section>
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-display text-xl font-bold text-[#0D0F12] dark:text-white">
            Your Builds ({garageBuilds.length})
          </h2>
        </div>

        {!buildsLoaded ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-96 rounded-xl bg-slate-200 dark:bg-white/10 animate-pulse" />
            <div className="h-96 rounded-xl bg-slate-200 dark:bg-white/10 animate-pulse" />
          </div>
        ) : garageBuilds.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {garageBuilds.map((build) => {
              const catalogBike = build.catalogBikeId
                ? bikes.find((b) => b.id === build.catalogBikeId)
                : undefined;
              return (
                <GarageBuildCard
                  key={build.id}
                  build={build}
                  catalogBike={catalogBike}
                  onUpdate={handleUpdateBuild}
                  onDelete={handleDeleteBuild}
                  onInspectBike={onInspectBike}
                />
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161A20] p-12 text-center">
            <h3 className="font-display text-xl font-semibold text-[#0D0F12] dark:text-white">
              Your garage is empty
            </h3>
            <p className="mt-2 max-w-md mx-auto text-sm text-slate-600 dark:text-slate-400">
              Add any catalog machine or custom build to track your mod checklist, ownership status, and upgrade notes.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('showroom')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0D0F12] dark:bg-[#CCFF00] px-5 py-2 text-sm font-semibold text-white dark:text-[#0D0F12]"
              >
                <span>Browse Showroom</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              {!showCreateForm && (
                <button
                  type="button"
                  onClick={() => setShowCreateForm(true)}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0D0F12] px-5 py-2 text-sm font-semibold text-[#0D0F12] dark:text-white hover:border-slate-400 dark:hover:border-[#CCFF00]/60"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add Custom Build</span>
                </button>
              )}
            </div>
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
            {favoritedBikes.map((bike) => {
              const isSaved =
                garageIds.includes(bike.id) ||
                garageBuilds.some((b) => b.catalogBikeId === bike.id);
              return (
                <BikeCard
                  key={bike.id}
                  bike={bike}
                  isSaved={isSaved}
                  isFavorited={true}
                  onInspect={onInspectBike}
                  onToggleSave={onToggleSave}
                  onToggleFavorite={onToggleFavorite}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
            toast.tone === 'error'
              ? 'border-rose-500/40 bg-rose-950 text-rose-100'
              : 'border-slate-700 bg-[#0D0F12] text-white dark:border-[#CCFF00]/40'
          }`}
        >
          <CheckCircle2
            className={`h-4 w-4 shrink-0 ${
              toast.tone === 'error' ? 'text-rose-400' : 'text-[#CCFF00]'
            }`}
            aria-hidden="true"
          />
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-1 rounded p-0.5 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
