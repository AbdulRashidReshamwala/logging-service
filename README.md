# LogStream

High-performance logging service with ClickHouse backend and React frontend.

## Project Structure

```
logging-service/
├── backend/          # Node.js Express API with ClickHouse
└── frontend/         # React frontend with Vite
```

## Quick Start

### 1. Install Dependencies

```bash
# Backend
cd backend && npm install

# Frontend  
cd frontend && npm install
```

### 2. Setup Environment Variables

**Backend** (backend/.env):
```env
CLICKHOUSE_HOST=localhost
CLICKHOUSE_PORT=8123
CLICKHOUSE_DATABASE=logs
CLICKHOUSE_USERNAME=default
CLICKHOUSE_PASSWORD=
```

**Frontend** (frontend/.env):
```env
VITE_API_URL=http://localhost:3000
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
```

### 3. Start Development Servers

```bash
# Terminal 1: Backend (port 3000)
cd backend && npm run dev

# Terminal 2: Frontend (port 5173)
cd frontend && npm run dev
```

## Deployment

### Backend (AWS Elastic Beanstalk)
```bash
cd backend
npm run build
eb init
eb create production
eb deploy
```

### Frontend (Firebase Hosting)
```bash
cd frontend
npm run build
firebase deploy --only hosting
```

## Features

- 🚀 **High Performance**: ClickHouse for fast log analytics
- 🔍 **Advanced Search**: Filter by session, time range, log level
- 🔐 **Authentication**: Firebase Auth with Google Sign-in
- 📊 **Real-time**: Live log streaming and updates
- 🎨 **Modern UI**: React with Tailwind CSS
- 📱 **Responsive**: Works on desktop and mobile

## Architecture

- **Backend**: Node.js + Express + ClickHouse + Firebase Admin
- **Frontend**: React + TypeScript + Vite + Tailwind CSS
- **Authentication**: Firebase Auth
- **Database**: ClickHouse for log storage and analytics
- **Caching**: In-memory caching (Redis removed for simplicity)

## Development

Each package (backend/frontend) is independent with its own:
- package.json and dependencies
- Environment variables (.env files)
- Build and deployment scripts
- TypeScript configuration

This allows for independent development, testing, and deployment of each component.