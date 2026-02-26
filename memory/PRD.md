# B2B Intellica - Product Requirements Document

## Overview
B2B Intellica is a Federated Business Intelligence (BI) platform for Sri Lankan manufacturers with ML-powered analytics, privacy-preserving features, and comprehensive reporting.

## ✅ ALL PHASES COMPLETE

### Phase 1 - Core Data Features ✅
| Feature | Status | API |
|---------|--------|-----|
| Data Upload (CSV/Excel) | ✅ Working | POST `/api/tenant/{id}/upload` |
| Data Visualization (KPIs) | ✅ Working | GET `/api/tenant/{id}/overview` |
| Sri Lanka Map (ECharts) | ✅ Working | Interactive provinces map |

### Phase 2 - ML Features ✅
| Feature | Status | API |
|---------|--------|-----|
| Auto Model Selection | ✅ Working | POST `/api/tenant/{id}/ml/analyze-dataset` |
| Prophet/ARIMA Forecasting | ✅ Working | POST `/api/tenant/{id}/ml/train` |
| Combo Engine (Apriori/FP-Growth) | ✅ Working | POST `/api/tenant/{id}/combo-engine/analyze` |
| A/B Testing (T-Test/Cohen's d) | ✅ Working | POST `/api/tenant/{id}/ab-test` |

### Phase 3 - Reports & Export ✅
| Feature | Status | API |
|---------|--------|-----|
| Generate Reports | ✅ Working | POST `/api/tenant/{id}/reports/generate` |
| PDF Download | ✅ Working | GET `/api/tenant/{id}/reports/download/pdf` |
| CSV Download | ✅ Working | GET `/api/tenant/{id}/reports/download/csv` |
| Excel Download | ✅ Working | GET `/api/tenant/{id}/reports/download/excel` |
| Scheduled Reports | ✅ Working | GET/POST/DELETE `/api/tenant/{id}/reports/schedule` |
| Run Report Now | ✅ Working | POST `/api/tenant/{id}/reports/schedule/{id}/run` |
| Report Run History | ✅ Working | GET `/api/tenant/{id}/reports/schedule/{id}/runs` |

### Phase 4 - Advanced Features ✅
| Feature | Status | API |
|---------|--------|-----|
| Federated Learning Status | ✅ Working | GET `/api/tenant/{id}/federated/status` |
| Join Federated Round | ✅ Working | POST `/api/tenant/{id}/federated/join` |
| Activity Logging | ✅ Working | GET `/api/tenant/{id}/activity` |
| User Management | ✅ Working | GET `/api/tenant/{id}/users` |
| User Profile Update | ✅ Working | PUT `/api/user/profile` |
| Email Notifications | ✅ SIMULATED | Logs to console on report generation |

## API Test Results Summary

### Phase 2 - ML Features
```
1. ML Analyze Dataset:
   - data_points: 8 months
   - trend: positive (slope: 76.12)
   - recommended_model: ARIMA

2. ML Forecasting:
   - model_used: ARIMA
   - forecast_periods: 6 months
   - mape: 13.13%

3. A/B Testing (Maliban vs CBL):
   - p_value: 0.000018
   - significant: true
   - cohens_d: 2.3888 (large effect)
```

### Phase 4 - Advanced Features
```
1. Activity Log:
   - 28 logged activities (uploads, logins, reports, etc.)
   - Pagination support

2. Federated Learning:
   - Joined round successfully
   - Global model: v1.0.0
   - Local model metrics: MAE 0.054, MAPE 6.46%

3. Email Notifications:
   - 📧 EMAIL NOTIFICATION SIMULATED
   - To: phase1test@example.com
   - Subject: B2B Intellica - Scheduled Report Ready
```

## Test Credentials
- **Email:** phase1test@example.com
- **Registration No:** REG20260226893440
- **Private Key:** 9fdc43874a6c73bc785995bb983db0db6c9c4490041c169dde6c7782b08fcef6
- **Tenant ID:** dbbefc7b-a7f3-4ea7-86e0-d4593b115a18

## Tech Stack
- **Frontend:** React 18, Vite 6, Tailwind CSS, ECharts 5, shadcn/ui
- **Backend:** FastAPI, Motor (async MongoDB), Pydantic, APScheduler
- **Database:** MongoDB (Atlas compatible)
- **ML:** statsmodels (ARIMA), mlxtend (Apriori/FP-Growth), scipy (T-Test)

## Files Modified in Phase 4
- `backend/server.py` - Added email notification simulation, run report now endpoint, run history endpoint

## Notes
- Email notifications are SIMULATED (logged to console) - can be replaced with actual email service (SendGrid, SES, etc.)
- Federated Learning is SIMULATED - demonstrates the concept without actual distributed training
- All features have been API tested with curl commands

## Local Setup
See README.md for complete setup instructions with MongoDB Atlas.
