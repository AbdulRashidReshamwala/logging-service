# LogStream Frontend

High-performance log viewer and analytics dashboard.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables:
```bash
cp .env.example .env
# Edit .env with your Firebase and API configurations
```

3. Start development server:
```bash
npm run dev
```

## Environment Variables

Create a `.env` file with:

```env
# API Configuration
VITE_API_URL=http://localhost:3000

# Firebase Configuration
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

# Optional: Domain restriction
VITE_ALLOWED_DOMAIN=reclaimprotocol.org
```

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Deployment

### Firebase Hosting

1. Build the application:
```bash
npm run build
```

2. Deploy to Firebase:
```bash
firebase deploy --only hosting
```

### Static Hosting

The `dist` folder can be deployed to any static hosting service (Netlify, Vercel, etc.)

## Features

- 🔍 Advanced log filtering and search
- 📊 Real-time log streaming
- 🎨 Dark/Light theme support
- 🔐 Firebase Authentication
- 📱 Responsive design
- ⚡ High-performance virtualized scrolling