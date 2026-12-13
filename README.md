# IronLog — Gym Session & Exercise Tracker

A full-stack **React + Express + MongoDB Atlas** web application for logging gym workout sessions, tracking sets, reps, and weights live during training, automatically detecting **Personal Records (PRs)**, and visualizing strength & volume progression.

## Features

- **JWT Email & Password Authentication** (`bcryptjs` + `jsonwebtoken`) with persistent `KG` / `LBS` unit preference
- **Dynamic Live Gym Session Logger**:
  - Add from **50+ categorized gym exercises** or create any **custom exercise** on the fly
  - Inline **"Previous Session"** weight × reps reference (tap to autofill!) and all-time PR banner per exercise
  - Fast set table with Warmup (`W`) tags, `±` weight steppers, one-tap `+ Add Set` cloning, live session stopwatch, and between-set **Rest Countdown Timer**
  - Automatic `localStorage` draft backup so refreshing mid-workout never loses a single set
- **Automatic Personal Record (PR) Engine**:
  - Evaluates every working set for **Max Weight**, **Estimated 1RM (Epley)**, and **Single-Set Volume** PRs, celebrating unlocked trophies immediately after finishing a session
- **Workout Logbook & Analytics**:
  - Searchable & muscle-group-filterable workout history with **Repeat Session**, **Edit**, and **Delete**
  - Interactive **Recharts** visualizations for Session/Weekly Volume, Exercise Strength Progression curves, Muscle Group Split, and All-Time PR Leaderboard

---

## Quick Start

### 1. Configure MongoDB Atlas

Open `server/.env` and replace `MONGODB_URI` with your **MongoDB Atlas** connection string:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<your_user>:<your_password>@<your_cluster>.mongodb.net/ironlog?retryWrites=true&w=majority
JWT_SECRET=ironlog_dev_jwt_secret_key_2026_secure
```

> Make sure your IP address (or `0.0.0.0/0` for development) is allowed under **Network Access** in MongoDB Atlas.

### 2. Start Backend & Frontend Together

From the project root (`d:\Saiyam\Projects\Gym record`):

```bash
npm run dev
```

- **Frontend UI**: http://localhost:5173
- **Backend API**: http://localhost:5000/api/health

### 3. Run Tests & Production Build

```bash
npm test
npm run build
```
