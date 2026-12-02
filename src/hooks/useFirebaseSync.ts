import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { SEED_BIKES } from '../data/bikes';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  EMPTY_MODS,
  type CreateGarageBuildInput,
  type GarageBuild,
  type ModChecklist,
  type OwnershipStatus,
  type UpdateGarageBuildInput,
} from '../types/bike';

export const POLL_ID = 'best-emoto-under-4500';

export type PollOptionId =
  | 'sur-ron-light-bee-x'
  | 'talaria-sting-r-mx4'
  | 'super73-rx-mojave'
  | 'ridstar-q20';

export interface PollCounts {
  optSurRon: number;
  optTalaria: number;
  optSuper73: number;
  optRidstar: number;
  totalVotes: number;
}

const EMPTY_POLL_COUNTS: PollCounts = {
  optSurRon: 0,
  optTalaria: 0,
  optSuper73: 0,
  optRidstar: 0,
  totalVotes: 0,
};

const GARAGE_STORAGE_KEY = 'ebike_garage_ids';
const FAVORITES_STORAGE_KEY = 'ebike_favorite_ids';
const RATINGS_STORAGE_KEY = 'ebike_user_ratings';
const DEFAULT_GARAGE = ['sur-ron-light-bee-x', 'super73-rx-mojave'];

function sanitizeIdList(ids: string[]): string[] {
  return Array.from(
    new Set(
      ids.filter(
        (id) =>
          typeof id === 'string' &&
          id.length > 0 &&
          id.length <= 64 &&
          /^[a-zA-Z0-9_-]+$/.test(id)
      )
    )
  ).slice(0, 20);
}

function readLocalList(key: string, fallback: string[]): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? sanitizeIdList(parsed) : fallback;
  } catch {
    return fallback;
  }
}

function readLocalRatings(): Record<string, number> {
  try {
    const raw = localStorage.getItem(RATINGS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function normalizeMods(raw: unknown): ModChecklist {
  const m = (raw && typeof raw === 'object' ? raw : {}) as Partial<ModChecklist>;
  return {
    battery72v: Boolean(m.battery72v),
    controller: Boolean(m.controller),
    wheelset2118: Boolean(m.wheelset2118),
    hydraulicBrakes: Boolean(m.hydraulicBrakes),
    tunedSuspension: Boolean(m.tunedSuspension),
  };
}

function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

export function useFirebaseSync() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [garageIds, setGarageIds] = useState<string[]>(() =>
    readLocalList(GARAGE_STORAGE_KEY, DEFAULT_GARAGE)
  );
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    readLocalList(FAVORITES_STORAGE_KEY, [])
  );
  const [userRatings, setUserRatings] = useState<Record<string, number>>(() =>
    readLocalRatings()
  );
  const [garageBuilds, setGarageBuilds] = useState<GarageBuild[]>([]);
  const [buildsLoaded, setBuildsLoaded] = useState(false);

  const [pollCounts, setPollCounts] = useState<PollCounts>(EMPTY_POLL_COUNTS);
  const [pollLoaded, setPollLoaded] = useState(false);
  const [userPollVote, setUserPollVote] = useState<PollOptionId | null>(null);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(GARAGE_STORAGE_KEY, JSON.stringify(garageIds));
    } catch {
      // Ignore storage errors
    }
  }, [garageIds, user]);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage errors
    }
  }, [favoriteIds, user]);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(RATINGS_STORAGE_KEY, JSON.stringify(userRatings));
    } catch {
      // Ignore storage errors
    }
  }, [userRatings, user]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setGarageIds(readLocalList(GARAGE_STORAGE_KEY, DEFAULT_GARAGE));
        setFavoriteIds(readLocalList(FAVORITES_STORAGE_KEY, []));
        setUserRatings(readLocalRatings());
        setGarageBuilds([]);
        setBuildsLoaded(true);
        setUserPollVote(null);
      } else {
        setBuildsLoaded(false);
      }
    });
    return () => unsub();
  }, []);

  // Load public aggregate poll tally on mount (single-doc get, zero PII)
  useEffect(() => {
    let active = true;
    const pollRef = doc(db, 'polls', POLL_ID);
    getDoc(pollRef)
      .then((snap) => {
        if (!active) return;
        if (snap.exists()) {
          const data = snap.data();
          setPollCounts({
            optSurRon: Number(data.optSurRon ?? 0),
            optTalaria: Number(data.optTalaria ?? 0),
            optSuper73: Number(data.optSuper73 ?? 0),
            optRidstar: Number(data.optRidstar ?? 0),
            totalVotes: Number(data.totalVotes ?? 0),
          });
        }
        setPollLoaded(true);
      })
      .catch((error) => {
        if (!active) return;
        setPollLoaded(true);
        handleFirestoreError(error, OperationType.GET, `polls/${POLL_ID}`);
      });

    return () => {
      active = false;
    };
  }, []);

  // Subscribe to authenticated user's profile, ratings, garageBuilds, and poll vote
  useEffect(() => {
    if (!authReady || !user) return;

    const uid = user.uid;
    const userRef = doc(db, 'users', uid);
    const ratingsQuery = query(
      collection(db, 'users', uid, 'ratings'),
      where('userId', '==', uid)
    );
    const buildsQuery = query(
      collection(db, 'users', uid, 'garageBuilds'),
      where('userId', '==', uid)
    );
    const pollRef = doc(db, 'polls', POLL_ID);
    const voteRef = doc(db, 'polls', POLL_ID, 'votes', uid);

    let unsubProfile: (() => void) | undefined;
    let unsubRatings: (() => void) | undefined;
    let unsubBuilds: (() => void) | undefined;
    let unsubPoll: (() => void) | undefined;
    let unsubVote: (() => void) | undefined;
    let cancelled = false;

    const initAndSubscribe = async () => {
      try {
        const snap = await getDoc(userRef);
        if (cancelled) return;

        const safeName = (
          user.displayName ||
          user.email?.split('@')[0] ||
          'Rider'
        ).slice(0, 80);
        const safeEmail = (user.email || '').slice(0, 160);
        const safePhoto = (user.photoURL || '').slice(0, 500);

        if (!snap.exists()) {
          await setDoc(userRef, {
            uid,
            displayName: safeName,
            email: safeEmail,
            photoURL: safePhoto,
            garageIds: sanitizeIdList(readLocalList(GARAGE_STORAGE_KEY, [])),
            favoriteIds: sanitizeIdList(readLocalList(FAVORITES_STORAGE_KEY, [])),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const existingData = snap.data();
          if (
            existingData.displayName !== safeName ||
            existingData.email !== safeEmail ||
            existingData.photoURL !== safePhoto
          ) {
            await updateDoc(userRef, {
              displayName: safeName,
              email: safeEmail,
              photoURL: safePhoto,
              updatedAt: serverTimestamp(),
            });
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
      }

      if (cancelled) return;

      unsubProfile = onSnapshot(
        userRef,
        (docSnap) => {
          if (!docSnap.exists()) return;
          const data = docSnap.data();
          setGarageIds(
            Array.isArray(data.garageIds) ? sanitizeIdList(data.garageIds) : []
          );
          setFavoriteIds(
            Array.isArray(data.favoriteIds) ? sanitizeIdList(data.favoriteIds) : []
          );
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${uid}`);
        }
      );

      unsubRatings = onSnapshot(
        ratingsQuery,
        (querySnap) => {
          const next: Record<string, number> = {};
          querySnap.forEach((docSnap) => {
            const data = docSnap.data();
            if (typeof data.stars === 'number') {
              next[docSnap.id] = data.stars;
            }
          });
          setUserRatings(next);
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, `users/${uid}/ratings`);
        }
      );

      unsubBuilds = onSnapshot(
        buildsQuery,
        (querySnap) => {
          const list: GarageBuild[] = [];
          querySnap.forEach((docSnap) => {
            const d = docSnap.data();
            list.push({
              id: docSnap.id,
              userId: String(d.userId ?? uid),
              catalogBikeId: String(d.catalogBikeId ?? ''),
              bikeName: String(d.bikeName ?? ''),
              category: (d.category as GarageBuild['category']) ?? 'Custom',
              nickname: String(d.nickname ?? d.bikeName ?? 'My Build'),
              ownershipStatus:
                (d.ownershipStatus as OwnershipStatus) ?? 'Dream Build',
              topSpeedLabel: String(d.topSpeedLabel ?? '—'),
              batterySpec: String(d.batterySpec ?? '—'),
              peakKw: Number(d.peakKw ?? 0),
              rangeMiles: Number(d.rangeMiles ?? 0),
              weightLbs: Number(d.weightLbs ?? 0),
              priceUsd: Number(d.priceUsd ?? 0),
              notes: String(d.notes ?? ''),
              mods: normalizeMods(d.mods),
            });
          });
          list.sort((a, b) => a.nickname.localeCompare(b.nickname));
          setGarageBuilds(list);
          setBuildsLoaded(true);
        },
        (error) => {
          handleFirestoreError(
            error,
            OperationType.LIST,
            `users/${uid}/garageBuilds`
          );
        }
      );

      unsubPoll = onSnapshot(
        pollRef,
        (docSnap) => {
          if (!docSnap.exists()) return;
          const data = docSnap.data();
          setPollCounts({
            optSurRon: Number(data.optSurRon ?? 0),
            optTalaria: Number(data.optTalaria ?? 0),
            optSuper73: Number(data.optSuper73 ?? 0),
            optRidstar: Number(data.optRidstar ?? 0),
            totalVotes: Number(data.totalVotes ?? 0),
          });
          setPollLoaded(true);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, `polls/${POLL_ID}`);
        }
      );

      unsubVote = onSnapshot(
        voteRef,
        (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            setUserPollVote((data.optionId as PollOptionId) ?? null);
          } else {
            setUserPollVote(null);
          }
        },
        (error) => {
          handleFirestoreError(
            error,
            OperationType.GET,
            `polls/${POLL_ID}/votes/${uid}`
          );
        }
      );
    };

    void initAndSubscribe();

    return () => {
      cancelled = true;
      unsubProfile?.();
      unsubRatings?.();
      unsubBuilds?.();
      unsubPoll?.();
      unsubVote?.();
    };
  }, [authReady, user]);

  const createGarageBuild = useCallback(
    async (input: CreateGarageBuildInput): Promise<void> => {
      if (!user) return;
      const trimmedNickname = input.nickname.trim().slice(0, 60);
      if (!trimmedNickname) {
        throw new Error('Build nickname cannot be empty.');
      }
      const trimmedName = input.bikeName.trim().slice(0, 80);
      if (!trimmedName) {
        throw new Error('Bike name cannot be empty.');
      }

      const buildId = `build_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const buildRef = doc(db, 'users', user.uid, 'garageBuilds', buildId);
      const path = `users/${user.uid}/garageBuilds/${buildId}`;

      try {
        await setDoc(buildRef, {
          userId: user.uid,
          catalogBikeId: input.catalogBikeId.slice(0, 64),
          bikeName: trimmedName,
          category: input.category,
          nickname: trimmedNickname,
          ownershipStatus: input.ownershipStatus,
          topSpeedLabel: (input.topSpeedLabel.trim() || '30 mph').slice(0, 24),
          batterySpec: (input.batterySpec.trim() || '48V 20Ah').slice(0, 32),
          peakKw: clampNum(input.peakKw, 0, 100),
          rangeMiles: clampNum(input.rangeMiles, 0, 500),
          weightLbs: clampNum(input.weightLbs, 0, 1000),
          priceUsd: clampNum(input.priceUsd, 0, 100000),
          notes: input.notes.trim().slice(0, 1000),
          mods: { ...EMPTY_MODS },
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (input.catalogBikeId && !garageIds.includes(input.catalogBikeId)) {
          const nextGarageIds = sanitizeIdList([...garageIds, input.catalogBikeId]);
          await updateDoc(doc(db, 'users', user.uid), {
            garageIds: nextGarageIds,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [garageIds, user]
  );

  const updateGarageBuild = useCallback(
    async (buildId: string, patch: UpdateGarageBuildInput): Promise<void> => {
      if (!user) return;
      const trimmedNickname = patch.nickname.trim().slice(0, 60);
      if (!trimmedNickname) {
        throw new Error('Build nickname cannot be empty.');
      }

      const buildRef = doc(db, 'users', user.uid, 'garageBuilds', buildId);
      const path = `users/${user.uid}/garageBuilds/${buildId}`;

      try {
        await updateDoc(buildRef, {
          nickname: trimmedNickname,
          ownershipStatus: patch.ownershipStatus,
          notes: patch.notes.slice(0, 1000),
          mods: normalizeMods(patch.mods),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const deleteGarageBuild = useCallback(
    async (buildId: string, catalogBikeId?: string): Promise<void> => {
      if (!user) return;
      const buildRef = doc(db, 'users', user.uid, 'garageBuilds', buildId);
      const path = `users/${user.uid}/garageBuilds/${buildId}`;

      try {
        await deleteDoc(buildRef);
        if (catalogBikeId) {
          const remaining = garageBuilds.some(
            (b) => b.id !== buildId && b.catalogBikeId === catalogBikeId
          );
          if (!remaining && garageIds.includes(catalogBikeId)) {
            const nextIds = garageIds.filter((id) => id !== catalogBikeId);
            await updateDoc(doc(db, 'users', user.uid), {
              garageIds: nextIds,
              updatedAt: serverTimestamp(),
            });
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [garageBuilds, garageIds, user]
  );

  const toggleGarage = useCallback(
    async (bikeId: string) => {
      const existingBuild = garageBuilds.find((b) => b.catalogBikeId === bikeId);
      const isSaved = garageIds.includes(bikeId) || Boolean(existingBuild);

      if (user) {
        if (isSaved) {
          const next = garageIds.filter((id) => id !== bikeId);
          setGarageIds(next);
          try {
            await updateDoc(doc(db, 'users', user.uid), {
              garageIds: next,
              updatedAt: serverTimestamp(),
            });
            if (existingBuild) {
              await deleteDoc(
                doc(db, 'users', user.uid, 'garageBuilds', existingBuild.id)
              );
            }
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
          }
        } else {
          const catalogBike = SEED_BIKES.find((b) => b.id === bikeId);
          if (catalogBike) {
            await createGarageBuild({
              catalogBikeId: catalogBike.id,
              bikeName: catalogBike.name,
              category: catalogBike.category,
              nickname: catalogBike.name,
              ownershipStatus: 'Dream Build',
              topSpeedLabel: catalogBike.topSpeedLabel,
              batterySpec: catalogBike.batterySpec,
              peakKw: catalogBike.peakKw,
              rangeMiles: catalogBike.rangeMiles,
              weightLbs: catalogBike.weightLbs,
              priceUsd: catalogBike.priceUsd,
              notes: '',
            });
          }
        }
        return;
      }

      const next = garageIds.includes(bikeId)
        ? garageIds.filter((id) => id !== bikeId)
        : sanitizeIdList([...garageIds, bikeId]);
      setGarageIds(next);
    },
    [createGarageBuild, garageBuilds, garageIds, user]
  );

  const toggleFavorite = useCallback(
    async (bikeId: string) => {
      const next = favoriteIds.includes(bikeId)
        ? favoriteIds.filter((id) => id !== bikeId)
        : sanitizeIdList([...favoriteIds, bikeId]);

      setFavoriteIds(next);

      if (user) {
        const userRef = doc(db, 'users', user.uid);
        try {
          await updateDoc(userRef, {
            favoriteIds: next,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
        }
      }
    },
    [favoriteIds, user]
  );

  const rateBike = useCallback(
    async (bikeId: string, stars: number) => {
      const clampedStars = Math.max(1, Math.min(5, Math.round(stars)));
      setUserRatings((prev) => ({
        ...prev,
        [bikeId]: clampedStars,
      }));

      if (user) {
        const ratingRef = doc(db, 'users', user.uid, 'ratings', bikeId);
        const path = `users/${user.uid}/ratings/${bikeId}`;
        try {
          const snap = await getDoc(ratingRef);
          if (snap.exists()) {
            await updateDoc(ratingRef, {
              stars: clampedStars,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(ratingRef, {
              userId: user.uid,
              bikeId,
              stars: clampedStars,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, path);
        }
      }
    },
    [user]
  );

  const votePoll = useCallback(
    async (optionId: PollOptionId): Promise<boolean> => {
      if (!user) return false;

      const pollRef = doc(db, 'polls', POLL_ID);
      const voteRef = doc(db, 'polls', POLL_ID, 'votes', user.uid);

      try {
        await runTransaction(db, async (tx) => {
          const [pollSnap, voteSnap] = await Promise.all([
            tx.get(pollRef),
            tx.get(voteRef),
          ]);

          const prevOption: PollOptionId | null = voteSnap.exists()
            ? (voteSnap.data().optionId as PollOptionId)
            : null;

          if (prevOption === optionId) {
            return;
          }

          const currentCounts: PollCounts = pollSnap.exists()
            ? {
                optSurRon: Number(pollSnap.data().optSurRon ?? 0),
                optTalaria: Number(pollSnap.data().optTalaria ?? 0),
                optSuper73: Number(pollSnap.data().optSuper73 ?? 0),
                optRidstar: Number(pollSnap.data().optRidstar ?? 0),
                totalVotes: Number(pollSnap.data().totalVotes ?? 0),
              }
            : { ...EMPTY_POLL_COUNTS };

          const fieldMap: Record<
            PollOptionId,
            keyof Omit<PollCounts, 'totalVotes'>
          > = {
            'sur-ron-light-bee-x': 'optSurRon',
            'talaria-sting-r-mx4': 'optTalaria',
            'super73-rx-mojave': 'optSuper73',
            'ridstar-q20': 'optRidstar',
          };

          const nextCounts = { ...currentCounts };
          if (prevOption) {
            const oldKey = fieldMap[prevOption];
            nextCounts[oldKey] = Math.max(0, nextCounts[oldKey] - 1);
          } else {
            nextCounts.totalVotes = currentCounts.totalVotes + 1;
          }
          const newKey = fieldMap[optionId];
          nextCounts[newKey] = nextCounts[newKey] + 1;

          if (pollSnap.exists()) {
            tx.update(pollRef, {
              optSurRon: nextCounts.optSurRon,
              optTalaria: nextCounts.optTalaria,
              optSuper73: nextCounts.optSuper73,
              optRidstar: nextCounts.optRidstar,
              totalVotes: nextCounts.totalVotes,
              updatedAt: serverTimestamp(),
            });
          } else {
            tx.set(pollRef, {
              pollId: POLL_ID,
              optSurRon: nextCounts.optSurRon,
              optTalaria: nextCounts.optTalaria,
              optSuper73: nextCounts.optSuper73,
              optRidstar: nextCounts.optRidstar,
              totalVotes: nextCounts.totalVotes,
              updatedAt: serverTimestamp(),
            });
          }

          if (voteSnap.exists()) {
            tx.update(voteRef, {
              optionId,
              updatedAt: serverTimestamp(),
            });
          } else {
            tx.set(voteRef, {
              userId: user.uid,
              pollId: POLL_ID,
              optionId,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        });
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `polls/${POLL_ID}`);
      }
    },
    [user]
  );

  const logOut = useCallback(async () => {
    await signOut(auth);
  }, []);

  return {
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
  };
}
