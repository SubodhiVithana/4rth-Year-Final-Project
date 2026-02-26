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

## What's Been Implemented

### December 2025 - Phase 1 Complete ✅

**Authentication:**
- [x] Simulated Zero-Knowledge Proof (ZKP) for login
- [x] Tenant isolation - users can only access their company's data
- [x] Auto-generated registration numbers during signup
- [x] Registration number auto-lookup from email (read-only field)
- [x] OTP-based key recovery (simulated email, logged to console)
- [x] SHA256 implementation fixed to match backend

**Dashboard Pages:**
- [x] Landing Page with company branding
- [x] Auth Portal (Login/Signup/Recovery tabs)
- [x] Network Hub (tenant selector)
- [x] Common Hub (aggregated industry data)
- [x] Tenant Dashboard with correct sidebar order

**Machine Learning:**
- [x] Prophet forecasting
- [x] ARIMA forecasting
- [x] Exponential Smoothing
- [x] Auto model selection with reasoning
- [x] Apriori association rules
- [x] FP-Growth association rules
- [x] T-Test statistical analysis
- [x] Cohen's d effect size

**Features:**
- [x] Data Upload (CSV/Excel, up to 300MB)
- [x] PDF/CSV/Excel download options
- [x] Sri Lanka GeoJSON map (ECharts)
- [x] Multi-language support (English, Sinhala, Tamil)
- [x] Activity logging
- [x] Scheduled reports

**Local Setup Ready:**
- [x] Fixed package.json - React 18, compatible dependencies
- [x] Removed emergentintegrations from requirements.txt
- [x] Created .env.example files for both backend and frontend
- [x] Updated README with Windows/Mac/Linux instructions
- [x] MongoDB Atlas compatible

## Tech Stack
- **Frontend**: React 18, React Router 6, Tailwind CSS, shadcn/ui, ECharts 5
- **Backend**: FastAPI, Motor (async MongoDB), Pydantic
- **Database**: MongoDB (Atlas compatible)
- **ML**: Prophet, statsmodels (ARIMA), mlxtend (Apriori/FP-Growth), scipy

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

## Files Modified for Local Setup
- `/app/backend/requirements.txt` - Removed emergentintegrations
- `/app/frontend/package.json` - Fixed dependency versions
- `/app/backend/.env.example` - Created
- `/app/frontend/.env.example` - Created
- `/app/README.md` - Complete setup instructions
