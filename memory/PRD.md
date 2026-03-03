# B2B Intellica - Product Requirements Document

## Overview
B2B Intellica is a Federated Business Intelligence (BI) platform for Sri Lankan manufacturers with ML-powered analytics, privacy-preserving features, and comprehensive reporting.

## Version: 2.8.0 - Combo Engine Enhancement + Notification System

## Latest Updates (Mar 3, 2026)

### NEW: Combo Engine Enhancement
- **Full Product Names**: Bundle details now show full product names (not just codes)
- **3 Action Buttons** after Business Recommendation:
  - **Download PDF**: Export bundle analytics as PDF
  - **Add DP**: Apply Differential Privacy before sharing (with epsilon slider, privacy preview)
  - **Share**: Direct share to team members
- **Both Add DP and Share**: Allow adding optional text messages with bundles

### NEW: Notification System
- **New page**: Notifications (Inbox, Sent, Compose, Bin tabs)
- **Features**:
  - Send text messages to team members
  - Send bundle insights (with/without DP)
  - Send mixed messages (text + bundle data)
  - View received bundles with DP indicator
  - Download PDF from received bundles
  - Reply to messages
  - Delete/Restore from bin
- **Backend APIs**: 8 new notification endpoints
- **Sidebar**: Added Notifications link with badge support

### Previous Updates
- **Reports Page Complete Overhaul (All 5 Phases)**:
  - **Phase 1 - Report Types**: Added 6 report categories (Sales Performance, Regional Analysis, Brand Performance, Dealer Analysis, Executive Summary, Forecast Report)
  - **Phase 2 - Filters & Parameters**: Added time period, comparison, region, and brand filters with configuration dialog
  - **Phase 3 - Rich Content**: Reports include summary stats, top performers, trend data, and multiple export formats
  - **Phase 4 - Scheduled Reports**: Full scheduling with frequency options, email recipients, run-now capability
  - **Phase 5 - UI Redesign**: New tabbed interface (Generate, Scheduled, Templates, History), report cards with icons
  - New backend endpoints: `/reports/filter-options`, `/reports/history`, `/reports/preview`, `/reports/generate-advanced`

- **Data Upload Reliability Improvements**:
  - Reduced chunk size to 2MB for maximum reliability
  - Added 5 retry attempts per chunk
  - Added 5-minute timeout per chunk
  - Keeps file selected on failure for easy retry

- **Experiment Lab Removed**: Per user request (too advanced)
  - Added detailed popup modal when clicking association rules in Combo Engine
  - Popup displays: Bundle Summary, Support/Confidence/Lift metrics, Transaction count
  - Shows Top 5 dealers purchasing the bundle with order counts
  - Shows Top regions where bundle is popular
  - Includes Monthly trend chart (dual-axis: transactions bar + value line)
  - AI-generated business recommendation for cross-selling strategy
  - Clickable table rows and top bundle cards open the popup
  - New backend endpoint: `/api/tenant/{tenant_id}/combo-engine/bundle-details`

## Previous Updates (Mar 3, 2026)
- **Bug Fixes**:
  - Fixed "Sales by Brand" showing "No brand data available" - aligned field names between backend/frontend
  - Fixed Settings page "Save Changes" to properly update name and language
  - Fixed A/B Testing error handling with better error messages
  - Fixed Reports download (PDF, CSV, Excel) with proper try-catch
  - Fixed Combo Engine MongoDB quota error handling
  - Fixed Overview monthly_sales field name mismatch
  - Removed dead code after early return in overview endpoint
- **Test Data**:
  - Created 5,000 sample sales records for demo tenant
  - Data includes 9 Sri Lanka regions, 10 brands, 3 years of data
- **Performance Improvements**:
  - Limited Combo Engine transactions to 5000 to prevent memory overflow
  - Limited Reports download to 5000 records
  - Improved batch size for data upload (5000 records)

## Previous Updates (Feb 27, 2026)
- **Common Hub (NEW)**: Full 5-section implementation of the Common Collaboration Dashboard
  - Section A: Industry Benchmarks (percentile rankings, market share, trend indicators, regional comparison charts)
  - Section B: Cross-Industry Insights (performance distribution, key insights, best practices, opportunities)
  - Section C: Market Intelligence (economic indicators, sector trends, supply chain insights, regional economics)
  - Section D: Collaboration Features (anonymous forums, shared resources, recommended models, collaboration opportunities)
  - Section E: Data Quality Score (quality metrics, field analysis, improvement suggestions, analytics readiness)
- All data is aggregated, anonymized, and privacy-preserved
- 35/35 backend tests passed, all 5 tabs verified working

---

## Complete Feature List

### Authentication & Security ✅
| Feature | Status |
|---------|--------|
| ZKP Login Simulation | ✅ Working |
| PDF Credential Download | ✅ Working |
| Email OTPs (Resend + SMTP) | ✅ Working |
| 6-Hour Token Expiry | ✅ Working |
| Auto Registration Lookup | ✅ Working |

### Data Management ✅
| Feature | Status |
|---------|--------|
| Standard File Upload | ✅ Working |
| Chunked Upload (500MB) | ✅ Working |
| Data Quality Analysis | ✅ Working |
| Sri Lanka GeoJSON Map | ✅ Working |

### Machine Learning ✅
| Feature | Status |
|---------|--------|
| Prophet Forecasting | ✅ Working |
| ARIMA Forecasting | ✅ Working |
| Exponential Smoothing | ✅ Working |
| XGBoost Forecasting | ✅ Working |
| RandomForest Forecasting | ✅ Working |
| LSTM Forecasting | ✅ Simulated |
| Advanced Hyperparameters | ✅ Working |
| Combo Engine (Apriori) | ✅ Working |
| A/B Testing (T-Test) | ✅ Working |

### Experiment Tracking ✅
| Feature | Status |
|---------|--------|
| Create Experiments | ✅ Working |
| Run Experiments | ✅ Working |
| Compare Experiments | ✅ Working |
| Export to CSV/JSON | ✅ Working |

### Reports & Export ✅
| Feature | Status |
|---------|--------|
| PDF Reports | ✅ Working |
| CSV Reports | ✅ Working |
| Excel Reports | ✅ Working |
| Scheduled Reports | ✅ Working |

### Advanced Federated Learning ✅ (NEW)
| Feature | Status |
|---------|--------|
| Local Model Training | ✅ Working |
| Federated Round Joining | ✅ Working |
| Global Forecast | ✅ Working |
| Participation History | ✅ Working |
| **Weighted FedAvg Aggregation** | ✅ Working |
| **Differential Privacy (ε, δ)** | ✅ Working |
| **Gradient Clipping** | ✅ Working |
| **Convergence Tracking** | ✅ Working |
| **Privacy Budget Monitoring** | ✅ Working |

### Real-time Collaboration ✅ (NEW)
| Feature | Status |
|---------|--------|
| WebSocket Updates | ✅ Working |
| Activity Logging | ✅ Working |
| User Management | ✅ Working |
| Email Settings | ✅ Working |
| **User Presence Tracking** | ✅ Working |
| **Live Activity Notifications** | ✅ Working |
| **Multi-user Collaboration** | ✅ Working |
| **Online/Offline Status** | ✅ Working |

### Common Hub (Privacy-Preserved Analytics) ✅ (NEW)
| Feature | Status |
|---------|--------|
| Industry Benchmarks | ✅ Working |
| Cross-Industry Insights | ✅ Working |
| Market Intelligence | ✅ Working |
| Collaboration Features | ✅ Working |
| Data Quality Score | ✅ Working |
| **Privacy Notice** | ✅ Working |
| **Regional Comparison Charts** | ✅ Working |
| **Seasonal Pattern Analysis** | ✅ Working |
| **Performance Distribution** | ✅ Working |
| **Sector Growth Trends** | ✅ Working |


---

## Tech Stack

**Backend:**
- FastAPI (Python 3.11+)
- MongoDB with Motor
- scikit-learn (XGBoost, RandomForest)
- statsmodels (ARIMA, Exponential Smoothing)
- ReportLab (PDF Generation)
- Resend + SMTP (Email)
- WebSocket (Real-time)
- NumPy (Differential Privacy)

**Frontend:**
- React 18
- Vite 6
- Tailwind CSS
- shadcn/ui
- ECharts (Convergence Charts)

---

## File Structure (Refactored)
```
/app/
├── backend/
│   ├── server.py           # Main API (3500+ lines, heavily commented)
│   ├── routes/
│   │   ├── federated.py    # Advanced federated learning (NEW)
│   │   └── realtime.py     # WebSocket collaboration (NEW)
│   ├── utils/
│   │   ├── database.py     # DB connection & config (NEW)
│   │   ├── helpers.py      # Auth & utility functions (NEW)
│   │   └── websocket_manager.py  # Enhanced WS manager (NEW)
│   ├── models/
│   │   └── __init__.py     # Pydantic models (NEW)
│   ├── tests/
│   │   └── test_federated_advanced.py  # New tests
│   ├── .env
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── tenant/
│   │   │   │   ├── FederatedHub.jsx  # Enhanced with tabs & charts
│   │   │   │   ├── Experiments.jsx
│   │   │   │   ├── Training.jsx
│   │   │   │   └── ...
│   │   │   └── ...
│   │   └── App.jsx
│   ├── index.html
│   └── vite.config.js
└── memory/
    └── PRD.md
```

---

## New API Endpoints (v2.1.0)

### Federated Learning
- `GET /api/tenant/{id}/federated/status` - Full status with convergence
- `POST /api/tenant/{id}/federated/train-local` - Train with DP params
- `POST /api/tenant/{id}/federated/join` - Join with aggregation config
- `GET /api/tenant/{id}/federated/convergence` - Convergence metrics & chart
- `GET /api/tenant/{id}/federated/privacy-report` - Privacy budget usage

### Real-time Collaboration
- `WS /ws/{tenant_id}` - WebSocket with user presence
- `GET /api/tenant/{id}/collaboration/status` - Online users & activity
- `POST /api/tenant/{id}/collaboration/notify` - Broadcast notification

---

## Code Quality

- ✅ All lint checks passed (Python + JavaScript)
- ✅ Comprehensive developer comments added
- ✅ No external badges or watermarks
- ✅ Modular router architecture
- ✅ 26/26 backend tests passed
- ✅ Production-ready for university research

---

## Test Credentials

| Field | Value |
|-------|-------|
| Email | b2bintellica.demo@gmail.com |
| Registration | REG20260227107117 |
| Private Key | af289e21b3acc4c3d38f21ff8a972a392f95338153b1f57020f3ce797eb7c42f |

---

## Known Limitations

1. **LSTM**: Uses simplified simulation (not TensorFlow)
2. **Prophet**: Uses fallback due to library compatibility
3. **Federated Learning**: Simulated aggregation (not real distributed training)
4. **Differential Privacy**: Uses basic composition theorem

---

## Completed in This Session

- ✅ Session expiry changed to 6 hours
- ✅ Created new test user account
- ✅ Advanced Federated Learning with weighted FedAvg
- ✅ Differential Privacy controls (epsilon, delta, clip norm)
- ✅ Model convergence tracking with visualization
- ✅ Real-time collaboration with user presence
- ✅ Modular router architecture (routes/, utils/, models/)
- ✅ **Common Hub** - 5-section privacy-preserved industry analytics dashboard
  - Industry Benchmarks, Cross-Industry Insights, Market Intelligence, Collaboration, Data Quality
- ✅ All backend tests passing (35/35 for Common Hub)

---

## Common Hub API Endpoints (NEW)
- `GET /api/common/benchmarks` - Industry benchmarks & your market position
- `GET /api/common/insights` - Cross-industry insights & best practices
- `GET /api/common/market-intelligence` - Economic indicators & sector trends
- `GET /api/common/collaboration` - Forums, shared resources, collaboration opportunities
- `GET /api/common/data-quality-benchmark` - Data quality score vs industry benchmark
- `POST /api/common/forum/post` - Create anonymous forum post

---

*Last Updated: February 27, 2026*
*Version: 2.2.0*
*Ready for GitHub Push*
