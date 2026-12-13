# IronLog — Full-Stack Gym Session, PR & Athlete Analytics Tracker

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38BDF8?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![Vercel](https://img.shields.io/badge/Frontend-Vercel-000000?logo=vercel&logoColor=white)
![Render](https://img.shields.io/badge/Backend-Render-46E3B7?logo=render&logoColor=black)

**Live Application**: [https://ironlog-psi-ruby.vercel.app](https://ironlog-psi-ruby.vercel.app)

**IronLog** is a dynamic, mobile-first and desktop-responsive gym workout logbook & athlete analytics platform built with **React**, **Express**, and **MongoDB**. Athletes can register with their height and body weight, record exercises, sets, reps, and weights live on the gym floor, automatically unlock **Personal Record (PR)** badges, and track personalized strength ratios, calorie expenditure, and macro targets over time.

---

## Key Features

### 1. Dynamic Live Gym Session Logger
- **50+ Categorized Exercises + Custom Movements**: Instant search across Chest, Back, Legs, Shoulders, Arms, Core, and Full Body movements—or create any custom exercise in one tap.
- **Inline Previous-Session Memory**: Automatically displays what weight × reps you lifted last time for every set (tap the hint to autofill).
- **Zero-Friction Set Controls**: Toggle Warmup (`W`) vs. Working sets, adjust weights with `±` steppers, clone previous sets via `+ Add Set`, and write session or per-exercise form cues.
- **Live Stopwatch, Rest Timer & Draft Auto-Save**: Drift-free elapsed workout timer, configurable between-set countdown (`60s / 90s / 2m / 3m`), and automatic `localStorage` draft persistence so refreshing mid-workout never loses data.
- **One-Tap Split Templates & Repeat Workout**: Launch *Push Day*, *Pull Day*, *Leg Day*, or *Upper Body Strength* splits pre-populated with your last recorded weights—or repeat any past workout from your logbook.

### 2. Automatic Personal Record (PR) Engine
- Evaluates every completed working set (excluding warmups) against your historical MongoDB records:
  - **Max Weight PR** — Heaviest working load lifted.
  - **Estimated 1-Rep Max (1RM) PR** — Computed via Epley's formula: `1RM = weight × (1 + reps / 30)`.
  - **Max Single-Set Volume PR** — Highest `weight × reps` in a single working set.
- Celebrates newly broken records immediately after finishing a session with an animated PR summary modal.

### 3. Height & Body Weight Athlete Intelligence
- **Flexible Units**: Supports `cm` or `ft / in` for height and instant `KG` / `LBS` switching across the entire app.
- **BMI & Daily Fueling Targets**: Calculates BMI, healthy weight range, daily hypertrophy protein targets (`1.6–2.2 g/kg`), hydration targets, and Maintenance / Lean Bulk / Cut calories scaled to your weekly workout frequency.
- **Workout Calorie Burn & Bodyweight Multiples**: Estimates session `kcal` burned using resistance-training METs × body weight and calculates how many multiples of your own bodyweight you lifted (e.g., `65× BW`).
- **Relative Strength (`×BW`) Tiers & Body Weight Trend**: Benchmarks every exercise PR against your body weight into **Beginner → Novice → Intermediate → Advanced → Elite** tiers and charts your body weight check-ins over time.

### 4. Interactive Recharts Analytics & Searchable Logbook
- **Session & Weekly Volume Charts**: Toggle between per-session and 8-week tonnage views.
- **Strength Progression Curves**: Plot Top Set Weight and Estimated 1RM side-by-side across dates for any exercise.
- **Muscle Group Split**: Inspect working-set distribution across muscle groups to spot training imbalances.
- **Full CRUD Logbook**: Search workouts by title, note, or exercise name; filter by muscle group; inspect set-by-set breakdowns; edit, repeat, or delete sessions.

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend — Vercel (React 19 + Vite + Tailwind + Framer Motion + Recharts)"]
        Auth["Auth & Athlete Profile\n(Height & Weight)"]
        Dash["Dashboard & Fueling Card"]
        Logger["Live Session Logger\n& Rest Timer"]
        History["Searchable Workout Logbook"]
        Analytics["Analytics, ×BW Tiers\n& Weight Trend"]
    end

    subgraph Server["Backend — Render (Node.js + Express REST API)"]
        Guard["CORS + JWT Auth Middleware"]
        PREngine["PR & Epley 1RM Calculator"]
        BodyEngine["BMI, MET Calorie &\n×BW Tier Engine"]
        Routes["/api/auth • /api/workouts • /api/analytics"]
    end

    subgraph Database["Database — MongoDB Atlas"]
        Users[("users")]
        Sessions[("workoutsessions")]
    end

    Auth & Dash & Logger & History & Analytics -->|"HTTPS + Bearer JWT"| Guard
    Guard --> Routes
    Routes --> PREngine & BodyEngine
    Routes --> Users & Sessions
```

---

## Project Structure

```text
ironlog/
├── client/                          # React 19 + Vite + Tailwind CSS v4 frontend (Vercel)
│   ├── src/
│   │   ├── components/              # Layout, BodyProfileModal, ExercisePickerModal, PRCelebrationModal
│   │   ├── context/                 # AuthContext (JWT + units + body profile), ActiveWorkoutContext
│   │   ├── data/                    # 50+ exercise catalog & Push/Pull/Legs/Upper starter templates
│   │   ├── lib/                     # Fetch API client (VITE_API_URL) & client body metrics helpers
│   │   └── pages/                   # AuthPage, DashboardPage, WorkoutLoggerPage, HistoryPage, AnalyticsPage
│   ├── .env.example                 # Frontend environment variable template
│   ├── vercel.json                  # Vercel SPA client-side routing rewrite configuration
│   └── vite.config.js               # Vite config with /api local dev proxy
├── server/                          # Express + Mongoose REST API (Render)
│   ├── src/
│   │   ├── config/                  # MongoDB connection manager & local dev persistence helper
│   │   ├── middleware/              # JWT authentication & token signing
│   │   ├── models/                  # User (height, weightHistory) & WorkoutSession schemas
│   │   ├── routes/                  # authRoutes, workoutRoutes, analyticsRoutes
│   │   └── utils/                   # prCalculator (Epley 1RM & PRs) & bodyMetrics (BMI, METs, ×BW tiers)
│   ├── tests/                       # Node test runner unit, CORS & security redaction test suite
│   └── .env.example                 # Sanitized backend environment variable template
├── render.yaml                      # Secret-free Render Blueprint specification
└── package.json                     # Root workspace scripts (concurrently dev, build, test)
```

---

## REST API Reference

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | No | Service & database connectivity health check |
| `POST` | `/api/auth/register` | No | Register user with name, email, password, unit, height & weight |
| `POST` | `/api/auth/login` | No | Authenticate user and return signed 14-day JWT |
| `GET` | `/api/auth/me` | JWT | Hydrate current authenticated athlete profile |
| `PATCH` | `/api/auth/preferences` | JWT | Update unit (`kg`/`lbs`), height, or log new body weight check-in |
| `GET` | `/api/workouts` | JWT | List user workouts (supports `?q=` search and `?muscleGroup=` filter) |
| `POST` | `/api/workouts/last-performance` | JWT | Batch fetch most recent sets & all-time bests for exercises |
| `POST` | `/api/workouts` | JWT | Save workout session, compute volume/calories, and tag new PRs |
| `PUT` | `/api/workouts/:id` | JWT | Edit an existing workout session and recalculate metrics |
| `DELETE` | `/api/workouts/:id` | JWT | Delete a workout session |
| `GET` | `/api/analytics/overview` | JWT | Aggregated KPIs, BMI/macro targets, volume charts, progression & `×BW` PRs |

---

## Environment Variables

> **Security Note**: Never commit `.env` files or real credentials to version control. Use `.env.example` templates as reference and configure production secrets exclusively in your cloud provider's encrypted environment settings.

### Backend (`server/.env`)

| Variable | Required | Example / Description |
| :--- | :---: | :--- |
| `PORT` | Optional | `5000` (Render sets `PORT` automatically in production) |
| `NODE_ENV` | Recommended | `development` locally, `production` on Render |
| `MONGODB_URI` | **Required** | `mongodb+srv://<db_user>:<db_password>@<cluster>.mongodb.net/ironlog?retryWrites=true&w=majority` |
| `JWT_SECRET` | **Required** | Long random cryptographic secret string (32+ characters) |
| `CORS_ORIGIN` | Optional | Comma-separated allowed frontend origin(s), e.g. `https://ironlog.vercel.app` |

### Frontend (`client/.env`)

| Variable | Required | Example / Description |
| :--- | :---: | :--- |
| `VITE_API_URL` | Production | Leave empty in local dev; set to your Render backend URL on Vercel (e.g. `https://ironlog.onrender.com`) |

---

## Local Development & Testing

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/saiyam-kat/Ironlog.git
cd Ironlog
npm install
npm run install:all
```

### 2. Configure Environment
Copy `server/.env.example` to `server/.env` and set your `MONGODB_URI` and `JWT_SECRET`:
```bash
cp server/.env.example server/.env
```
*(In local development, if `MONGODB_URI` is set to `mongodb://127.0.0.1:27017/ironlog`, the server can automatically provision a local persistent MongoDB instance in `server/.mongodb-data`.)*

### 3. Run Backend & Frontend Concurrently
```bash
npm run dev
```
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000/api/health`

### 4. Run Automated Tests & Production Build
```bash
npm test
npm run build
```

---

## Cloud Deployment Guide (Render + Vercel)

1. **Backend on Render (`ironlog`)**:
   - Create a new **Web Service** connected to this repository.
   - Set **Name**: `ironlog`, **Root Directory**: `server`, **Build Command**: `npm install`, **Start Command**: `npm start`.
   - Add Environment Variables: `NODE_ENV=production`, `MONGODB_URI` (your MongoDB Atlas URI), and `JWT_SECRET` (random secret).
2. **Frontend on Vercel (`ironlog`)**:
   - Import this repository as a new Vercel Project named **`ironlog`**.
   - Set **Framework Preset**: `Vite` and **Root Directory**: `client`.
   - Add Environment Variable: `VITE_API_URL=https://<your-render-service>.onrender.com`.
   - Deploy, then set `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app` on Render.
