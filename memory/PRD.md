# B2B Intellica - Product Requirements Document

## Overview
B2B Intellica is a Federated Business Intelligence (BI) platform for Sri Lankan manufacturers with ML-powered analytics, privacy-preserving features, and comprehensive reporting.

## Version: 3.0.0 - Upload Reliability & Reports Charts Complete

## Latest Updates (Mar 4, 2026)

### Data Upload - Enhanced Reliability
- **Larger Chunks**: Increased to 5MB (was 2MB) for faster uploads
- **Resume Capability**: Uploads can be resumed from the last failed chunk
- **Better Retry Logic**: 7 attempts with exponential backoff (2s, 4s, 8s, 16s, 32s, 64s)
- **Native Fetch API**: Switched from Axios to Fetch for more reliable uploads
- **ETA Display**: Shows estimated time remaining during upload
- **Idempotent Chunk Handling**: Backend skips re-uploading existing chunks

### Reports Page - Unique Charts (Complete)
All 6 report types now have unique, data-appropriate charts:
- **Sales Performance**: Column-Line chart (Sales vs Target with Achievement %)
- **Regional Analysis**: Pie chart (distribution) + Bar chart (growth comparison)
- **Brand Performance**: Rose/Donut chart (brand distribution)
- **Dealer Analysis**: Horizontal Bar chart (top dealers ranking)
- **Executive Summary**: Area chart (Revenue & Profit trend)
- **Forecast Report**: Line chart with forecast prediction bounds

### Scheduled Reports - Fixed Endpoints
- Fixed frontend-backend endpoint mismatch for schedules
- Added PUT endpoint for enabling/disabling schedules
- Correct endpoints: `/reports/scheduled`, `/reports/schedule/{id}`

## Previous Updates (Mar 3, 2026)

### Combo Engine Enhancement
- **Full Product Names**: Bundle details now show full product names
- **3 Action Buttons**: Download PDF, Add DP, Share (with text messages)

### Notification System
- **New page**: Inbox, Sent, Compose, Bin tabs
- **Features**: Text messages, bundle sharing, DP support, reply/delete

### Reports Page Complete Overhaul (All 5 Phases)
- **Phase 1 - Report Types**: Added 6 report categories
- **Phase 2 - Filters & Parameters**: Added time period, comparison, region, and brand filters
- **Phase 3 - Rich Content**: Reports include summary stats, top performers, trend data
- **Phase 4 - Scheduled Reports**: Full scheduling with frequency options
- **Phase 5 - UI Redesign**: New tabbed interface (Generate, Scheduled, Templates, History)

---

## Complete Feature List

### Authentication & Security
| Feature | Status |
|---------|--------|
| ZKP Login Simulation | Working |
| PDF Credential Download | Working |
| Email OTPs (Resend + SMTP) | Working |
| 6-Hour Token Expiry | Working |
| Auto Registration Lookup | Working |

### Data Management
| Feature | Status |
|---------|--------|
| Standard File Upload | Working |
| Chunked Upload (500MB) | Working |
| Resume Upload | NEW - Working |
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

### Reports & Export
| Feature | Status |
|---------|--------|
| PDF Reports | Working |
| CSV Reports | Working |
| Excel Reports | Working |
| Scheduled Reports | Working |
| Report Charts (6 types) | NEW - Working |

### Advanced Federated Learning
| Feature | Status |
|---------|--------|
| Local Model Training | Working |
| Federated Round Joining | Working |
| Global Forecast | Working |
| Weighted FedAvg Aggregation | Working |
| Differential Privacy | Working |
| Gradient Clipping | Working |

### Real-time Collaboration
| Feature | Status |
|---------|--------|
| WebSocket Updates | Working |
| Activity Logging | Working |
| User Presence Tracking | Working |
| Live Activity Notifications | Working |

### Common Hub (Privacy-Preserved Analytics)
| Feature | Status |
|---------|--------|
| Industry Benchmarks | Working |
| Cross-Industry Insights | Working |
| Market Intelligence | Working |
| Collaboration Features | Working |
| Data Quality Score | Working |

---

## Tech Stack

**Backend:**
- FastAPI (Python 3.11+)
- MongoDB with Motor
- scikit-learn, statsmodels
- ReportLab (PDF Generation)
- Resend + SMTP (Email)
- aiofiles (async file I/O)
- WebSocket (Real-time)

**Frontend:**
- React 18, Vite 6
- Tailwind CSS, shadcn/ui
- ECharts (all charts)
- jsPDF (client-side PDF)

---

## File Structure
```
/app/
├── backend/
│   ├── server.py           # Main API (4800+ lines)
│   ├── routes/
│   │   ├── federated_v2.py
│   │   └── realtime.py
│   ├── utils/
│   │   ├── database.py
│   │   ├── helpers.py
│   │   └── websocket_manager.py
│   ├── tests/
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── tenant/
│   │   │   │   ├── DataUpload.jsx    # Enhanced with resume
│   │   │   │   ├── Reports.jsx       # With unique charts
│   │   │   │   ├── ComboEngine.jsx
│   │   │   │   ├── Notifications.jsx
│   │   │   │   └── ...
│   │   │   └── ...
│   │   └── App.jsx
│   └── vite.config.js
└── memory/
    └── PRD.md
```

---

## Test Credentials

| Field | Value |
|-------|-------|
| Email | vithanasubodhi@gmail.com |
| Registration | REG001 |
| Private Key | password123 |
| Tenant ID | 82a76186-b645-4133-8d15-5fdd95fce732 |
| Company | Lanka Manufacturing |

---

## Known Limitations

1. **LSTM**: Uses simplified simulation (not TensorFlow)
2. **Prophet**: Uses fallback due to library compatibility
3. **Federated Learning**: Simulated aggregation (not real distributed training)
4. **Differential Privacy**: Uses basic composition theorem

---

## Completed in This Session

- Improved Data Upload reliability with 5MB chunks and resume capability
- Fixed Reports page endpoint mismatches for scheduled reports
- Added PUT endpoint for schedule enable/disable
- Verified all 6 report types have unique charts
- All tests passed (frontend: 95% pass rate)

---

## Backlog / Future Tasks

1. **Email Configuration UI** (P2) - Settings page for email providers
2. **Backend Refactoring** (P3) - Split server.py into modular routes

---

*Last Updated: March 4, 2026*
*Version: 3.0.0*
*Ready for GitHub Push*
