# B2B Intellica - Federated Business Intelligence Platform

A privacy-preserving BI platform for Sri Lankan manufacturers with ML-powered analytics, federated learning, and comprehensive reporting.

## 🚀 Quick Start (Local Development)

### Step 1: Setup Backend
```bash
cd backend

# Rename .env.example to .env (already configured!)
mv .env.example .env

# Install dependencies
pip install -r requirements.txt

# Run backend
uvicorn server:app --port 8001 --reload
```

### Step 2: Setup Frontend
```bash
cd frontend

# Rename .env.example to .env (already configured!)
mv .env.example .env

# Install dependencies
npm install

# Run frontend
npm run dev
```

### Step 3: Open Browser
Go to: `http://localhost:5173`

---

## 🔐 Demo Login Credentials

| Field | Value |
|-------|-------|
| **Email** | `demo@b2bintellica.com` |
| **Registration No** | `DEMO001` (auto-fills when you click 🔍) |
| **Private Key** | `demo123456789` |

### Login Steps:
1. Go to **Login** tab
2. Enter email: `demo@b2bintellica.com`
3. Click the **🔍 search icon** next to email
4. Click **"Prove Identity"**
5. Enter private key: `demo123456789`
6. Click **"Prove Identity"** in the modal

---

## ✨ Features

- **Zero-Knowledge Proof Authentication** - Secure login without storing passwords
- **Machine Learning Forecasting** - Prophet, ARIMA, XGBoost, RandomForest
- **Federated Learning** - Privacy-preserving collaborative ML
- **Common Hub** - Industry benchmarks and insights
- **Reports** - PDF, CSV, Excel export
- **Real-time Collaboration** - WebSocket updates

---

## 📁 Project Structure

```
b2b-intellica/
├── backend/
│   ├── server.py          # FastAPI application
│   ├── routes/            # API routes
│   ├── requirements.txt   # Python dependencies
│   └── .env.example       # Environment config (rename to .env)
├── frontend/
│   ├── src/               # React application
│   ├── package.json       # Node dependencies
│   └── .env.example       # Environment config (rename to .env)
└── README.md
```

---

## 🛠️ Tech Stack

**Backend:** FastAPI, MongoDB, scikit-learn, statsmodels, ReportLab  
**Frontend:** React 18, Vite, Tailwind CSS, shadcn/ui, ECharts

---

*Version: 2.2.0 | Last Updated: February 2026*
