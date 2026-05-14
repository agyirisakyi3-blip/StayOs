# StayOS — Professional Hotel Management System

A full-featured hotel management platform built with React, TypeScript, Express, and MySQL. Designed for front desk, housekeeping, management, and admin teams with staff-to-staff communication, data privacy controls, and security hardening.

## Features

### Operations
- **Dashboard** — real-time KPIs: occupancy, revenue, check-ins/outs, pending tasks
- **Room Management** — grid/map views, status tracking (available, occupied, maintenance, dirty)
- **Booking Management** — searchable/filterable booking list, quick actions (check-in, check-out, cancel), inline booking form with availability checking
- **Guest Management** — guest profiles with stay history, document tracking
- **Housekeeping Tasks** — assign, track, and complete cleaning tasks by room

### Staff Tools
- **Staff Messaging** — real-time staff-to-staff chat with Socket.IO, conversation search, unread badges
- **Staff Directory** — role-based staff profiles and contact info
- **Staff Inbox** — automated notifications and alerts
- **Task Templates** — reusable task templates for common housekeeping workflows

### Food & Beverage
- **Menu Management** — categories, items, pricing, availability
- **Revenue Management** — revenue breakdown by category, trends, projections

### Privacy & Security
- **Privacy Hub** — 5-tab privacy dashboard: PII masking (role-based), consent management, audit log, data retention policies, right-to-erasure anonymization
- **Security Dashboard** — protection status, security events log, server/auth/data protection summaries
- **IP-based rate limiting** (Vite dev server: 500 req/15min per IP)
- **CSP headers**, helmet, CORS lockdown, body size limits
- **Brute force protection** — 5 attempts → 15min lockout with progressive delays

### Guest-Facing
- **Guest Messaging** — communicate with guests via email/SMS
- **Public Booking Portal** — external-facing booking widget
- **Analytics** — charts and trends via Recharts

### General
- **Help Guide** — 16-section searchable documentation accessible to all roles
- **Settings** — company profile, system configuration
- **Multi-language** — English/French translations (extensible)
- **PWA** — installable, works offline with service worker caching
- **Responsive design** — works on desktop and tablet

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS |
| Backend | Express 5, TypeScript, Socket.IO |
| Database | MySQL 8 (via mysql2) + localStorage fallback |
| Real-time | Socket.IO (WebSocket with polling fallback) |
| Auth | Base64 session tokens, 8h expiry, role-based access control |
| Testing | Vitest, Playwright |
| CI/CD | GitHub Actions → Vercel (frontend) + Railway (backend) |

## Architecture

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Browser    │────▶│  Vite Dev    │────▶│  Express API │
│  (React SPA) │     │  Server:3000 │     │  Server:3001 │
└──────────────┘     │  (Proxy /api)│     │              │
                     └──────────────┘     │  Socket.IO   │
                                          │  Auth MW     │
                                          │  Rate Limit  │
                                          └──────┬───────┘
                                                 │
                                          ┌──────▼───────┐
                                          │    MySQL     │
                                          │  Database    │
                                          └──────────────┘
```

### Data Flow
1. All API calls go through Vite proxy → Express server
2. Auth middleware validates session token on `/api/v1/*` routes
3. `dbService.ts` wraps fetch with token refresh (`X-New-Session-Token`)
4. Socket.IO handles real-time messaging (authenticated handshake)
5. localStorage fallback when MySQL is unavailable (demo mode)

## Getting Started

### Prerequisites
- Node.js 20+
- MySQL 8+ (optional — app runs in demo mode without it)
- npm

### Installation

```bash
git clone https://github.com/agyirisakyi3-blip/StayOs.git
cd StayOs
npm install
```

### Environment

Copy `.env.example` to `.env.local` and fill in your keys:

```bash
cp .env.example .env.local
```

Required for full functionality:
- `GEMINI_API_KEY` — Google Gemini AI assistant
- `VITE_SENTRY_DSN` — error tracking
- `VITE_POSTHOG_KEY` — analytics
- Database credentials (MySQL) — optional, demo mode works without

### Run Development

```bash
npm run dev
```

This starts both the Vite frontend (:3000) and Express backend (:3001) concurrently.

### Database Setup (Optional)

If using MySQL:

```bash
# Apply all migrations (idempotent, safe to run repeatedly)
npm run migrate

# Seed sample data
npm run seed
```

### Build for Production

```bash
npm run build
```

Output goes to `dist/`.

## Testing

```bash
# Run all unit tests
npm test

# Run with UI
npm run test:ui

# End-to-end tests (requires Playwright browsers)
npx playwright install chromium
npm run test:e2e
```

**67 unit tests** across 6 test files:
- `auth.test.ts` — brute force protection, permissions, password validation
- `authMiddleware.test.ts` — token validation, table whitelist, role restriction
- `privacy.test.ts` — role-based PII masking, access control
- `security.test.ts` — sanitization, SQL injection detection, URL validation
- `dbService.test.ts` — data fetching
- `sync.test.ts` — data sync

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start frontend + backend concurrently |
| `npm run server` | Start Express backend only |
| `npm run client` | Start Vite frontend only |
| `npm run build` | Production build |
| `npm test` | Run unit tests |
| `npm run migrate` | Apply database migrations |
| `npm run seed` | Seed sample data |

## Deployment

### Vercel (Frontend)
Push to `main` triggers GitHub Actions → Vercel deploy. Configure these environment variables in Vercel:
- `VITE_SENTRY_DSN`
- `VITE_POSTHOG_KEY`
- `VITE_POSTHOG_HOST`

### Railway (Backend)
The backend Express server auto-deploys to Railway on push to `main`. Set environment variables in Railway dashboard.

## Role Hierarchy

| Role | Level | Permissions |
|------|-------|-------------|
| Admin | 3 | Full access to all features including security and privacy |
| Management | 2 | Operations + privacy oversight |
| Front Desk | 1 | Daily operations: bookings, guests, check-in/out |
| Housekeeping | 1 | Task management, room status |

Data masking is enforced at the API layer: fields like phone, email, and document ID are partially masked for level 1 roles.

## Project Structure

```
├── components/          # React components (lazy-loaded)
│   ├── Layout.tsx       # Sidebar + header shell
│   ├── Dashboard.tsx    # KPI overview
│   ├── BookingManagement.tsx
│   ├── BookingForm.tsx  # Booking creation (inline + modal modes)
│   ├── StaffMessaging.tsx
│   ├── PrivacyHub.tsx
│   ├── SecurityDashboard.tsx
│   ├── HelpGuide.tsx
│   └── ...
├── services/            # Business logic + API clients
│   ├── authService.ts   # Login, tokens, brute force tracking
│   ├── dbService.ts     # Fetch wrapper with auth + token refresh
│   ├── mysqlDbService.ts# MySQL direct queries
│   ├── privacyService.ts# PII masking, consent, retention
│   ├── security.ts      # Sanitization, validation
│   ├── socketService.ts # Socket.IO client
│   └── ...
├── server/              # Express backend
│   ├── index.ts         # Server setup, routes, Socket.IO
│   └── middleware/
│       └── authMiddleware.ts  # Session auth, RBAC, rate limiting
├── database/
│   ├── schema.sql       # Full MySQL schema
│   ├── migrate.ts       # 10-migration idempotent script
│   └── seed.ts          # Sample data seeder
├── src/test/            # Unit tests
│   ├── auth.test.ts
│   ├── authMiddleware.test.ts
│   ├── privacy.test.ts
│   └── ...
├── public/
│   ├── manifest.json    # PWA manifest
│   ├── sw.js            # Service worker
│   └── icons/           # App icons
├── types.ts             # TypeScript type definitions
├── constants.tsx        # Translation keys + sample data
├── vite.config.ts       # Vite configuration
└── vite-plugin-rate-limit.ts  # Dev server rate limiter
```

## PWA

StayOS is installable as a Progressive Web App:
- **Offline support**: cached static assets via service worker
- **Install prompt**: supported browsers will prompt installation
- **Standalone mode**: runs without browser chrome when installed

## Security

- **Session tokens**: base64-encoded, 8-hour expiry, rotated on every response
- **Brute force**: 5 failed attempts → 15-minute lockout with progressive delays
- **Rate limiting**: 500 req/15min per IP (dev), 200/15min global + 10/15min auth (server)
- **CSP**: restrictive Content-Security-Policy via helmet + meta tag
- **CORS**: locked to same-origin in production
- **Input sanitization**: strips prototype pollution, SQL injection patterns, malicious URLs
- **Audit logging**: security events logged to `security_logs` table
- **Data masking**: role-based PII access control

## License

MIT
