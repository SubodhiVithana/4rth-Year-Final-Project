# B2B Intellica - Product Requirements Document

## Overview
B2B Intellica is a Federated Business Intelligence (BI) platform for Sri Lankan manufacturers with ML-powered analytics.

## ✅ Phase 1 Complete - Core Data Features
| Feature | Status |
|---------|--------|
| Data Upload (CSV/Excel) | ✅ Working |
| Data Visualization (KPIs, Charts) | ✅ Working |
| Sri Lanka Map (ECharts) | ✅ Working |

## ✅ Phase 2 Complete - ML Features
| Feature | Status | API Endpoint |
|---------|--------|--------------|
| Auto Model Selection | ✅ Working | POST `/api/tenant/{id}/ml/analyze-dataset` |
| Prophet/ARIMA Forecasting | ✅ Working | POST `/api/tenant/{id}/ml/train` |
| Combo Engine (Apriori/FP-Growth) | ✅ Working | POST `/api/tenant/{id}/combo-engine/analyze` |
| A/B Testing (T-Test/Cohen's d) | ✅ Working | POST `/api/tenant/{id}/ab-test` |

## ✅ Phase 3 Complete - Reports & Export
| Feature | Status | API Endpoint |
|---------|--------|--------------|
| Generate Reports | ✅ Working | POST `/api/tenant/{id}/reports/generate` |
| PDF Download | ✅ Working | GET `/api/tenant/{id}/reports/download/pdf` |
| CSV Download | ✅ Working | GET `/api/tenant/{id}/reports/download/csv` |
| Excel Download | ✅ Working | GET `/api/tenant/{id}/reports/download/excel` |
| Scheduled Reports | ✅ Working | GET/POST/DELETE `/api/tenant/{id}/reports/scheduled` |

## Backend API Test Results

### ML Features
```
1. ML Analyze Dataset:
   - data_points: 8
   - trend: positive (slope: 76.12)
   - recommended_model: ARIMA
   - recommendation_reasons: [...explanations]

2. ML Train (Forecasting):
   - model_used: ARIMA
   - forecasts: 6 months of predictions
   - metrics: {"mape": 13.13}

3. Combo Engine (Apriori):
   - algorithm: apriori
   - transactions_analyzed: 41
   - unique_products: 3
   - rules: [...association rules]

4. A/B Testing (Maliban vs CBL):
   - group_a: {mean: 1542.19, std: 272.10}
   - group_b: {mean: 2337.14, std: 390.42}
   - p_value: 0.000018
   - significant: true
   - cohens_d: 2.3888
   - effect_size: large
```

### Reports
```
1. Generate Report: ✅ Returns summary with totals
2. PDF Download: ✅ Returns application/pdf
3. CSV Download: ✅ Returns text/csv
4. Excel Download: ✅ Returns application/vnd.openxmlformats
5. Scheduled Reports: ✅ CRUD operations working
```

## Frontend Pages Verified
- ✅ Training & Forecasting - Shows 4 ML models, Analyze/Train workflow
- ✅ Combo Engine - Algorithm selection, min support/confidence sliders
- ✅ KPI & A/B Testing - Group comparison with T-Test & Cohen's d
- ✅ Reports - PDF/CSV/Excel download buttons, scheduled tab

## Test Credentials
- **Email:** phase1test@example.com
- **Registration No:** REG20260226893440
- **Private Key:** 9fdc43874a6c73bc785995bb983db0db6c9c4490041c169dde6c7782b08fcef6
- **Tenant ID:** dbbefc7b-a7f3-4ea7-86e0-d4593b115a18

## Next: Phase 4 - Advanced Features (Optional)
- [ ] Federated Learning simulation
- [ ] Activity Logging enhancements
- [ ] Settings & Preferences
- [ ] Email notifications for scheduled reports

## Bug Fix Applied
- Fixed numpy boolean serialization issue in A/B Testing endpoint (changed `p_value < 0.05` to `bool(p_value < 0.05)` for MongoDB compatibility)

## Tech Stack
- **Frontend:** React 18, Vite 6, Tailwind CSS, ECharts 5
- **Backend:** FastAPI, Motor, Pydantic
- **Database:** MongoDB (Atlas compatible)
- **ML:** statsmodels (ARIMA), mlxtend (Apriori/FP-Growth), scipy (T-Test)
