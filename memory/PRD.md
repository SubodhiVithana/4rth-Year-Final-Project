# B2B Intellica - Product Requirements Document

## Overview
B2B Intellica is a Federated Business Intelligence (BI) platform for manufacturers with ML-powered analytics, privacy-preserving features, and comprehensive reporting.

## Version: 3.4.0 - Bug Fixes Applied

## Latest Updates (Mar 4, 2026)

### Bug Fixes Applied
1. ✅ **ComboEngine Share Modal** - Now shows all companies across platform (not just same tenant)
2. ✅ **Cross-Company Messaging** - Messages are now received by recipients from different companies
3. ✅ **KPI PDF Download** - Fixed undefined variable error
4. ✅ **Save Bundle Feature** - Added ability to save bundles for later sharing

### P0 Final Verification Complete
All critical features verified:
- ✅ Authentication flow (ZKP login)
- ✅ OTP Recovery with Resend button (60s cooldown)
- ✅ Notification system (cross-company messaging)
- ✅ Data Upload (hybrid system: direct <50MB, chunked >50MB)
- ✅ All UI components functional

---

## Complete Feature List

### Authentication & Security
| Feature | Status |
|---------|--------|
| ZKP Login Simulation | Working |
| PDF Credential Download | Working |
| Email OTPs (Resend + SMTP) | Working |
| OTP Resend with Cooldown | Working |
| 6-Hour Token Expiry | Working |
| Auto Registration Lookup | Working |

### Data Management
| Feature | Status |
|---------|--------|
| Standard File Upload (<50MB) | Working |
| Chunked Upload (20MB chunks, >50MB) | Working |
| Resume Upload | Working |
| Data Quality Analysis | Working |
| Sri Lanka GeoJSON Map | Working |

### Machine Learning
| Feature | Status |
|---------|--------|
| Prophet Forecasting | Working |
| ARIMA Forecasting | Working |
| Exponential Smoothing | Working |
| XGBoost Forecasting | Working |
| RandomForest Forecasting | Working |
| LSTM Forecasting | Simulated |
| Combo Engine (Apriori) | Working |
| A/B Testing (T-Test) | Working |

### Reports & Export (6 Types)
| Report Type | Chart Type | Content |
|-------------|------------|---------|
| Sales Performance | Column-Line | Target vs Achievement |
| Regional Analysis | Pie + Bar | Area distribution |
| Brand Performance | Rose/Donut | Market share |
| Dealer Analysis | Horizontal Bar | Top dealers + Pareto |
| Executive Summary | Area | KPIs + Recommendations |
| Forecast Report | Line | ML predictions |

### Notifications & Messaging
| Feature | Status |
|---------|--------|
| Cross-company messaging | Working |
| Bundle data sharing | Working |
| Differential privacy option | Working |
| Message inbox/sent/bin | Working |
| Select All recipients | Working |

### Hidden Features (Code Preserved)
| Feature | Status |
|---------|--------|
| Drill-Down Analytics | Hidden |
| Federated Hub | Hidden |

---

## Test Credentials

| Field | Value |
|-------|-------|
| Email | vithanasubodhi@gmail.com |
| Registration | REG001 |
| Private Key | password123 |
| Company | Lanka Manufacturing |

---

## Technical Architecture

### Frontend
- React + Vite
- Tailwind CSS
- shadcn/ui components
- ECharts for visualizations
- Axios for API calls

### Backend
- FastAPI (async)
- Motor (MongoDB async driver)
- PyJWT for authentication
- aiofiles for async file I/O
- Resend API for emails

### Database
- MongoDB (b2b_intellica)
- Collections: tenants, users, sales_data, notifications, etc.

---

## Key API Endpoints

### Authentication
- `POST /api/auth/challenge` - Get ZKP challenge
- `POST /api/auth/verify` - Verify proof, get JWT
- `POST /api/auth/recover/send-otp` - Send/Resend recovery OTP
- `POST /api/auth/recover/verify-otp` - Verify OTP, get new key

### Data Upload
- `POST /api/tenant/{id}/upload` - Direct upload (<50MB)
- `POST /api/tenant/{id}/upload/init` - Initialize chunked upload
- `POST /api/tenant/{id}/upload/chunk/{upload_id}/{index}` - Upload chunk
- `POST /api/tenant/{id}/upload/complete` - Complete upload

### Notifications
- `GET /api/tenant/{id}/all-companies` - List all companies
- `POST /api/tenant/{id}/notifications/send` - Send message
- `GET /api/tenant/{id}/notifications` - Get inbox

---

## Local Setup

```bash
# Backend
cd backend
pip install -r requirements.txt
python server.py

# Frontend
cd frontend
npm install
npm run dev
```

---

*Last Updated: March 4, 2026*
*Version: 3.3.0*
