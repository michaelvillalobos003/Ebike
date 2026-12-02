import { useEffect, useMemo, useState } from 'react';
import { AuthModal, type AuthModalMode } from './components/AuthModal';
import { Navbar } from './components/Navbar';
import { SEED_BIKES } from './data/bikes';
import { useFirebaseSync } from './hooks/useFirebaseSync';
import type { NavView } from './types/bike';
import { BikeDetailView } from './views/BikeDetailView';
import { DashboardView } from './views/DashboardView';
import { DragStripView } from './views/DragStripView';
import { GarageView } from './views/GarageView';
import { ShowroomView } from './views/ShowroomView';

const THEME_STORAGE_KEY = 'ebike_theme_mode';

export default function App() {
  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [selectedBikeId, setSelectedBikeId] = useState<string>(SEED_BIKES[0].id);
  const [laneAId, setLaneAId] = useState<string>('e-ride-pro-ss-2');
  const [laneBId, setLaneBId] = useState<string>('sur-ron-light-bee-x');

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('login');
  const [authPromptReason, setAuthPromptReason] = useState<string | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      return stored ? stored === 'dark' : true;
    } catch {
      return true;
    }
  });

  const {
    user,
    authReady,
    garageIds,
    favoriteIds,
    userRatings,
    garageBuilds,
    buildsLoaded,
    pollCounts,
    pollLoaded,
    userPollVote,
    createGarageBuild,
    updateGarageBuild,
    deleteGarageBuild,
    toggleGarage,
    toggleFavorite,
    rateBike,
    votePoll,
    logOut,
  } = useFirebaseSync();

  const effectiveGarageIds = useMemo(
    () =>
      user
        ? Array.from(
            new Set([
              ...garageIds,
              ...garageBuilds.map((b) => b.catalogBikeId).filter(Boolean),
            ])
          )
        : garageIds,
    [garageBuilds, garageIds, user]
  );

  const garageCount = user ? garageBuilds.length : garageIds.length;

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage failures
    }
  }, [isDark]);

  const bikes = useMemo(
    () =>
      SEED_BIKES.map((bike) => {
        const userScore = userRatings[bike.id];
        if (!userScore) return bike;
        const nextCount = bike.ratingCount + 1;
        const nextAvg =
          (bike.rating * bike.ratingCount + userScore) / nextCount;
        return {
          ...bike,
          rating: Number(nextAvg.toFixed(1)),
          ratingCount: nextCount,
        };
      }),
    [userRatings]
  );

  const openAuthModal = (mode: AuthModalMode, reason?: string) => {
    setAuthModalMode(mode);
    setAuthPromptReason(reason ?? null);
    setAuthModalOpen(true);
  };

  const handleInspectBike = (bikeId: string) => {
    setSelectedBikeId(bikeId);
    setActiveView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSendToDragStrip = (bikeId: string) => {
    setLaneAId(bikeId);
    if (laneBId === bikeId) {
      const alt = bikes.find((b) => b.id !== bikeId);
      if (alt) setLaneBId(alt.id);
    }
    setActiveView('drag-strip');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (view: NavView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectedBike =
    bikes.find((b) => b.id === selectedBikeId) ?? bikes[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F8] text-[#0D0F12] dark:bg-[#0D0F12] dark:text-[#F4F6F8] transition-colors duration-200">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        garageCount={garageCount}
        user={user}
        onOpenAuth={(mode) => openAuthModal(mode)}
        onLogOut={() => void logOut()}
      />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {activeView === 'dashboard' && (
          <DashboardView
            bikes={bikes}
            garageIds={effectiveGarageIds}
            favoriteIds={favoriteIds}
            pollCounts={pollCounts}
            pollLoaded={pollLoaded}
            userPollVote={userPollVote}
            isSignedIn={Boolean(user)}
            onVotePoll={votePoll}
            onRequireAuth={(reason) => openAuthModal('login', reason)}
            onNavigate={handleNavigate}
            onInspectBike={handleInspectBike}
            onToggleSave={(id) => void toggleGarage(id)}
            onToggleFavorite={(id) => void toggleFavorite(id)}
          />
        )}

        {activeView === 'showroom' && (
          <ShowroomView
            bikes={bikes}
            garageIds={effectiveGarageIds}
            favoriteIds={favoriteIds}
            onInspectBike={handleInspectBike}
            onToggleSave={(id) => void toggleGarage(id)}
            onToggleFavorite={(id) => void toggleFavorite(id)}
          />
        )}

        {activeView === 'detail' && (
          <BikeDetailView
            bikes={bikes}
            selectedBike={selectedBike}
            isSaved={effectiveGarageIds.includes(selectedBike.id)}
            isFavorited={favoriteIds.includes(selectedBike.id)}
            userRating={userRatings[selectedBike.id]}
            onSelectBike={setSelectedBikeId}
            onToggleSave={(id) => void toggleGarage(id)}
            onToggleFavorite={(id) => void toggleFavorite(id)}
            onRateBike={(id, stars) => void rateBike(id, stars)}
            onSendToDragStrip={handleSendToDragStrip}
            onNavigate={handleNavigate}
          />
        )}

        {activeView === 'drag-strip' && (
          <DragStripView
            bikes={bikes}
            laneAId={laneAId}
            laneBId={laneBId}
            onChangeLaneA={setLaneAId}
            onChangeLaneB={setLaneBId}
          />
        )}

        {activeView === 'garage' && (
          <GarageView
            bikes={bikes}
            garageIds={effectiveGarageIds}
            garageBuilds={garageBuilds}
            favoriteIds={favoriteIds}
            isSignedIn={Boolean(user)}
            authReady={authReady}
            buildsLoaded={buildsLoaded}
            onRequireAuth={(mode, reason) => openAuthModal(mode, reason)}
            onCreateBuild={createGarageBuild}
            onUpdateBuild={updateGarageBuild}
            onDeleteBuild={deleteGarageBuild}
            onInspectBike={handleInspectBike}
            onToggleSave={(id) => void toggleGarage(id)}
            onToggleFavorite={(id) => void toggleFavorite(id)}
            onNavigate={handleNavigate}
          />
        )}
      </main>

      <AuthModal
        isOpen={authModalOpen}
        mode={authModalMode}
        promptReason={authPromptReason}
        onChangeMode={setAuthModalMode}
        onClose={() => setAuthModalOpen(false)}
      />

      <footer className="border-t border-slate-200 dark:border-white/10 py-6 mt-8">
        <div className="mx-auto flex max-w-[1280px] flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-xs text-slate-500 dark:text-slate-400">
          <span>Ebike Website · Electric Mobility &amp; E-Moto Reference</span>
          <span>8 Verified Models · Firebase Auth &amp; Cloud Firestore Sync</span>
        </div>
      </footer>
    </div>
  );
}
