# DOOMSDAY // VERDICT — Firestore Security Specification

## 1. Data Invariants

1. **Public read, verified write**: Community verdicts (`/verdicts/{verdictId}`) contain no PII (no email, phone, or address) and are publicly readable (`get`, `list`) by all visitors. All mutations (`create`, `update`, `delete`) require a signed-in user with `request.auth.token.email_verified == true`.
2. **Author identity integrity**: On `create`, `authorUid` must equal `request.auth.uid`. `authorUid` and `createdAt` are immutable after creation. Only the verdict's author can `delete` the verdict.
3. **Strict schema & size bounds**: Unknown/ghost fields are forbidden (`hasOnly`). Handles match `^@[a-zA-Z0-9._-]+$` (2–32 chars). Ratings are integers 1–5. Bodies are 1–1000 chars. Wishlists are 0–240 chars. Document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars).
4. **Temporal integrity**: `createdAt` on both verdicts and cosigns must equal `request.time` (server timestamp).
5. **Atomic co-sign sync**: A verdict's `cosigns` starts at `0` on `create`. Updating `cosigns` is only allowed in an atomic batch that synchronously creates or deletes `/verdicts/{verdictId}/cosigns/{request.auth.uid}` and changes `cosigns` by exactly `+1` or `-1` (never below `0`).
6. **Master Gate & PII Isolation**: A `/verdicts/{verdictId}/cosigns/{userId}` document cannot exist without an existing parent verdict. Reading individual cosign marker documents is restricted to the voter (`request.auth.uid == userId`), preventing user ID enumeration.

## 2. The "Dirty Dozen" Malicious Payloads (All Must Fail with `PERMISSION_DENIED`)

1. **Unauthenticated verdict create**: Signed-out request to create `/verdicts/v1` with valid fields.
2. **Unverified email create**: Signed-in user with `email_verified: false` creating `/verdicts/v1`.
3. **Identity spoofing**: User A creates `/verdicts/v2` with `authorUid: "user-b"`.
4. **Shadow/ghost field injection**: Valid create payload plus `"isAdmin": true` or `"isVerified": true`.
5. **Initial cosign inflation**: Create payload with `"cosigns": 999`.
6. **Forged client timestamp**: Create payload with `"createdAt": "2020-01-01T00:00:00Z"` instead of `serverTimestamp()`.
7. **Invalid rating type/range**: Create payload with `"rating": 10` or `"rating": "5"`.
8. **Payload size poisoning**: Create payload with 2,000-character `body` or 1.5KB document ID.
9. **Unauthorized content edit**: User B tries to update `body` or `rating` on User A's verdict.
10. **Non-atomic cosign increment**: User A updates `cosigns` by `+1` on `/verdicts/v1` without creating `/verdicts/v1/cosigns/user-a` in the same batch.
11. **Double cosign / arbitrary jump**: User A updates `cosigns` by `+50` or tries to write `/verdicts/v1/cosigns/user-b`.
12. **Unauthorized delete**: User B attempts to delete User A's verdict.
