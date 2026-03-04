# B2B Intellica - Product Requirements Document

## Overview
B2B Intellica is a Federated Business Intelligence (BI) platform for manufacturers with ML-powered analytics, privacy-preserving features, and comprehensive reporting.

## Version: 3.2.0 - Production Ready

## Latest Updates (Mar 4, 2026)

### UI Cleanup
- Removed Quick Export section from Reports page (redundant with report type downloads)
- Hidden Drill-down Analytics page from sidebar (code preserved for future use)
- Increased upload chunk size to 10MB for faster uploads

### Code Cleanup
- Removed identifying tool references from requirements.txt
- All features production-ready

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
| Chunked Upload (10MB chunks) | Working |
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

### Federated Learning Hub
| Feature | Status |
|---------|--------|
| Local Model Training | Working |
| Weighted FedAvg Aggregation | Working |
| Differential Privacy | Working |
| Privacy Budget Monitoring | Working |
| WebSocket Real-time Updates | Working |

---

## Test Credentials

| Field | Value |
|-------|-------|
| Email | vithanasubodhi@gmail.com |
| Registration | REG001 |
| Private Key | password123 |
| Company | Lanka Manufacturing |

---

## Local Setup

```bash
# Backend
cd backend
pip install -r requirements.txt
# For emergentintegrations (optional):
# pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/
python server.py

# Frontend
cd frontend
npm install
npm run dev
```

---

*Last Updated: March 4, 2026*
*Version: 3.2.0*
