import { useEffect, useMemo, useState } from 'react';
import { Navbar } from './components/Navbar';
import { SEED_BIKES } from './data/bikes';
import type { NavView } from './types/bike';
import { BikeDetailView } from './views/BikeDetailView';
import { DashboardView } from './views/DashboardView';
import { DragStripView } from './views/DragStripView';
import { GarageView } from './views/GarageView';
import { ShowroomView } from './views/ShowroomView';

const THEME_STORAGE_KEY = 'ebike_theme_mode';
const GARAGE_STORAGE_KEY = 'ebike_garage_ids';
const RATINGS_STORAGE_KEY = 'ebike_user_ratings';
const DEFAULT_GARAGE = ['sur-ron-light-bee-x', 'super73-rx-mojave'];

export default function App() {
  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [selectedBikeId, setSelectedBikeId] = useState<string>(SEED_BIKES[0].id);
  const [laneAId, setLaneAId] = useState<string>('e-ride-pro-ss-2');
  const [laneBId, setLaneBId] = useState<string>('sur-ron-light-bee-x');

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      return stored ? stored === 'dark' : true;
    } catch {
      return true;
    }
  });

  const [garageIds, setGarageIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(GARAGE_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
      return DEFAULT_GARAGE;
    } catch {
      return DEFAULT_GARAGE;
    }
  });

  const [userRatings, setUserRatings] = useState<Record<string, number>>(() => {
    try {
      const stored = localStorage.getItem(RATINGS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && typeof parsed === 'object') return parsed;
      }
      return {};
    } catch {
      return {};
    }
  });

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

  useEffect(() => {
    try {
      localStorage.setItem(GARAGE_STORAGE_KEY, JSON.stringify(garageIds));
    } catch {
      // Ignore storage failures
    }
  }, [garageIds]);

  useEffect(() => {
    try {
      localStorage.setItem(RATINGS_STORAGE_KEY, JSON.stringify(userRatings));
    } catch {
      // Ignore storage failures
    }
  }, [userRatings]);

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

  const handleRateBike = (bikeId: string, stars: number) => {
    setUserRatings((prev) => ({
      ...prev,
      [bikeId]: stars,
    }));
  };

  const handleToggleSave = (bikeId: string) => {
    setGarageIds((prev) =>
      prev.includes(bikeId)
        ? prev.filter((id) => id !== bikeId)
        : [...prev, bikeId]
    );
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
        garageCount={garageIds.length}
      />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {activeView === 'dashboard' && (
          <DashboardView
            bikes={bikes}
            garageIds={garageIds}
            onNavigate={handleNavigate}
            onInspectBike={handleInspectBike}
            onToggleSave={handleToggleSave}
          />
        )}

        {activeView === 'showroom' && (
          <ShowroomView
            bikes={bikes}
            garageIds={garageIds}
            onInspectBike={handleInspectBike}
            onToggleSave={handleToggleSave}
          />
        )}

        {activeView === 'detail' && (
          <BikeDetailView
            bikes={bikes}
            selectedBike={selectedBike}
            isSaved={garageIds.includes(selectedBike.id)}
            userRating={userRatings[selectedBike.id]}
            onSelectBike={setSelectedBikeId}
            onToggleSave={handleToggleSave}
            onRateBike={handleRateBike}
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
            garageIds={garageIds}
            onInspectBike={handleInspectBike}
            onToggleSave={handleToggleSave}
            onNavigate={handleNavigate}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-white/10 py-6 mt-8">
        <div className="mx-auto flex max-w-[1280px] flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-xs text-slate-500 dark:text-slate-400">
          <span>Ebike Website · Electric Mobility &amp; E-Moto Reference</span>
          <span>8 Verified Models · E-Moto, Moped-Style &amp; Fat Tire</span>
        </div>
      </footer>
    </div>
  );
}
