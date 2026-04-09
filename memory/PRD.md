# B2B Intellica - Product Requirements Document

## Overview
B2B Intellica is a Federated Business Intelligence (BI) platform for manufacturers with ML-powered analytics, privacy-preserving features, and comprehensive reporting.

## Version: 4.2.1 - VIVA READY (Settings Page Fixed + Full i18n Support)

## Latest Updates (Apr 9, 2026)

### Settings Page Fix (Apr 9, 2026) ✅
| Issue | Root Cause | Fix Applied | Status |
|-------|------------|-------------|--------|
| Settings.jsx blank/crash | Missing `t` function in useI18n() destructuring | Added `t` to const destructuring | ✅ FIXED |

All translated pages verified working:
- ✅ Settings.jsx - Profile, Language, Security, Team Members tabs
- ✅ Notifications.jsx - Inbox, Sent, Compose, Bin tabs
- ✅ DataUpload.jsx - Upload tab, Data Quality tab

### Complete Multilingual Support ✅
All pages now support English, Sinhala (සිංහල), and Tamil (தமிழ்):
- ✅ Overview Dashboard
- ✅ Training & Forecasting
- ✅ Combo Engine
- ✅ KPI & A/B Testing
- ✅ Reports
- ✅ Settings
- ✅ Notifications
- ✅ Data Upload

**200+ Translation Keys** covering:
- Dashboard KPIs, charts, metrics
- ML model descriptions and settings
- A/B testing configuration
- Report generation and filtering
- Team settings and profiles
- Message composition and inbox
- File upload and data quality

### Critical Fixes Applied ✅
| Issue | Root Cause | Fix Applied | Status |
|-------|------------|-------------|--------|
| Prophet ML Training Broken | cmdstanpy 1.3.0 incompatible with Prophet | Downgraded to cmdstanpy==1.2.0, stanio==0.3.0 | ✅ FIXED |
| A/B Testing Empty Data | Endpoint using MongoDB instead of local Parquet | Changed to `get_current_dataset()` function | ✅ FIXED |
| Reports Empty/No Content | `generate-advanced` and `download` using db.sales_data | Changed all report endpoints to use local Parquet | ✅ FIXED |
| Combo Engine Bundle Details | Using MongoDB aggregation | Changed to local Parquet dataframe operations | ✅ FIXED |
| Experiments/Forecast Training | Using MongoDB pipeline | Changed to local Parquet grouped aggregation | ✅ FIXED |
| Sample Dealers in Charts | Hardcoded fallback data (Dealer A/B/C) | Removed hardcoded fallbacks, now shows empty if no data | ✅ FIXED |
| Empty PDF Reports | No "no data" message when dataset empty | Added clear "No data available" message in PDF | ✅ FIXED |

### Test Results (Apr 9, 2026)
- **Backend Tests:** 8/8 PASSED (100%)
- Prophet Training: ✅ Working
- ARIMA Training: ✅ Working  
- ML Analyze Dataset: ✅ Working
- Filters Endpoint: ✅ Returns real data from local dataset
- Reports Preview: ✅ Returns real dealers (no sample data)
- Reports PDF Generation: ✅ All 6 report types create valid PDFs
- A/B Testing: ✅ Returns statistical results

### Important Note for LOCAL Development
The application reads data from a LOCAL Parquet file (`backend/data/current_dataset.parquet`). 
If you see different products or empty data on your local machine:
1. Make sure you have uploaded your dataset via the Data Upload page
2. The data you see in dropdowns (brands, dealers, regions) comes from YOUR uploaded dataset
3. Different datasets will show different products - this is expected behavior

## All Systems Verified ✅
| System | Status | Last Verified |
|--------|--------|---------------|
| Authentication (ZKP) | ✅ FIXED | Apr 9, 2026 |
| Data Upload (Local Parquet) | ✅ FIXED | Apr 9, 2026 |
| Dashboard & KPIs | ✅ Working | Apr 9, 2026 |
| Messaging System | ✅ Working | Mar 5, 2026 |
| Reports & PDF | ✅ FIXED | Apr 9, 2026 |
| ML Forecasting (Prophet/ARIMA) | ✅ FIXED | Apr 9, 2026 |
| A/B Testing | ✅ FIXED | Apr 9, 2026 |
| Combo Engine | ✅ Working | Apr 9, 2026 |

### PERMANENT FIXES APPLIED (Session 2)

#### 1. Authentication Fix
- **Problem:** Test users had incorrect public key causing "Invalid proof" errors
- **Solution:** Seed function now ALWAYS updates public key on startup (not just creates if missing)
- **Result:** Login with `password123` now works reliably after every restart

#### 2. Data Upload Fix
- **Problem:** "Missing chunk 0" error due to chunks being deleted before merge
- **Solutions Applied:**
  - Dynamic upload directory selection (tries /app/uploads → ~/.b2b_intellica_uploads → ./uploads → /tmp)
  - Added `os.fsync()` to force chunk writes to disk
  - Added chunk verification endpoint before completing upload
  - Better error messages showing exactly which chunks are missing
  - Directory writability checks before upload starts

### Upload Optimization Features
| Feature | Setting |
|---------|---------|
| Chunked Upload | 5MB chunks |
| Parallelization | 6 concurrent streams |
| Storage | Persistent (auto-detected) |
| Resumable | localStorage |
| Auto-Retry | Enabled |
| Chunk Verification | Before merge |

### Critical Fixes Applied
- **Auth Fix:** Seed function now ALWAYS updates public key (ensures password123 works)
- **Upload Fix:** Multiple fallback directories + fsync + verification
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
- MongoDB (b2b_intellica) - **Metadata only**
- Collections: tenants, users, notifications, etc.
- **RAW DATA:** Stored locally at `/backend/data/current_dataset.parquet` (Privacy-Preserving Design)

---

## Data Architecture (Privacy-Preserving)

**IMPORTANT:** Raw sales data is NEVER stored in MongoDB. This is intentional for privacy.

| Data Type | Storage Location | Purpose |
|-----------|------------------|---------|
| User/Tenant Metadata | MongoDB Atlas | Authentication, company info |
| Notifications | MongoDB Atlas | Cross-company messaging |
| Raw Sales Data | Local Parquet File | All analytics (45,146 records) |
| Upload Metadata | MongoDB Atlas | Track upload history |

**Data Flow:**
1. User uploads CSV/Excel → Saved to `backend/data/current_dataset.parquet`
2. All analytics endpoints read from local Parquet file
3. MongoDB only stores lightweight metadata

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

*Last Updated: April 9, 2026*
*Version: 4.2.1*
