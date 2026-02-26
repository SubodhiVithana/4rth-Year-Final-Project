# B2B Intellica - Product Requirements Document

## Overview
B2B Intellica is a Federated Business Intelligence (BI) platform for Sri Lankan manufacturers with ML-powered analytics.

## ✅ Phase 1 Complete (Dec 2025)

### 1. Data Upload
- [x] CSV/Excel file upload with validation
- [x] File size support (up to 300MB)
- [x] Column detection and preview
- [x] Data quality scoring (completeness, accuracy)
- [x] 20 test records uploaded successfully

### 2. Data Visualization  
- [x] KPI cards (Total Sales, Growth, Top Region, Top Product, Forecast Accuracy, Data Quality)
- [x] Monthly Sales Bar Chart
- [x] Regional Performance breakdown
- [x] Real-time data refresh

### 3. Sri Lanka Map (ECharts)
- [x] Interactive province map using GeoJSON
- [x] Color-coded regions based on sales data
- [x] Click-to-drilldown functionality
- [x] Province labels (Northern, Eastern, Central, Western, Southern)

### Backend APIs Tested ✅
- POST `/api/auth/signup` - Create tenant
- POST `/api/auth/challenge` - Get ZKP challenge
- POST `/api/auth/verify` - Verify proof and login
- POST `/api/auth/lookup-regno` - Auto-lookup registration
- POST `/api/tenant/{id}/upload` - Upload CSV data (100% quality score)
- GET `/api/tenant/{id}/overview` - Dashboard KPIs with real data

### Test Results
| Feature | Status |
|---------|--------|
| Signup | ✅ Working |
| Login (ZKP) | ✅ Working |
| Email Lookup | ✅ Working |
| Data Upload | ✅ 20 records, 100% quality |
| Overview Dashboard | ✅ All KPIs displayed |
| Sri Lanka Map | ✅ Interactive with provinces |
| Regional Performance | ✅ 5 regions with sales data |

### Test Credentials
- **Email:** phase1test@example.com
- **Registration No:** REG20260226893440
- **Private Key:** 9fdc43874a6c73bc785995bb983db0db6c9c4490041c169dde6c7782b08fcef6
- **Tenant ID:** dbbefc7b-a7f3-4ea7-86e0-d4593b115a18

## Next: Phase 2 - ML Features
- [ ] Auto Model Selection
- [ ] Prophet Forecasting
- [ ] ARIMA Forecasting  
- [ ] Combo Engine (Apriori/FP-Growth)
- [ ] A/B Testing (T-Test/Cohen's d)

## Tech Stack
- **Frontend:** React 18, Vite 6, Tailwind CSS, ECharts 5
- **Backend:** FastAPI, Motor, Pydantic
- **Database:** MongoDB (Atlas compatible)
- **ML:** Prophet, statsmodels, mlxtend, scipy
