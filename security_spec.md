# Security Specification — Ebike Website Firestore Rules

## 1. Data Invariants
1. **Owner-Isolated Profiles (`/users/{userId}`)**: Only the authenticated owner (`request.auth.uid == userId`) can read (`get`), create, or update their profile. Listing `/users` is strictly denied to prevent PII (`email`) scraping.
2. **Master Gate on Subcollections (`/users/{userId}/ratings/{bikeId}`)**: A bike rating can only be created or updated by `request.auth.uid == userId` when the parent `/users/{userId}` profile exists, `stars` is an integer between `1` and `5`, and `userId`/`bikeId` match path parameters.
3. **Immutable Audit Fields**: `uid`, `userId`, `bikeId`, `pollId`, and `createdAt` cannot be modified after creation. All `createdAt` and `updatedAt` timestamps must equal `request.time`.
4. **Atomic Poll Voting (`/polls/{pollId}` & `/polls/{pollId}/votes/{userId}`)**: Each authenticated user may hold at most one vote document keyed by their `uid`. Every vote write must atomically update the parent `/polls/{pollId}` aggregate tally via `existsAfter` / `getAfter` and exact delta arithmetic (`+1` on create, `0` net change on option switch).
5. **Bounded Arrays & Strings**: `garageIds` and `favoriteIds` are bounded to `<= 20` string items (`<= 64` chars each). All document IDs match `^[a-zA-Z0-9_\-]+$` and `<= 128` chars.
6. **Garage Builds (`/users/{userId}/garageBuilds/{buildId}`)**: Protected behind `isOwner(userId)` + parent `/users/{userId}` Master Gate. Requires non-empty `nickname` (`1..60` chars), valid `ownershipStatus` (`Owned` or `Dream Build`), bounded `notes` (`<= 1000` chars), and exact 5-key boolean `mods` map.

## 2. Adversarial "Dirty Dozen" Test Payloads
1. **Cross-User Profile Read**: User A attempts `get(/users/userB)` -> `PERMISSION_DENIED`.
2. **User Collection Scrape**: Any user attempts `list(/users)` -> `PERMISSION_DENIED`.
3. **Profile UID Spoofing**: User A creates `/users/userA` with `uid: "userB"` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: User A writes `/users/userA` with `{ ..., isAdmin: true }` -> `PERMISSION_DENIED` (`hasOnly` rejection).
5. **Unbounded Array Exhaustion**: User A writes `garageIds` with 21 items -> `PERMISSION_DENIED`.
6. **Array Element Type Poisoning**: User A writes `garageIds: [12345]` -> `PERMISSION_DENIED`.
7. **Timestamp Forgery**: User A writes `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
8. **Out-of-Range Star Rating**: User A writes `/users/userA/ratings/sur-ron-light-bee-x` with `stars: 6` or `stars: 4.5` -> `PERMISSION_DENIED`.
9. **Orphaned Rating Write**: User A writes rating before `/users/userA` profile exists -> `PERMISSION_DENIED`.
10. **Non-Atomic Poll Inflation**: User A updates `/polls/best-emoto-under-4500` directly with `optSurRon: +999` without updating their vote doc -> `PERMISSION_DENIED`.
11. **Double Vote Spoofing**: User A attempts to create `/polls/best-emoto-under-4500/votes/userB` -> `PERMISSION_DENIED`.
12. **Path ID Poisoning**: Client writes `/users/userA/ratings/bad..id` -> `PERMISSION_DENIED`.
