# B2B Intellica - Product Requirements Document

## Original Problem Statement
B2B Intellica is a full-stack, enterprise-style Federated Business Intelligence (BI) and Sales Technology platform designed for manufacturing companies to analyze sales performance, forecast demand, and make data-driven decisions without sharing raw data.

## Architecture
- **Frontend**: React + shadcn/ui + Tailwind CSS + ECharts
- **Backend**: FastAPI + Motor (MongoDB async) + APScheduler
- **Database**: MongoDB with shared collections + tenant_id isolation
- **Authentication**: Simulated Zero-Knowledge Proof (ZKP) with challenge-response
- **Forecasting**: Simulated Federated Learning with local/global models
- **Scheduler**: APScheduler for scheduled report generation

## User Personas
1. **Manufacturing Company Admin**: Creates workspace, manages users, uploads sales data
2. **Business Analyst**: Views dashboards, runs drill-down analytics, generates reports
3. **Data Scientist**: Runs local training, participates in federated rounds

## What's Been Implemented (January 19, 2026)

### Backend APIs
- ✅ Auth: /signup, /challenge, /verify, /recover/send-otp, /verify-otp
- ✅ Common: /industry-trends, /global-forecast, /top-categories, /top-regions, /platform-health, /announcements
- ✅ Tenant: /overview, /sales/details, /upload, /data-quality, /forecast, /train, /federate
- ✅ Reports: /generate, /download/pdf, /download/excel
- ✅ Activity: /activity log with filters
- ✅ Settings: /users, /user/profile
- ✅ **NEW** Scheduled Reports: /schedules (CRUD), /schedules/{id}/history
- ✅ **NEW** Data Quality Auto-Fix: /data-quality/auto-fix

### Frontend Pages
- ✅ Landing Page (hero, features, demo video placeholder)
- ✅ Login Page (ZKP challenge-response)
- ✅ Signup Page (tenant + admin + keypair generation)
- ✅ Recovery Page (OTP-based key recovery)
- ✅ Common Dashboard (aggregated metrics)
- ✅ Tenant Selector
- ✅ Tenant Dashboard Shell with navigation
- ✅ Overview (KPIs + Date Picker + **GeoJSON Map** + Region Cards toggle)
- ✅ Drill-down Analytics (filterable data table)
- ✅ Upload & Data Quality (with **Auto-Fix tab**)
- ✅ Forecasting (local vs global model comparison)
- ✅ Reports (generate + download + scheduled reports with APScheduler)
- ✅ Activity Log (audit trail)
- ✅ Settings (profile, language, security, users)

### New Features Added (Update 4)

#### 1. GeoJSON Map for Sri Lanka
- Interactive ECharts geo map with all 9 provinces
- Color-coded by sales volume (visual map)
- Click-to-drill-down functionality
- Toggle between Map view and Cards view
- Fullscreen mode support
- Quick stats for top 3 regions
- Files: `/app/frontend/src/components/GeoMapSriLanka.jsx`, `/app/frontend/public/sri-lanka-provinces.geojson`

#### 2. APScheduler for Scheduled Jobs (Production Ready)
- Backend integration with APScheduler (AsyncIOScheduler)
- Supports daily/weekly/monthly scheduling
- Jobs persist in MongoDB and reload on startup
- CronTrigger-based execution
- CRUD APIs for schedule management
- Schedule history tracking
- Files: Updated `/app/backend/server.py`

#### 3. Data Quality Auto-Fix
- 4 fix types: Fill Missing, Remove Duplicates, Trim Whitespace, Standardize Dates
- Multi-select fix options with visual feedback
- Run all selected fixes at once
- Quick action buttons for individual fixes
- Fix results with success/failure status
- Auto-recalculate quality score after fixes
- "Auto-Fix This Issue" button in recommendations

## Components Created
- `/app/frontend/src/components/DateRangePicker.jsx`
- `/app/frontend/src/components/RegionMap.jsx`
- `/app/frontend/src/components/GeoMapSriLanka.jsx`

## Notes for Research/Viva
- "ZKP is simulated with challenge-response; production would use snarkjs/circom"
- "Federated learning is simulated; production would use PySyft/Flower"
- "GeoJSON boundaries are simplified; production would use official boundaries"
- "APScheduler is production-ready; jobs run at 6 AM by default"

## All Features Completed ✅
- [x] Core authentication flow (ZKP)
- [x] Multi-tenant data isolation
- [x] Dashboard with KPIs and charts
- [x] Date range picker
- [x] Region-based drill-down (Cards + GeoJSON Map)
- [x] Data upload and validation
- [x] Detailed data quality metrics
- [x] Smart recommendations
- [x] Data quality auto-fix
- [x] Scheduled report generation (APScheduler)
- [x] Report download (PDF/Excel)
- [x] Activity audit logs
- [x] Multilingual support (en/si/ta)
