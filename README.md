<div align="center">

# 🏠 Makanak Platform

### *Real Estate, Reimagined — No Brokers. No Fees. Just Deals.*

<br/>

[![.NET](https://img.shields.io/badge/.NET-10.0-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![ASP.NET Core](https://img.shields.io/badge/ASP.NET%20Core-10.0-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)](https://learn.microsoft.com/aspnet/core/)
[![EF Core](https://img.shields.io/badge/EF%20Core-10.0-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)](https://learn.microsoft.com/ef/core/)
[![SQL Server](https://img.shields.io/badge/SQL%20Server-2022-CC2927?style=for-the-badge&logo=microsoftsqlserver&logoColor=white)](https://www.microsoft.com/sql-server)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

<br/>

> **Makanak** *(Arabic: مكانك — "Your Place")* is a B2C real estate marketplace that removes the middleman. Owners list properties directly; seekers negotiate directly. Fairness is enforced by a structured **two-round negotiation engine** backed by an immutable audit trail.

### 🔗 Live Deployment

| Resource | URL |
|---|---|
| **Frontend + API** | **https://makanak-api.runasp.net** |
| **Swagger UI** | **https://makanak-api.runasp.net/swagger** |

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Tech Stack](#-tech-stack)
- [Core Features](#-core-features)
- [Architecture](#-architecture)
- [Repository Structure](#-repository-structure)
- [Quick Start (Zero-Config Frontend)](#-quick-start-zero-config-frontend)
- [Local Development](#-local-development)
- [API Reference](#-api-reference)
- [Negotiation Engine](#-negotiation-engine)
- [Security & Reliability](#-security--reliability)
- [Testing & Verification](#-testing--verification)
- [Branching & Contributing](#-branching--contributing)
- [Team](#-team)

---

## ✨ Overview

Makanak is a full-stack real estate platform delivered as a **Clean Architecture** ASP.NET Core API and a **bilingual (Arabic/English, RTL/LTR)** React single-page application. The API and frontend are deployed together on MonsterASP.NET; the API also serves the SPA at the site root.

- Owners publish listings, upload photos, manage incoming offers, and reopen a sold property if a deal falls through.
- Seekers search with multi-criteria filters, save favorites, compare up to three properties, and negotiate through a bounded counter-offer flow.
- Buyers and owners can track offer updates, manage their profiles, and review or print deal handoff details.
- Admins moderate users and listings and monitor platform activity.
- Sold listings remain publicly viewable; reopening a property cancels the accepted offer atomically and returns the listing to `Available`.

The backend runs on MonsterASP.NET with SQL Server. The frontend uses the production API by default after a fresh `git pull`; local builds can override it with `VITE_API_BASE_URL`.

---

## 🧱 Tech Stack

### Backend — `Backend/`

| Concern | Technology |
|---|---|
| Runtime / Framework | **.NET 10**, **ASP.NET Core 10** Web API |
| Architecture | **Clean Architecture**: `Domain → Application → Infrastructure → Api` |
| ORM / Database | **Entity Framework Core 10**, **SQL Server** |
| Authentication | **JWT Bearer** (HMAC-SHA256) with ASP.NET Core Identity |
| Authorization | Role-based (`Admin`, `Owner`, `Seeker`) |
| Error Handling | **RFC 7807 `ProblemDetails`** on every failure path |
| API Docs | **Swagger / OpenAPI** (Swashbuckle) with Bearer support |
| Patterns | Repository + Unit of Work, optimistic concurrency (`RowVersion`) |

### Frontend — `Frontend/`

| Concern | Technology |
|---|---|
| UI | **React 18** + **TypeScript** |
| Build Tool | **Vite 5** |
| Styling | **Tailwind CSS** |
| State | **Zustand** |
| HTTP | **Axios** (interceptors for JWT + ProblemDetails mapping) |
| i18n | **i18next** — Arabic (`ar`, RTL) and English (`en`, LTR) |
| Testing | **Vitest** + React Testing Library |

---

## 🚀 Core Features

| Feature | Description |
|---|---|
| 🔐 **Role-Based Authentication** | Registration/login for `Owner` and `Seeker`; seeded `Admin`. JWT claims carry the role and public ID. |
| 👤 **Profile Management** | View and update a user's name and Egyptian mobile number from the profile page. |
| 🏠 **Property Listings** | Create, update, and soft-delete listings with multi-criteria filtering (query, city, type, listing type, price range, sorting, paging). Sold listings stay publicly visible until reopened or removed. |
| 🖼️ **Image Uploads** | Up to **10 images** per property (JPEG/PNG/WebP, 5 MB each, magic-byte validated) stored under `wwwroot/uploads` and served statically. |
| ⭐ **Favorites & Comparison** | Save favorite properties locally and compare up to three listings side by side. |
| 🗑️ **Soft Delete** | Listings are flagged `IsDeleted`/`DeletedAt` and filtered out of all reads — data stays audit-safe. |
| 🤝 **Two-Round Negotiation** | Seekers submit an offer → owners counter once → seekers accept or reject. Further counters are blocked at the domain level. Each seeker can have up to five pending offers. |
| 🔁 **Sold Property Reopening** | Owners can reopen a `Sold` listing when a deal falls through. The accepted offer is cancelled atomically, competing offers stay rejected, and the property returns to `Available` with its negotiation history preserved. |
| 📅 **Deal Handoff** | Accepted offers capture viewing/handoff schedules, flexible timing, direct contact details, and notes. Seekers receive a dedicated handoff card, and either party can print a deal summary. |
| 🔔 **Offer Notifications** | An in-app notification bell surfaces new incoming offers and seeker offer updates. Read state is stored per user in the browser. |
| 🖨️ **Printable Deal Summary** | Print a summary of an accepted deal and its handoff details. |
| 📜 **Full History Tracking** | Every action (`Submitted`, `Countered`, `Accepted`, `Rejected`, `Withdrawn`) is written to an append-only `NegotiationHistory`. |
| 📊 **Owner Dashboard** | Aggregated listing and offer statistics per owner. |
| 🛡️ **Admin Moderation Panel** | Platform stats, user activation toggle, property visibility moderation, and offer audit log. |
| 🌐 **Bilingual UI** | Complete Arabic and English copy with automatic `dir="rtl"/"ltr"` switching. |
| 📱 **Phone Number Integrity** | Egyptian mobile numbers are normalized to `+20…`; duplicate numbers are rejected by validation and a filtered unique database index. |

---

## 🏛️ Architecture

```mermaid
flowchart LR
    API["🌐 Makanak.Api<br/>Controllers · Middleware · Swagger"] --> APP["📋 Makanak.Application<br/>Interfaces · DTOs · Use cases"]
    INF["⚙️ Makanak.Infrastructure<br/>EF Core · Repositories · JWT · Services"] -->|implements| APP
    APP --> DOM["🏗️ Makanak.Domain<br/>Entities · Enums · Domain rules"]
    INF --> DOM
    API -.->|DI wires| INF

    style DOM fill:#1a1a2e,stroke:#e94560,color:#fff
    style APP fill:#16213e,stroke:#0f3460,color:#fff
    style INF fill:#0f3460,stroke:#533483,color:#fff
    style API fill:#533483,stroke:#e94560,color:#fff
```

**Dependency rule** — dependencies point inward only. Application services and use cases live in `Makanak.Application`; infrastructure provides the repositories and Identity/database implementations:

```
Makanak.Domain          ← pure business logic, no dependencies
Makanak.Application     ← depends on Domain
Makanak.Infrastructure  ← implements Application contracts, uses EF Core / Identity
Makanak.Api             ← composition root, depends on Application
```

Key data model: `ApplicationUser`, `Property`, `PropertyImage`, `Offer`, `NegotiationHistory`. Every entity exposes an internal `long Id` for joins/indexes and a `Guid PublicId` for all API routes (IDOR-safe).

---

## 📁 Repository Structure

```
Makanak-Platform/
├── Backend/
│   ├── Makanak.Domain/          # Entities, enums, domain exceptions & invariants
│   ├── Makanak.Application/     # Interfaces, DTOs, validators, use cases and application services
│   ├── Makanak.Infrastructure/  # DbContext, migrations, repositories, Identity, JWT, seeder
│   ├── Makanak.Api/             # Controllers, Program.cs, appsettings
│   └── tests/Makanak.Tests/     # xUnit unit + integration tests
├── Frontend/
│   ├── src/app/                 # Routing & layout shell
│   ├── src/features/            # auth, properties, offers, dashboard, admin
│   ├── src/shared/              # api client, UI kit, i18n, formatters
│   ├── .env.example             # Copy to .env for local overrides (never commit .env)
│   └── package.json
├── docs/
│   ├── api-contract.md          # Authoritative API contract
│   ├── openapi.json             # Exported OpenAPI specification
│   ├── makanak-presentation.html # Project presentation
│   └── shots/                    # Product screenshots
├── plan/                        # Architecture decision records
└── README.md
```

---

## ⚡ Quick Start (Zero-Config Frontend)

After `git pull`, **the frontend connects to the live production API automatically** — no `.env` file required.

```bash
cd Frontend
npm install
npm run dev        # → http://localhost:5173
```

### How the zero-config default works

`Frontend/src/shared/api/env.ts` defines the fallback:

```ts
export const DEFAULT_API_BASE_URL = 'https://makanak-api.runasp.net';

export const apiBaseUrl: string =
  import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL;
```

Both the Axios client (`src/shared/api/client.ts`) and the auth store use `apiBaseUrl`, so requests go straight to the live API unless you explicitly override them. The live API's CORS configuration allows `http://localhost:5173` and `http://localhost:3000`.

### Seeded demo accounts

On a fresh database (with `SeedDatabaseOnStartup: true`) the seeder creates these idempotent demo accounts:

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@makanak.com` | `Admin@12345` |
| Owner | `owner1@makanak.com` … `owner4@makanak.com` | `Owner@12345` |
| Seeker | `seeker1@makanak.com` … `seeker5@makanak.com` | `Seeker@12345` |

> ⚠️ Demo credentials exist for evaluation only. Rotate or disable seeding (`SeedDatabaseOnStartup: false`) before a real production launch.

---

## 💻 Local Development

### Prerequisites

| Requirement | Version |
|---|---|
| [.NET SDK](https://dotnet.microsoft.com/download) | 10.0+ |
| [SQL Server](https://www.microsoft.com/sql-server) | 2019+ or LocalDB |
| [Node.js](https://nodejs.org/) | 20+ |
| Git | Any recent |

### Backend

1. Configure `Backend/Makanak.Api/appsettings.json` (or user-secrets):

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=(localdb)\\mssqllocaldb;Database=MakanakDb;Trusted_Connection=True;TrustServerCertificate=True"
  },
  "Jwt": {
    "Secret": "<at-least-32-character-signing-key>",
    "Issuer": "makanak-api",
    "Audience": "makanak-clients",
    "ExpiryMinutes": 1440
  },
  "Cors": {
    "AllowedOrigins": [ "http://localhost:5173", "http://localhost:3000" ]
  },
  "SeedDatabaseOnStartup": true,
  "EnableSwagger": true
}
```

2. Apply migrations and run:

```bash
dotnet ef database update \
  --project Backend/Makanak.Infrastructure \
  --startup-project Backend/Makanak.Api

dotnet run --project Backend/Makanak.Api/Makanak.Api.csproj
```

| Profile | URL |
|---|---|
| HTTP | `http://localhost:5199` |
| HTTPS | `https://localhost:7211` |
| Swagger UI | `http://localhost:5199/swagger` |

The API applies pending EF Core migrations on startup by default. The phone-number migration trims blank values to `NULL`, normalizes legacy Egyptian number formats, and keeps the lowest-ID account's number when duplicates exist; later duplicate rows have their number set to `NULL` before the unique index is created.

> 💡 **Never commit secrets.** Use `dotnet user-secrets` or environment variables. `appsettings.Production.json` is gitignored.

### Frontend against a local backend

Create a gitignored `Frontend/.env` to override the live default:

```bash
# Frontend/.env
VITE_API_BASE_URL=http://localhost:5000
```

`Frontend/.env.example` documents the expected variable. Use whichever URL your API profile exposes (for example `http://localhost:5199` from the default `launchSettings.json`). `.env`, `.env.local`, and `*.env.local` are all ignored by Git.

---

## 🔌 API Reference

All external identifiers are **GUIDs** (`publicId`), never internal integer IDs. Errors follow **RFC 7807 `ProblemDetails`**.

### Authentication & Users

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/Auth/register` | Public | Register as `Owner` or `Seeker` |
| `POST` | `/api/Auth/login` | Public | Authenticate and receive a JWT |
| `POST` | `/api/Auth/logout` | Authenticated | Best-effort logout |
| `GET` | `/api/Users/me` | Authenticated | Current user profile |
| `PUT` | `/api/Users/me` | Authenticated | Update profile |

### Properties

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/Properties` | Public | Filtered, sorted, paged listing search |
| `GET` | `/api/Properties/cities` | Public | Bilingual city catalog for search filters |
| `GET` | `/api/Properties/{publicId}` | Public | Property details (Available and Sold listings) |
| `GET` | `/api/Properties/mine` | Owner | Owner's listings (optional status filter) |
| `POST` | `/api/Properties` | Owner | Create a listing |
| `PUT` | `/api/Properties/{publicId}` | Owner | Update (concurrency-protected) |
| `POST` | `/api/Properties/{publicId}/reopen` | Owner | Reopen a Sold property and cancel the accepted offer atomically |
| `DELETE` | `/api/Properties/{publicId}` | Owner | Soft delete |
| `POST` | `/api/Properties/{publicId}/images` | Owner | Upload up to 10 images |
| `PUT` | `/api/Properties/{publicId}/images/{imageId}/primary` | Owner | Set primary image |
| `DELETE` | `/api/Properties/{publicId}/images/{imageId}` | Owner | Delete image |

### Offers & Negotiation

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/Offers/mine` | Seeker | Submitted offers (paged) |
| `GET` | `/api/Offers/incoming` | Owner | Incoming offers across listings |
| `GET` | `/api/Offers/{publicId}` | Party only | Details, allowed actions, history |
| `POST` | `/api/Offers` | Seeker | Submit round-1 offer |
| `PUT` | `/api/Offers/{publicId}/counter` | Owner | Round-2 counter-offer |
| `PUT` | `/api/Offers/{publicId}/accept` | Party | Accept (marks property `Sold`) |
| `PUT` | `/api/Offers/{publicId}/reject` | Party | Reject |
| `PUT` | `/api/Offers/{publicId}/withdraw` | Seeker | Withdraw an offer |

### Dashboards

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/Dashboard/owner` | Owner | Listing & offer statistics |
| `GET` | `/api/Dashboard/seeker` | Seeker | Offer outcome statistics |

### Admin

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/Admin/dashboard` | Admin | Platform-wide statistics |
| `GET` | `/api/Admin/users` | Admin | User directory (role filter, search, paging) |
| `PUT` | `/api/Admin/users/{publicId}/toggle-status` | Admin | Activate / deactivate a user |
| `GET` | `/api/Admin/properties` | Admin | All listings incl. hidden (search, paging) |
| `PUT` | `/api/Admin/properties/{publicId}/toggle-visibility` | Admin | Hide / unhide a listing |
| `GET` | `/api/Admin/offers` | Admin | Offer audit trail (status filter, paging) |

---

## 🔄 Negotiation Engine

The **two-round limit is a domain invariant** — no controller or service can bypass it.

```mermaid
stateDiagram-v2
    [*] --> Pending : Seeker submits Round 1
    Pending --> Countered : Owner counters (Round 2 — final)
    Pending --> Accepted : Owner accepts
    Pending --> Rejected : Owner rejects / Seeker withdraws
    Countered --> Accepted : Seeker accepts counter
    Countered --> Rejected : Seeker rejects counter
    Accepted --> [*] : Property marked Sold atomically
    Rejected --> [*]
```

- **Round 1** — the owner may accept, counter once, or reject.
- **Round 2** — the counter is final; only the seeker can accept or reject.
- **Atomic acceptance** — the target offer becomes `Accepted`, the property becomes `Sold`, competing offers are bulk-rejected, and the action is logged.
- **Deal reversal** — the owner can reopen a `Sold` property if the deal falls through. The accepted offer is cancelled in the same transaction, the property returns to `Available`, and the action is added to the audit trail.
- **Audit trail** — `NegotiationHistory` is append-only and records actor, price, round, and timestamp.

---

## 🔐 Security & Reliability

| Concern | Implementation |
|---|---|
| **IDOR prevention** | Every route uses GUID `PublicId`; sequential internals never leave the API |
| **Authentication** | HMAC-SHA256 JWT validated on every request |
| **Authorization** | Role policies (`Admin`, `Owner`, `Seeker`) + ownership checks in services |
| **Password storage** | ASP.NET Core Identity password hashing |
| **Concurrency** | `RowVersion` optimistic concurrency on `Property` and `Offer` (409 on conflict) |
| **Error contract** | RFC 7807 `ProblemDetails` everywhere, including validation failures |
| **Upload safety** | Extension + MIME + magic-byte checks, 5 MB limit, server-generated file names |
| **Soft delete** | Global query filters keep deleted listings out of reads |
| **Config hygiene** | Secrets via user-secrets/env vars; production config and `.env` files gitignored |

---

## 🧪 Testing & Verification

### Backend — 110 xUnit tests (unit + integration)

```bash
dotnet test Backend/Makanak.sln
```

Expected: `Passed! - Failed: 0, Passed: 110, Skipped: 0, Total: 110`.

### Frontend — 51 Vitest tests

```bash
cd Frontend
npm test
```

Expected: `Test Files 11 passed (11)`, `Tests 51 passed (51)`.

### Production build check

```bash
cd Frontend
npm run build        # tsc -b && vite build
```

---

## 🌿 Branching & Contributing

```
main                  ← production-ready
├── mustafa/backend   ← backend development
├── mustafa/frontend  ← frontend development
├── feature/<name>    ← feature branches
└── fix/<name>        ← hotfixes
```

### Commit convention

```
feat:      new feature
fix:       bug fix
docs:      documentation only
refactor:  restructure without behavior change
test:      tests added/modified
chore:     tooling/build changes
```

Before opening a pull request:

1. `dotnet build Backend/Makanak.sln` → 0 errors
2. `dotnet test Backend/Makanak.sln` → all green
3. `cd Frontend && npm run build && npm test` → all green
4. Confirm `git status` is clean and no secrets/artifacts are staged

---

## 👥 Team

<div align="center">

| Role | Contributor |
|---|---|
| 🏗️ **Lead Architect & Backend Developer** | [@Mustafa3mr1](https://github.com/Mustafa3mr1) |

</div>

---

<div align="center">

### 🎓 DEPI Graduation Project

*Digital Egypt Pioneers Initiative — Software Engineering Track*

Built with ❤️ using **.NET 10**, **Clean Architecture**, **React**, and a production-grade security mindset.

⭐ **Star this repo** if you found it helpful!

[![GitHub stars](https://img.shields.io/github/stars/Mustafa3mr1/Makanak-Platform?style=social)](https://github.com/Mustafa3mr1/Makanak-Platform/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/Mustafa3mr1/Makanak-Platform?style=social)](https://github.com/Mustafa3mr1/Makanak-Platform/network/members)

</div>
