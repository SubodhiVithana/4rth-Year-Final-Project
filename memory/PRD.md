# B2B Intellica - Product Requirements Document

## Overview
B2B Intellica is a Federated BI platform for Sri Lankan manufacturers.

## What's Been Implemented ✅

### Authentication
- [x] Simulated Zero-Knowledge Proof (ZKP) login
- [x] Tenant isolation
- [x] Auto-generated registration numbers
- [x] Registration number auto-lookup from email

### Features
- [x] Data Upload (CSV/Excel)
- [x] ML Forecasting (Prophet, ARIMA, Exponential Smoothing)
- [x] Combo Engine (Apriori, FP-Growth)
- [x] PDF/CSV/Excel downloads
- [x] Sri Lanka GeoJSON map (ECharts)

### Local Setup Fixes (Dec 2025)
- [x] **Migrated from Create React App to Vite** - Node.js v24 compatible!
- [x] Removed `emergentintegrations` from requirements.txt
- [x] Fixed numpy version (1.26.4 stable)
- [x] Created `.env` files for both backend and frontend
- [x] Renamed config files to .cjs for ES modules compatibility
- [x] Renamed lib files to .jsx

## Tech Stack
- **Frontend**: React 18, **Vite 6**, Tailwind CSS, shadcn/ui, ECharts 5
- **Backend**: FastAPI, Motor (async MongoDB), Pydantic
- **Database**: MongoDB Atlas
- **ML**: Prophet, statsmodels, mlxtend, scipy

## Files Modified for Local Setup
- `/app/frontend/package.json` - Changed to Vite
- `/app/frontend/vite.config.js` - Created Vite config
- `/app/frontend/index.html` - Moved to root for Vite
- `/app/frontend/postcss.config.cjs` - Renamed for ES modules
- `/app/frontend/tailwind.config.cjs` - Renamed for ES modules
- `/app/frontend/src/index.jsx` - Renamed from .js
- `/app/frontend/src/App.jsx` - Renamed from .js
- `/app/frontend/src/lib/*.jsx` - Renamed from .js
- `/app/frontend/.env` - Uses VITE_ prefix
- `/app/backend/requirements.txt` - Removed emergentintegrations, fixed numpy
- `/app/backend/.env` - MongoDB Atlas placeholder
