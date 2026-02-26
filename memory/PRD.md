# B2B Intellica - Product Requirements Document

## 🎯 Overview
B2B Intellica is an enterprise-grade Federated Business Intelligence (BI) and Sales Technology platform designed for Sri Lankan manufacturing companies. It enables businesses to analyze sales performance, forecast demand, and make data-driven decisions while maintaining complete data privacy through federated learning concepts.

## ✅ What's Been Implemented (Phase 1 - Feb 2026)

### 1. Landing Page
- [x] Hero section with ML model showcase (Prophet, ARIMA, Apriori, T-Test)
- [x] Trust bullets (Privacy, Multi-tenant, ZKP)
- [x] Feature cards for all ML capabilities
- [x] Stats section
- [x] How it Works section
- [x] CTA section
- [x] Footer

### 2. Authentication Portal
- [x] Login tab with ZKP authentication
- [x] Signup tab with workspace creation
- [x] Recovery tab with OTP (simulated)
- [x] Private key download (not displayed on screen, download only)
- [x] Language selector (EN/SI/TA)
- [x] Registration Number as primary key for tenant isolation

### 3. Network Hub
- [x] Welcome banner
- [x] Quick action cards (Common Hub, My Dashboard, Settings)
- [x] Workspace card with company details
- [x] Enter Dashboard button

### 4. Common Hub (Industry Insights)
- [x] Industry KPI cards
- [x] Industry sales trend chart
- [x] Global demand forecast chart
- [x] Top regions chart
- [x] Top categories chart
- [x] Platform health status
- [x] Announcements

### 5. Tenant Dashboard Shell
- [x] Collapsible sidebar with navigation
- [x] Company info in sidebar
- [x] Top bar with language selector and user menu
- [x] Correct sidebar order:
  1. Overview
  2. Data Upload
  3. Training & Forecasting
  4. Drill-down Analytics
  5. Combo Engine
  6. KPI & A/B Testing
  7. Reports
  8. Federated Hub
  9. Activity Log
  10. Settings

### 6. Overview Page
- [x] KPI cards (Total Sales, Growth, Top Region, Top Product, Forecast Accuracy, Data Quality)
- [x] Monthly sales trend chart
- [x] Regional sales chart with drill-down links
- [x] Brand sales cards
- [x] Quick action cards for ML features

### 7. Data Upload Page
- [x] Drag & drop file upload (CSV/Excel)
- [x] 300MB max file size
- [x] Data quality validation
- [x] Required columns display
- [x] Upload result with quality metrics
- [x] Expected columns: Zone, Dealcode, DebCode, Debname, Region, Brand, Itemcode, ItemName, Year, Month, Sales_Qty, Returns_Q, Net_Sales_Qty

### 8. Training & Forecasting Page
- [x] Model cards (Prophet, ARIMA, Exponential Smoothing, Naive Baseline)
- [x] Auto-analyze dataset button
- [x] Model recommendation with reasons
- [x] Training configuration with forecast periods slider
- [x] Model comparison table with MAE, MAPE
- [x] Forecast predictions table
- [x] CSV download

### 9. Drill-down Analytics Page
- [x] Search filter
- [x] Region, Brand, Zone, Year filters
- [x] Paginated data table
- [x] CSV and PDF download

### 10. Combo Engine Page
- [x] Algorithm selector (Apriori/FP-Growth)
- [x] Min Support and Confidence sliders
- [x] Association rules table
- [x] Top bundles cards
- [x] CSV download

### 11. KPI & A/B Testing Page
- [x] Group A and Group B selectors
- [x] Metric selector (Net Sales Qty, Sales Qty, Returns)
- [x] T-Test results (t-statistic, p-value)
- [x] Cohen's d effect size
- [x] Interpretation text
- [x] Download results

### 12. Reports Page
- [x] Generate tab with PDF, CSV, Excel download
- [x] Scheduled tab with create schedule form
- [x] Schedule list with enable/disable toggle

### 13. Federated Hub Page
- [x] Local model status
- [x] Global model status
- [x] Join federated round button
- [x] How it works explanation
- [x] Privacy notice

### 14. Activity Log Page
- [x] Action type filter
- [x] Timeline with icons
- [x] Pagination

### 15. Settings Page
- [x] Profile tab (name, email, role, registration no)
- [x] Language tab (EN/SI/TA)
- [x] Security tab
- [x] Users tab (admin only)

## 🔐 Security Features
- Tenant isolation via Registration Number (primary key)
- Users can ONLY access their own company's dashboard
- ZKP authentication (simulated)
- Private key download-only (not displayed)
- OTP recovery to registered email only

## 🤖 ML Models Implemented
1. **Forecasting**
   - Prophet (Facebook) - for seasonal data
   - ARIMA - for trend data
   - Exponential Smoothing - recent-weighted
   - Naive Baseline - comparison
   
2. **Association Rules**
   - Apriori - standard
   - FP-Growth - ultra-fast
   
3. **Statistical Testing**
   - T-Test (Independent Samples)
   - Cohen's d (Effect Size)

## 📊 Dataset Schema
| Column | Type | Description |
|--------|------|-------------|
| Zone | Text | Geographic zone |
| Dealcode | Code | Dealer code |
| DebCode | Code | Debit code |
| Debname | Text | Dealer name |
| Region | Text | Sales region |
| Brand | Text | Product brand |
| Itemcode | Code | Item code |
| ItemName | Text | Item name |
| Year | Number | Year |
| Month | Number | Month |
| Sales_Qty | Number | Sales quantity |
| Returns_Q | Number | Returns quantity |
| Net_Sales_Qty | Number | Net sales (Sales - Returns) |

## 🌐 Languages Supported
- English (en)
- Sinhala (si) - සිංහල
- Tamil (ta) - தமிழ்

## 🏗️ Architecture
```
Frontend: React + shadcn/ui + Tailwind CSS
Backend: FastAPI + Motor (async MongoDB)
Database: MongoDB
Scheduler: APScheduler
ML: Prophet, statsmodels, mlxtend, scipy
```

## 📁 Key Files
- `/app/backend/server.py` - Single-file backend with all APIs
- `/app/frontend/src/App.js` - Main router
- `/app/frontend/src/pages/AuthPortal.jsx` - Authentication
- `/app/frontend/src/pages/TenantDashboard.jsx` - Dashboard shell
- `/app/frontend/src/pages/tenant/*.jsx` - Feature pages

## 🔄 Simulated Features (for demo)
- ZKP Authentication (real would use snarkjs/circom)
- Federated Learning (real would use PySyft/Flower)
- OTP delivery (just logged to console)

## 📝 Next Steps (User to Inform)
- User will provide additional changes after reviewing current implementation
- Potential enhancements based on user feedback
