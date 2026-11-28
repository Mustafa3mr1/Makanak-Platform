# Backend Contract & API Gaps (`BACKEND_GAPS.md`)

Final consolidated backend handoff contract for **Makanak (مكانك)** Frontend (Phases 0–4).
All implemented endpoints align with `docs/openapi.json` (`src/shared/api/generated-types.ts`) and support swappable `http`/`mock` adapters via `src/shared/api/flags.ts`.

Format: `METHOD /path — request shape — response shape — blocked UI feature`

---

## Auth
- `POST /api/Auth/refresh` — `{ refreshToken: string }` — `AuthResponseDto` (`{ token, expiresAt, user }`) — Silent JWT refresh before 60-minute session expiration
- `POST /api/Auth/logout` — `{}` — `204 No Content` — Server-side JWT/session revocation on sign-out

## Properties
- `GET /api/Properties` (coordinates) — `PropertySearchParams` — `PropertyListItemDtoPagedResult` (currently omits `latitude`, `longitude`) — Interactive Map View pin clustering on `PropertiesListPage`
- `GET /api/Properties/{publicId}` (nullable coordinates) — `{ publicId: string }` — `PropertyDetailsDto` (`latitude?: number | null`, `longitude?: number | null`) — Conditional Leaflet map pin on `PropertyDetailsPage` (falls back to address pill when null)
- `POST /api/Properties/{publicId}/images` — `multipart/form-data` (`files: File[]`) — `PropertyImageItemDto[]` — Real multi-file photo upload in `PropertyFormStep3Photos` (currently uses preview stub)

## Offers
- `PUT /api/Offers/{publicId}/withdraw` — `{ publicId: string }` — `OfferDetailsDto` — Seeker withdraw pending Round 1 offer action
- `WS /hubs/offers` (SignalR / WebSocket) — `{ offerPublicId: string }` — `OfferDetailsDto` event payload — Real-time negotiation status & counter-offer push updates (currently handled via TanStack Query invalidation and HTTP `409 Conflict` refresh prompt)

## Dashboard
- `GET /api/Dashboard/owner` (extended metrics) — `{}` — `OwnerDashboardDto` (currently returns `totalProperties`, `availableProperties`, `pendingOffers`, `totalOffers` only) — Accepted deals count & listing performance breakdown on `OwnerDashboardPage`

## Admin
- `GET /api/Admin/offers` — `{ page?: number, pageSize?: number, status?: OfferStatus }` — `OfferListItemDtoPagedResult` — Admin Audit: All Offers (`/admin/offers`, currently `useMockAdmin: true`)
- `GET /api/Admin/properties` — `{ page?: number, pageSize?: number, status?: PropertyStatus }` — `PropertyListItemDtoPagedResult` — Admin property moderation & listing audit
