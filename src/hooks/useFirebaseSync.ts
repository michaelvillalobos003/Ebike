import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  collection,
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
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';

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

  const [pollCounts, setPollCounts] = useState<PollCounts>(EMPTY_POLL_COUNTS);
  const [pollLoaded, setPollLoaded] = useState(false);
  const [userPollVote, setUserPollVote] = useState<PollOptionId | null>(null);

  // Sync local storage only for guest browsing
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

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setGarageIds(readLocalList(GARAGE_STORAGE_KEY, DEFAULT_GARAGE));
        setFavoriteIds(readLocalList(FAVORITES_STORAGE_KEY, []));
        setUserRatings(readLocalRatings());
        setUserPollVote(null);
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

  // Subscribe to authenticated user's profile, ratings, and poll state
  useEffect(() => {
    if (!authReady || !user) return;

    const uid = user.uid;
    const userRef = doc(db, 'users', uid);
    const ratingsQuery = query(
      collection(db, 'users', uid, 'ratings'),
      where('userId', '==', uid)
    );
    const pollRef = doc(db, 'polls', POLL_ID);
    const voteRef = doc(db, 'polls', POLL_ID, 'votes', uid);

    let unsubProfile: (() => void) | undefined;
    let unsubRatings: (() => void) | undefined;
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
      unsubPoll?.();
      unsubVote?.();
    };
  }, [authReady, user]);

  const toggleGarage = useCallback(
    async (bikeId: string) => {
      const next = garageIds.includes(bikeId)
        ? garageIds.filter((id) => id !== bikeId)
        : sanitizeIdList([...garageIds, bikeId]);

      setGarageIds(next);

      if (user) {
        const userRef = doc(db, 'users', user.uid);
        try {
          await updateDoc(userRef, {
            garageIds: next,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
        }
      }
    },
    [garageIds, user]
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
    pollCounts,
    pollLoaded,
    userPollVote,
    toggleGarage,
    toggleFavorite,
    rateBike,
    votePoll,
    logOut,
  };
}
