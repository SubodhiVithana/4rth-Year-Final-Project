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
- ✅ Recovery Page (OTP-based key recovery)
- ✅ Common Dashboard (aggregated metrics)
- ✅ Tenant Selector
- ✅ Tenant Dashboard Shell with navigation
- ✅ Overview (KPIs + clickable charts)
- ✅ Drill-down Analytics (filterable data table)
- ✅ Upload & Data Quality
- ✅ Forecasting (local vs global model comparison)
- ✅ Reports (generate + download)
- ✅ Activity Log (audit trail)
- ✅ Settings (profile, language, security, users)

## Prioritized Backlog

### P0 (Critical - Done)
- [x] Core authentication flow
- [x] Multi-tenant data isolation
- [x] Basic dashboard functionality
- [x] Data upload and validation

### P1 (High Priority)
- [ ] Real email OTP delivery (currently shows OTP in response for demo)
- [ ] Role-based access control refinement
- [ ] Data export with custom date ranges
- [ ] Dashboard date range picker

### P2 (Medium Priority)
- [ ] Advanced drill-down with map visualization
- [ ] Scheduled report generation
- [ ] Email notifications
- [ ] Team collaboration features

### P3 (Nice to Have)
- [ ] Mobile responsive improvements
- [ ] Dark/light theme toggle
- [ ] Custom dashboard widgets
- [ ] Integration with real ML models

## Next Tasks
1. Add real email service for OTP delivery
2. Implement date range picker for dashboard filtering
3. Add more detailed data quality metrics
4. Enhance chart interactivity
