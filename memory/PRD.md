# B2B Intellica - Product Requirements Document

## Overview
B2B Intellica is a Federated Business Intelligence (BI) and Sales Technology platform designed for Sri Lankan manufacturing companies. It provides privacy-preserving analytics using simulated Zero-Knowledge Proofs (ZKP) and Federated Learning.

## Original Problem Statement
Create a production-ready, multi-tenant BI platform with:
- Strict tenant data isolation
- ZKP-based authentication
- ML-powered forecasting (Prophet, ARIMA, Exponential Smoothing)
- Association Rule Mining (Apriori, FP-Growth)
- Statistical Testing (T-Test, Cohen's d)
- Interactive GeoJSON map for Sri Lanka provinces
- PDF/CSV/Excel report downloads

## Core Requirements

### Authentication
- [x] Simulated Zero-Knowledge Proof (ZKP) for login
- [x] Tenant isolation - users can only access their company's data
- [x] Auto-generated registration numbers during signup
- [x] Registration number auto-lookup from email (read-only)
- [x] OTP-based key recovery (simulated email)

### Dashboard Pages
- [x] Landing Page with company branding
- [x] Auth Portal (Login/Signup/Recovery tabs)
- [x] Network Hub (tenant selector)
- [x] Common Hub (aggregated industry data)
- [x] Tenant Dashboard with sidebar:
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

### Machine Learning
- [x] Prophet forecasting
- [x] ARIMA forecasting
- [x] Exponential Smoothing
- [x] Auto model selection with reasoning
- [x] Apriori association rules
- [x] FP-Growth association rules
- [x] T-Test statistical analysis
- [x] Cohen's d effect size

### Features
- [x] Data Upload (CSV/Excel, up to 300MB)
- [x] PDF/CSV/Excel download options
- [x] Sri Lanka GeoJSON map (ECharts)
- [x] Multi-language support (English, Sinhala, Tamil)
- [x] Activity logging
- [x] Scheduled reports

## What's Been Implemented

### December 2025
- Complete application rebuild with new architecture
- ZKP-based authentication flow
- Registration number auto-lookup endpoint (/api/auth/lookup-regno)
- Fixed SHA256 implementation in frontend to match backend
- ECharts GeoJSON map integration for Sri Lanka provinces
- ML model recommendation system with analysis
- PDF/CSV/Excel report generation
- Tenant isolation enforcement

## Tech Stack
- **Frontend**: React, React Router, Tailwind CSS, shadcn/ui, ECharts
- **Backend**: FastAPI, Motor (async MongoDB), Pydantic
- **Database**: MongoDB
- **ML**: Prophet, statsmodels (ARIMA), mlxtend (Apriori/FP-Growth), scipy

## API Endpoints

### Authentication
- POST /api/auth/signup - Create tenant and admin user
- POST /api/auth/challenge - Get ZKP challenge
- POST /api/auth/verify - Verify proof and get JWT
- POST /api/auth/lookup-regno - Auto-lookup registration number by email
- POST /api/auth/recover/send-otp - Send recovery OTP
- POST /api/auth/recover/verify-otp - Verify OTP and get new key

### Tenant
- GET /api/tenant/{id}/overview - Dashboard KPIs
- POST /api/tenant/{id}/upload - Upload sales data
- GET /api/tenant/{id}/data-quality - Data quality metrics
- GET /api/tenant/{id}/filters - Filter options

### ML
- POST /api/tenant/{id}/ml/analyze-dataset - Analyze and recommend model
- POST /api/tenant/{id}/ml/train - Train and generate forecasts
- POST /api/tenant/{id}/combo-engine/analyze - Find product bundles
- POST /api/tenant/{id}/ab-test - Run statistical tests

### Reports
- POST /api/tenant/{id}/reports/generate - Generate report
- GET /api/tenant/{id}/reports/download/{format} - Download PDF/CSV/Excel

## Test Credentials
- Email: john@testmfg.com
- Registration No: REG20260226319458
- Private Key: d04699e97a2ab2e7034e6cbbb34c5821e5e0f7f4e3c2d1a0b9c8d7e6f5a4b3c2d1

## Backlog / Future Tasks
- [ ] ML model tuning options UI
- [ ] Real email sending for OTPs
- [ ] File chunking for large uploads
- [ ] Enhanced federated learning simulation
- [ ] Performance optimization for large datasets
