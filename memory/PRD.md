# B2B Intellica - Product Requirements Document

## Original Problem Statement
B2B Intellica is a full-stack, enterprise-style Federated Business Intelligence (BI) and Sales Technology platform designed for manufacturing companies to analyze sales performance, forecast demand, and make data-driven decisions without sharing raw data.

## Architecture
- **Frontend**: React + shadcn/ui + Tailwind CSS + ECharts
- **Backend**: FastAPI + Motor (MongoDB async)
- **Database**: MongoDB with shared collections + tenant_id isolation
- **Authentication**: Simulated Zero-Knowledge Proof (ZKP) with challenge-response
- **Forecasting**: Simulated Federated Learning with local/global models

## User Personas
1. **Manufacturing Company Admin**: Creates workspace, manages users, uploads sales data
2. **Business Analyst**: Views dashboards, runs drill-down analytics, generates reports
3. **Data Scientist**: Runs local training, participates in federated rounds

## Core Requirements
- Multi-tenant architecture with data isolation
- ZKP-based authentication (no password storage)
- Common dashboard with aggregated industry insights
- Tenant-specific dashboard with KPIs and drill-down analytics
- Data upload with quality validation
- Local and federated forecasting models
- Report generation (PDF/Excel)
- Activity audit logs
- Multilingual support (English/Sinhala/Tamil)

## What's Been Implemented (January 18, 2026)

### Backend APIs
- ✅ Auth: /signup, /challenge, /verify, /recover/send-otp, /verify-otp
- ✅ Common: /industry-trends, /global-forecast, /top-categories, /top-regions, /platform-health, /announcements
- ✅ Tenant: /overview, /sales/details, /upload, /data-quality, /forecast, /train, /federate
- ✅ Reports: /generate, /download/pdf, /download/excel
- ✅ Activity: /activity log with filters
- ✅ Settings: /users, /user/profile

### Frontend Pages
- ✅ Landing Page (hero, features, demo video placeholder)
- ✅ Login Page (ZKP challenge-response)
- ✅ Signup Page (tenant + admin + keypair generation)
- ✅ Recovery Page (OTP-based key recovery - simulated for demo)
- ✅ Common Dashboard (aggregated metrics)
- ✅ Tenant Selector
- ✅ Tenant Dashboard Shell with navigation
- ✅ Overview (KPIs + clickable charts + DATE RANGE PICKER + REGION MAP)
- ✅ Drill-down Analytics (filterable data table)
- ✅ Upload & Data Quality (with DETAILED METRICS & RECOMMENDATIONS)
- ✅ Forecasting (local vs global model comparison)
- ✅ Reports (generate + download + SCHEDULED REPORTS)
- ✅ Activity Log (audit trail)
- ✅ Settings (profile, language, security, users)

### New Features Added (Update 3)
- ✅ **Detailed Data Quality Metrics**: 
  - Completeness, Uniqueness, Consistency, Timeliness scores
  - Color-coded status indicators (good/warning/bad)
  - Tabbed interface: Upload | Quality Metrics | Recommendations
  
- ✅ **AI-Powered Recommendations**:
  - Smart suggestions based on data quality issues
  - Priority levels (critical/high/medium/low)
  - Actionable fixes with accordion UI
  
- ✅ **Scheduled Report Generation**:
  - Create scheduled reports (daily/weekly/monthly)
  - Toggle enable/disable schedules
  - Format selection (PDF/Excel)
  - Email delivery option (simulated)
  - Report history tracking
  
- ✅ **Upload History**: Recent uploads with quality scores

## Notes for Research/Viva
- "In production, email OTP would use SendGrid/Resend"
- "In production, regional map would use GeoJSON with ECharts"
- "ZKP is simulated with challenge-response; production would use snarkjs/circom"
- "Federated learning is simulated; production would use PySyft/Flower"
- "Scheduled reports are simulated; production would use APScheduler/Celery"

## Components Created
- `/app/frontend/src/components/DateRangePicker.jsx`
- `/app/frontend/src/components/RegionMap.jsx`

## Prioritized Backlog

### P0 (Critical - Done)
- [x] Core authentication flow
- [x] Multi-tenant data isolation
- [x] Basic dashboard functionality
- [x] Data upload and validation
- [x] Date range picker
- [x] Region-based drill-down
- [x] Detailed data quality metrics
- [x] Smart recommendations
- [x] Scheduled report generation

### P1 (High Priority - For Future)
- [ ] Real email OTP delivery (production only)
- [ ] GeoJSON map visualization
- [ ] Real scheduled job execution (APScheduler)

### P2 (Medium Priority)
- [ ] Data quality auto-fix suggestions
- [ ] Custom dashboard widgets
- [ ] Team collaboration features

### P3 (Nice to Have)
- [ ] Mobile responsive improvements
- [ ] Dark/light theme toggle
- [ ] Integration with real ML models
