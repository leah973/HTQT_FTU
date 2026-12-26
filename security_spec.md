# Security Specification — FTU HTPTQT (Schema v2 / SQL TINE313 v5)

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}` and `/users/{userId}/tables/{tableId}` belongs strictly to `userId` (`ownerId == userId == request.auth.uid`), accessible only by the verified owner or verified admin.
2. **Schema Version v2 Allowlist**: Only the 42 normalized ERD v5 table names (`core_*`, `ug_*`, `ia_*`) plus `audit_log` (43 total) may be created or updated with `schemaVersion == 2`.
3. **One-Way Upgrade & Legacy Cleanup**: Owners with `schemaVersion == 1` may upgrade once to `schemaVersion == 2` and delete only their own 26 legacy v1 PascalCase table documents. Deleting any v2 table document is restricted to admins.
4. **Bounded Document Size**: Each table document enforces `rows.size() <= 500`, `rowCount == rows.size()`, and `rows[0] is map` (when non-empty), keeping documents well below the 1 MiB limit and preventing denial-of-wallet attacks.
5. **Computed Views Not Stored**: The 4 SQL views (`vw_ia_outbound_ranking`, `vw_ia_inbound_transcript`, `vw_ia_rule_audit`, `vw_ia_foreign_affairs_stats`) are computed client-side in memory to eliminate duplicate Firestore storage and extra read/write units.
6. **Temporal Integrity**: `createdAt` (immutable) and `updatedAt` must equal `request.time`.
7. **Atomic Parent Sync**: Creating a table doc requires `existsAfter` and `getAfter` confirming parent `/users/{userId}` exists with matching `ownerId` and `schemaVersion == 2`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/write to `/users/u1/tables/ia_partner`.
2. Unverified email (`email_verified: false`) attempting admin read/write.
3. Cross-tenant `get` or `list` querying another user's `/users/u2/tables` without `ownerId == request.auth.uid`.
4. Creating a table doc with `ownerId` spoofed to another UID.
5. Creating a shadow field (`isAdmin: true`) inside `/users/u1` or `/users/u1/tables/ia_partner`.
6. Creating a table with an invalid/legacy name (`DonVi` or `evil_table`) at `schemaVersion: 2`.
7. Mismatched `tableId` path vs `data.tableName` (`tables/ia_partner` containing `tableName: "ia_project"`).
8. Bypassing array limit (`rows.size() == 501`) or mismatching `rowCount != rows.size()`.
9. Client-supplied fake `updatedAt` timestamp (`updatedAt != request.time`).
10. Owner attempting to downgrade `schemaVersion` from `2` back to `1`.
11. Non-admin owner attempting to delete a v2 table doc (`ia_partner`).
12. `id` poisoning attack with a >128 character or non-alphanumeric `tableId`.
