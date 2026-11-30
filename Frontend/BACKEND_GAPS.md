# Backend Contract & API Gaps (`BACKEND_GAPS.md`)

Final consolidated backend handoff contract for **Makanak (مكانك)** Frontend (Phases 0–4).
All implemented endpoints align with `docs/openapi.json` (`src/shared/api/generated-types.ts`) and support swappable `http`/`mock` adapters via `src/shared/api/flags.ts`.

Format: `METHOD /path — request shape — response shape — blocked UI feature`

> **Status:** Group 1 (Core MVP) is **RESOLVED** in backend commit `8ffbaf5` (Phase B1) and Frontend Phase B2 (OpenAPI sync + live HTTP adapters). Admin endpoints are **RESOLVED** in backend commit `3d9635a` (Phase B3-A) and Frontend Phase B3-B (live Admin adapters). Every flag in `apiFlags` is now `false` (real HTTP). Only optional real-time enhancements remain deferred.

---

## Group 1 — Core MVP (RESOLVED)

### Auth
- ✅ `POST /api/Auth/logout` — `{}` — `204 No Content` — Best-effort logout request before clearing the local JWT session. Stateless JWT MVP (no server-side revocation).
- ✅ `POST /api/Auth/login` / `POST /api/Auth/register` — `AuthResponseDto` — Live HTTP adapters enabled (`useMockAuth: false`).

### Properties
- ✅ `GET /api/Properties` (coordinates) — `PropertySearchParams` — `PropertyListItemDtoPagedResult` including `latitude` / `longitude` — Map View pin on `PropertiesListPage`.
- ✅ `GET /api/Properties/{publicId}` (nullable coordinates) — `{ publicId: string }` — `PropertyDetailsDto` (`latitude?: number | null`, `longitude?: number | null`) — Conditional Leaflet map pin on `PropertyDetailsPage`.
- ✅ `POST /api/Properties/{publicId}/images` — `multipart/form-data` (`files: File[]`) — `PropertyImageItemDto[]` — Real multi-file photo upload in `PropertyFormStep3Photos` (wired during create/edit).
- ✅ `PUT /api/Properties/{publicId}/images/{imageId}/primary` — `{}` — `PropertyImageItemDto` — Set primary photo (HTTP adapter available).
- ✅ `DELETE /api/Properties/{publicId}/images/{imageId}` — `{}` — `204 No Content` — Delete photo (HTTP adapter available).
- ✅ `GET /api/Properties/mine` — `{ page?: number, pageSize?: number }` — `PagedResult<PropertyListItemDto>` — Owner properties list (paginated response aligned).
- ✅ Live HTTP adapters enabled (`useMockProperties: false`).

### Offers
- ✅ `PUT /api/Offers/{publicId}/withdraw` — `{ rowVersion?: string }` — `OfferDetailsDto` — Seeker withdraw pending Round 1 offer. `AllowedActions` values remain `accept | counter | reject` (negotiation engine matrix unchanged).
- ✅ Live HTTP adapters enabled (`useMockOffers: false`).

### Dashboard
- ✅ `GET /api/Dashboard/owner` (extended metrics) — `{}` — `OwnerDashboardDto` (`totalProperties`, `availableProperties`, `pendingOffers`, `totalOffers`, `acceptedDeals`, `soldProperties`, `rentedProperties`, `rejectedOffers`) — Accepted deals + sold/rented/rejected breakdown on `OwnerDashboardPage`.
- ✅ Live HTTP adapters enabled (`useMockDashboard: false`).

---

## Group 2 — Admin (RESOLVED) & Optional Real-time (Deferred)

### Admin (RESOLVED — backend `3d9635a`, Frontend Phase B3-B)

- ✅ `GET /api/Admin/dashboard` — `{}` — `AdminDashboardStatsDto` (`totalUsers`, `activeListings`, `totalOffers`, `completedDeals`) — Admin dashboard KPIs. Live HTTP adapter enabled (`useMockAdmin: false`).
- ✅ `GET /api/Admin/users` — `{ role?: UserType, search?: string, page?: number, pageSize?: number }` — `AdminUserItemDtoPagedResult` — User directory, server-side role/search filtering, and pagination.
- ✅ `PUT /api/Admin/users/{publicId}/toggle-status` — `{}` — `AdminUserItemDto` — Suspend / reactivate accounts. Self-deactivation returns `400` (`ProblemDetails.detail` surfaced as a toast). Unknown `publicId` returns `404`.
- ✅ `GET /api/Admin/properties` — `{ status?: PropertyStatus, search?: string, page?: number, pageSize?: number }` — `AdminPropertyItemDtoPagedResult` — Property moderation list, server-side status/search filtering, and pagination.
- ✅ `PUT /api/Admin/properties/{publicId}/toggle-visibility` — `{}` — `AdminPropertyItemDto` — Hide / re-approve listings without deleting negotiation history. Unknown `publicId` returns `404`.
- ✅ `GET /api/Admin/offers` — `{ status?: OfferStatus, search?: string, page?: number, pageSize?: number }` — `AdminOfferAuditItemDtoPagedResult` — Admin audit trail including the latest negotiation action.
- ✅ Admin login routing: `admin@makanak.com` redirects to `/admin` and the Admin navigation group is visible.
- ✅ All Admin endpoints enforce `[Authorize(Roles = "Admin")]` (`401` unauthenticated, `403` for Seeker/Owner).

### Optional real-time enhancements (Deferred)

- ⏳ `POST /api/Auth/refresh` — `{ refreshToken: string }` — `AuthResponseDto` — Silent JWT refresh before 60-minute session expiration. **Deferred** (no refresh-token persistence/migration in MVP; logout is API-symmetry only).
- ⏳ `WS /hubs/offers` (SignalR / WebSocket) — `{ offerPublicId: string }` — `OfferDetailsDto` event payload — Real-time negotiation status & counter-offer push updates. **Deferred** (currently handled via TanStack Query invalidation and HTTP `409 Conflict` refresh prompt).
