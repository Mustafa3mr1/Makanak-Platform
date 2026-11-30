# Makanak (مكانك) — Frontend

B2C direct real-estate marketplace built with **React 18**, **TypeScript**, **Vite**, **Tailwind CSS**, **TanStack Query**, **React Hook Form + Zod**, and **i18next** (English & Arabic RTL).

---

## 1. Architecture

```text
Frontend/
├── public/locales/{en,ar}/common.json   # EN + AR translation dictionaries
├── src/
│   ├── app/                             # App providers, QueryClient, Router
│   ├── features/
│   │   ├── admin/                       # Admin mock dashboard, users, properties, logs
│   │   ├── auth/                        # Login, Register, RolePicker, JWT authStore
│   │   ├── dashboard/                   # Owner & Seeker dashboard API adapters
│   │   ├── dev/                         # UI Kit & ErrorBoundary demo routes (/_kit)
│   │   ├── offers/                      # 2-round negotiation engine, OfferDetails, CounterModal
│   │   └── properties/                  # Home, Search/List, Details, Map, Owner CRUD wizard
│   ├── shared/
│   │   ├── api/                         # Axios client, generated-types.ts, flags.ts, types.ts
│   │   ├── hooks/                       # useRtl
│   │   ├── lib/                         # formatters (EGP, m², dates), i18n setup
│   │   └── ui/                          # Accessible UI kit & AppShell layouts
│   └── styles/                          # Tailwind entry & design tokens
└── BACKEND_GAPS.md                      # Final consolidated backend handoff contract
```

---

## 2. Environment Setup

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set `VITE_API_BASE_URL` (defaults to `http://localhost:5000` via Vite dev proxy in `vite.config.ts`).
3. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```

---

## 3. OpenAPI Type Generation

All API DTOs and enums are generated directly from `../docs/openapi.json` into `src/shared/api/generated-types.ts` and re-exported from `src/shared/api/types.ts`:

```bash
npm run generate-types
```

---

## 4. Swappable Mock / HTTP Adapters (`src/shared/api/flags.ts`)

Each domain module (`auth`, `properties`, `offers`, `dashboard`, `admin`) implements both `http*Api` and `mock*Api` behind a single feature flag object in `src/shared/api/flags.ts`:

```ts
export const apiFlags: ApiFeatureFlags = {
  useMockAuth: false,
  useMockProperties: false,
  useMockOffers: false,
  useMockDashboard: false,
  useMockAdmin: true,
};
```

Toggle any flag to `true` for offline/mock development, or `false` to target the live .NET backend.

---

## 5. 2-Round Negotiation Rules

Negotiation UI actions are governed strictly by the pure function `getAllowedActions(offer, role, property)` in `src/features/offers/rules/negotiationEngine.ts`:

- **Round 1 (`Pending`)**: Seeker submits initial offer. Owner can `counter`, `accept`, or `reject`; Seeker can `accept` or `reject`.
- **Round 2 (`Countered` — FINAL)**: Owner submits a single final counter-offer (`PUT /api/Offers/{publicId}/counter`). Seeker can **only** `accept` or `reject` (no further counter-offers).
- **Terminal / Sold Lockout**: When `offer.status` is `Accepted` or `Rejected`, or `property.status === 'Sold'`, all actions return `[]`.
- **Display Rules**:
  - `latestPrice = CounterPrice ?? InitialPrice` formatted in EGP (`Intl.NumberFormat`).
  - Area displayed in `m²` (`formatArea`).
  - `"Rented"` badge is shown **only** when `listingType === "Rent" && status === "Sold"`.
  - Concurrency conflicts (`HTTP 409`) prompt the user to refresh via `ApiError.isConcurrencyConflict`.

---

## 6. EN / AR & RTL Conventions

- Translation files live in `public/locales/en/common.json` and `public/locales/ar/common.json`.
- `useRtl` (`src/shared/hooks/useRtl.ts`) synchronizes `document.documentElement.dir` (`ltr` / `rtl`) and `lang`.
- All spacing and positioning use Tailwind logical properties (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`, `border-s-4`) and `.rtl-mirror` for directional icons.

---

## 7. Testing & Build Commands

```bash
npm test          # Run Vitest suite (vitest run)
npm run build     # Type-check (tsc -b) and build production bundle (vite build)
```

---

## 8. Backend Handoff

See [BACKEND_GAPS.md](./BACKEND_GAPS.md) for the final consolidated list of backend API gaps, request/response shapes, and blocked UI features.
