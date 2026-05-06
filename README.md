# CleanRoute AI

**Intelligent Platform for Smart Urban Waste Monitoring and Route Optimization**

A full-stack web platform that enables citizens to report sanitation issues, monitors waste bin fill levels in real-time, generates optimized collection routes, and provides an analytics dashboard for municipal authorities.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite, Leaflet/OSM, Recharts |
| Backend | Node.js + Express, JWT Auth, Socket.IO |
| Database | MongoDB + Mongoose |
| Route Engine | Python + Google OR-Tools (CVRP) |
| Distance Matrix | OSRM (OpenStreetMap) |

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- Python 3.10+ (for route engine)

### 1. Install Dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install

# Route Engine
cd ../route-engine
pip install -r requirements.txt
```

### 2. Configure Environment

Copy `.env.example` to `.env` and update values. The defaults work for local dev.

### 3. Seed Database

```bash
cd server
npm run seed
```

Default credentials:
- **Admin:** admin@cleanroute.ai / admin123
- **Operator:** operator.north@cleanroute.ai / operator123
- **Citizen:** citizen@cleanroute.ai / citizen123

### 4. Start Services

```bash
# Terminal 1: Backend
cd server && npm run dev

# Terminal 2: Frontend
cd client && npm run dev

# Terminal 3: Route Engine (optional)
cd route-engine && python app.py
```

Open http://localhost:3000

## Deployment

### Backend API on Render

- Root directory: `server`
- Build command: `npm ci`
- Start command: `npm start`
- Required env vars: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `ROUTE_ENGINE_URL`
- Optional env vars: `OSRM_URL`, `UPLOAD_DIR`, `MAX_FILE_SIZE`

The repository includes `render.yaml` for a Render Blueprint with the Node API and Python route engine services.

### Route Engine on Render

- Root directory: `route-engine`
- Build command: `pip install -r requirements.txt`
- Start command: `gunicorn app:app --bind 0.0.0.0:$PORT --workers 1 --timeout 120`
- Health check: `/health`

### Frontend on Vercel

- Root directory: `client`
- Build command: `npm run build`
- Output directory: `dist`
- Required env var: `VITE_API_ORIGIN=<deployed backend API origin>`

Use `.env.production.example` and `client/.env.production.example` as deployment checklists.

## Project Structure

```
CleanRoute AI/
├── client/          # React frontend
├── server/          # Node.js API server
├── route-engine/    # Python CVRP solver
├── R&D/             # Research documents
└── docker-compose.yml
```

## Features

- 🗑️ Real-time bin monitoring with color-coded map
- 📝 Citizen report submission with photos & geolocation
- 🚛 AI-powered route optimization (OR-Tools CVRP)
- 📊 Admin dashboard with KPIs and analytics charts
- 🔔 Real-time notifications (Socket.IO)
- 🔐 JWT authentication with role-based access control
- 📈 Fill-level trends, report analytics, heatmap data
