# SplitsVilla – Group Travel & Expense Management Platform

SplitsVilla is a full-stack web application that simplifies group travel by combining property booking, trip planning, and expense management into one seamless platform. It brings together the core ideas of Airbnb and Splitwise, enabling groups to collaboratively choose stays, track shared expenses, and settle payments efficiently.

**Live Demo**: [https://splits-villa.vercel.app](https://splits-villa.vercel.app)

---

## Features

### Group Trip Planning

* Create and manage trips with destination, dates, group size, and per-person budget
* Invite members by email (with in-app notifications) or share a unique trip join code
* Organizer/member roles with a configurable member limit per trip
* Shortlist candidate properties onto a shared trip board
* Track trip status (`planning` → `active` → `completed`/`archived`) and browse past trip history
* Organizers can delete trips and revoke pending invites

### Property Discovery & Booking

* Advanced search and filtering by city, property type, price range, rating, and amenities, with sorting
* Detailed property pages with photo galleries, ratings/reviews, rules, and host information
* Server-side price breakdown (nightly rate × nights + cleaning fee + service fee) with double-booking prevention
* Booking management — view upcoming stays and cancel reservations
* Wishlist system for saving properties
* Interactive map view with price-pill markers and clustering (Leaflet + OpenStreetMap/CARTO tiles)

### Collaborative Voting System

* Upvote/downvote shortlisted properties as a group
* Live consensus summary showing upvotes, downvotes, and your own vote per property
* Leading properties highlighted so the group converges on a final stay faster

### Expense Management

* Add shared expenses with description, category (food, transport, activity, accommodation, shopping, other), payer, and split members
* Automatic debt settlement using a greedy creditor/debtor matching algorithm that minimizes the number of transactions
* Running trip expense totals, kept in sync as expenses are added

### Currency Tools

* Multi-currency converter (INR, USD, EUR, GBP, AUD, AED, SGD, JPY, CAD, THB)
* Global currency switcher in the navbar that reprices the UI
* Indicative static rates (no live forex feed)

### Budget Estimator

* Instant trip budget estimates from destination, nights, group size, and per-person budget
* Automatic category breakdown (accommodation / food / activities / transport) with planning tips
* Note: this is a deterministic heuristic calculator — no external AI/LLM service is called

### Host Portal

* Become a host and publish listings with photos (URL or compressed upload), amenities, rules, and pricing
* Host dashboard with listing management, revenue/bookings statistics, and average rating
* Archive/restore listings and an analytics view with revenue trends

### Notifications & Updates

* In-app notifications for trip invites, with a trip preview and one-click join
* Invite and notification status kept fresh via React Query polling (30s), with unread counts in the navbar

### User Experience

* Fully responsive, mobile-first design with a dark theme
* Smooth Framer Motion animations, scroll-triggered reveals, and skeleton loading states
* Lazy-loaded routes and images, error boundaries, and toast feedback
* Command palette (⌘K) for quick navigation

### Security

* JWT authentication (HS256) with bcrypt password hashing
* Password reset via signed, expiring email tokens (anti-enumeration responses)
* Helmet security headers, strict CORS origin allow-list, and hardened query parsing
* Tiered rate limiting — general API limits plus stricter limits on auth endpoints
* Input validation with express-validator (backend) and zod + react-hook-form (frontend)
* Fail-fast production configuration: the server refuses to boot with missing/short secrets

---

## Tech Stack

### Frontend

* React 18 + TypeScript, Vite
* Tailwind CSS + shadcn/ui (Radix UI primitives)
* React Router, TanStack Query (data fetching/caching, mutation invalidation)
* Framer Motion, Lucide icons, Recharts
* Leaflet + leaflet.markercluster for maps
* react-hook-form + zod for forms and validation

### Backend

* Node.js 22 + Express 4 (ES modules)
* MongoDB + Mongoose
* JWT (`jsonwebtoken`) + bcryptjs
* express-validator, express-rate-limit, helmet, cors
* Nodemailer (Gmail SMTP) for trip invites and password-reset emails

### Tools & Deployment

* Git & GitHub
* ESLint · Vitest + Testing Library (43 automated tests)
* Frontend deployed on **Vercel**, backend on **Render** (Blueprint via `render.yaml`), MongoDB Atlas in production — deploys trigger automatically on pushes to `main`

---

## Key Highlights

* **Debt-minimizing settlement algorithm** — greedy two-pointer creditor/debtor matching resolves everyone's net balances in the minimum possible number of transactions ([`backend/utils/algorithms.js`](backend/utils/algorithms.js))
* **Consensus shortlisting** — groups vote on shared candidate stays and see a live tally before booking
* **Map-first search** — clustered price pills on an interactive Leaflet map, with automatic tile-source fallback (OpenStreetMap → CARTO)
* **Hardened API** — origin allow-list CORS, tiered rate limits, production config validation, and DB connection retry with backoff
* **Client-side image compression** — photos are resized/compressed in the browser before upload to keep payloads small ([`frontend/src/utils/imageCompressor.ts`](frontend/src/utils/imageCompressor.ts))
* **Clean monorepo structure** — `frontend/` + `backend/` with root orchestration scripts and one-command local development

---

## Project Structure

```
SplitsVilla/
├── backend/                 # Express + MongoDB REST API
│   ├── config/              # Environment configuration & validation
│   ├── middleware/          # Auth, rate limiting, validation, error handling
│   ├── models/              # Mongoose schemas (User, Trip, Property, Booking, Expense, Vote, …)
│   ├── routes/              # auth, trips, properties, bookings, votes,
│   │                        # notifications, users, currency, ai, analytics
│   ├── utils/               # Settlement/best-deal algorithms, email, JWT helpers
│   ├── seed.js              # Demo data seeder (guarded, non-destructive)
│   └── server.js            # App entrypoint, health checks, route mounting
├── frontend/                # React 18 + TypeScript SPA (Vite)
│   └── src/
│       ├── components/      # UI primitives (shadcn), property/trip/common components
│       ├── contexts/        # Auth context
│       ├── hooks/           # TanStack Query hooks per domain
│       ├── lib/             # Validation schemas, error handling, utils
│       ├── pages/           # Landing, Search, TripDetail, HostDashboard, …
│       ├── services/        # Centralized typed API client
│       ├── test/            # Vitest suite (unit, snapshot, integration)
│       └── utils/           # Currency/date formatting, image compression, mock data
├── package.json             # Monorepo root scripts (dev/build/start)
├── render.yaml              # Render Blueprint for the backend service
└── README.md
```

---

## How to Run

**Prerequisites:** Node.js 22+ and MongoDB (local instance or a MongoDB Atlas cluster).

### 1. Clone Repository

```bash
git clone https://github.com/parthp137/SplitsVilla.git
cd SplitsVilla
```

### 2. Install Dependencies

```bash
npm run install:all   # installs both frontend/ and backend/
```

### 3. Configure Environment Variables

Backend — copy the template and fill in your values:

```bash
cp backend/.env.example backend/.env
```

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | Yes (production) | MongoDB connection string |
| `JWT_SECRET` | Yes (production, ≥ 32 chars) | Secret used to sign auth tokens |
| `CLIENT_URLS` | Yes (production) | Comma-separated CORS origin allow-list |
| `CLIENT_URL` | Yes (production) | Single app origin used in email links |
| `PORT` | No (default `5000`) | API port |
| `NODE_ENV` | No | `development` / `production` |
| `EMAIL_USER` / `EMAIL_PASSWORD` | No | Gmail SMTP credentials for invites & password resets |

Frontend — create `frontend/.env`:

```bash
VITE_API_URL=http://localhost:5000/api
```

(In development the Vite proxy also forwards `/api` to `localhost:5000`; production builds require `VITE_API_URL` to be a secure HTTPS URL.)

### 4. (Optional) Seed Demo Data

```bash
npm run seed --prefix backend
```

Creates a demo host account and three sample properties. The seeder refuses to run against a non-empty database, and is blocked in production unless `ALLOW_SEED=true`.

### 5. Run the Project

```bash
npm run dev
```

Runs both servers concurrently:

* **Frontend:** http://localhost:8080
* **Backend:** http://localhost:5000/api (health check: http://localhost:5000/api/health)

Useful root scripts: `dev:frontend`, `dev:backend`, `build` (frontend production build), `start` (backend in production mode).

### 6. Run Tests & Type Checks

```bash
npm test --prefix frontend        # Vitest suite (43 tests)
npm run typecheck --prefix frontend
npm run lint --prefix frontend
```

---

## API Overview

All endpoints are mounted under `/api`:

* **Auth** — `POST /auth/register`, `POST /auth/login`, `GET|PUT /auth/profile`, `POST /auth/change-password`, `POST /auth/request-password-reset`, `POST /auth/reset-password`
* **Properties** — `GET /properties` (filters), `GET /properties/:id`, `GET /properties/batch`, wishlist add/remove, host CRUD (`/properties/host/properties`, archive/restore, stats), reviews (`GET|POST /properties/:id/reviews`)
* **Trips** — create/list/get/delete, join by code, email invites + respond, shortlist properties, expenses (`POST|GET /trips/:tripId/expenses`, `POST /trips/:tripId/expenses/settle`)
* **Votes** — `POST /trips/:tripId/votes`, `GET /trips/:tripId/votes/summary`
* **Bookings** — `POST|GET /bookings`, `GET|DELETE /bookings/:id`
* **Notifications** — list, mark read/all-read, trip preview & join from notification
* **Users** — `GET /users/search` (member discovery for invites)
* **Currency** — `POST /currency/convert`, `GET /currency/rates?base=INR`
* **AI estimator** — `POST /ai/estimate`
* **Analytics** — `GET /analytics` (host revenue/bookings)
* **Health** — `GET /health`, `GET /health/db`

---

## Deployment

* **Frontend → Vercel:** project root is `frontend/`; `frontend/vercel.json` provides SPA rewrites and security headers. Production deploys from the `main` branch.
* **Backend → Render:** deployed via the `render.yaml` Blueprint (root directory `backend/`, health check at `/api/health`). Set the production env vars above in the Render dashboard.
* **Database:** MongoDB Atlas connection string via `MONGO_URI`.

---

## Limitations

* **No payment gateway yet** — bookings are confirmed instantly without payment processing; prices are computed and stored server-side only
* **Static currency rates** — indicative snapshot values, not a live forex feed
* **Budget estimator is heuristic** — percentage-based math, not an LLM-backed recommendation engine
* **Email needs SMTP setup** — without Gmail credentials, invite/password-reset emails are skipped (the app stays fully functional)
* **Polling-based updates** — notifications/invites refresh via React Query polling rather than WebSockets
* **Demo content in search** — the UI augments live API listings with bundled demo properties so the experience works before hosts publish real stays

## Future Enhancements

* Payment integration (Stripe / Razorpay) with booking checkout
* WebSocket real-time collaboration (live votes, expenses, presence)
* Live foreign-exchange rates and per-trip currency conversion
* LLM-powered trip/budget recommendations
* Expense report export (CSV/PDF)
* Real-time in-trip chat
* Mobile app (React Native)

## Performance

* Route-level code splitting with React lazy loading
* Lazy-loaded images with fallback handling; client-side image compression before upload
* TanStack Query caching with targeted cache invalidation (no manual refetch wiring)
* Map marker clustering to keep large result sets smooth

## Contributing

Feel free to fork and improve the project. Contributions are welcome!

## License

MIT License

## Contact

* GitHub: https://github.com/parthp137
* Project: SplitsVilla

**Version:** 1.0.0
**Last Updated:** December 2026
