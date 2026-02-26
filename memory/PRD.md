# B2B Intellica - Product Requirements Document

## Overview
B2B Intellica is a Federated Business Intelligence (BI) and Sales Technology platform designed for Sri Lankan manufacturing companies.

## What's Been Implemented ✅

### Authentication
- [x] Simulated Zero-Knowledge Proof (ZKP) for login
- [x] Tenant isolation - users can only access their company's data
- [x] Auto-generated registration numbers during signup
- [x] Registration number auto-lookup from email (read-only)
- [x] OTP-based key recovery

### Dashboard Pages
- [x] Landing Page with company branding
- [x] Auth Portal (Login/Signup/Recovery tabs)
- [x] Network Hub (tenant selector)
- [x] Common Hub (aggregated industry data)
- [x] Tenant Dashboard with correct sidebar order

### Machine Learning
- [x] Prophet forecasting
- [x] ARIMA forecasting
- [x] Exponential Smoothing
- [x] Auto model selection with reasoning
- [x] Apriori/FP-Growth association rules
- [x] T-Test/Cohen's d statistical analysis

### Features
- [x] Data Upload (CSV/Excel)
- [x] PDF/CSV/Excel downloads
- [x] Sri Lanka GeoJSON map (ECharts)
- [x] Multi-language support

### Local Setup Fixes (Dec 2025)
- [x] Removed `emergentintegrations` from requirements.txt
- [x] Fixed numpy version (1.26.4 stable)
- [x] Replaced `craco` with `react-app-rewired` (Node.js v24 compatible)
- [x] Created `.env` and `.env.local` files
- [x] Added `config-overrides.js` for @ alias support
- [x] Updated README with troubleshooting guide

## Tech Stack
- **Frontend**: React 18, react-app-rewired, Tailwind CSS, shadcn/ui, ECharts 5
- **Backend**: FastAPI, Motor (async MongoDB), Pydantic
- **Database**: MongoDB Atlas (free tier compatible)
- **ML**: Prophet, statsmodels, mlxtend, scipy

## Files Modified for Local Setup
- `/app/backend/requirements.txt` - Removed emergentintegrations, fixed numpy
- `/app/frontend/package.json` - Changed to react-app-rewired
- `/app/frontend/config-overrides.js` - Created for @ alias
- `/app/backend/.env` - Created with placeholder
- `/app/frontend/.env.local` - Created with localhost config
- `/app/README.md` - Complete setup & troubleshooting guide

## Test Credentials
- Email: john@testmfg.com
- Registration No: REG20260226319458

## Backlog
- [ ] ML model tuning options UI
- [ ] Real email for OTPs
- [ ] Large file chunking
