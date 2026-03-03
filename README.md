# B2B Intellica - Federated Business Intelligence Platform

A privacy-preserving BI platform for Sri Lankan manufacturers with ML-powered analytics, federated learning, and comprehensive reporting.

## 🚀 Quick Start (Local Development)

### Prerequisites
- Python 3.11+
- Node.js 18+
- MongoDB Atlas account (already configured in .env.example)

### Step 1: Setup Backend
```bash
cd backend

# Copy environment file (already configured with MongoDB Atlas!)
cp .env.example .env

# Create virtual environment (recommended)
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run backend
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### Step 2: Setup Frontend
```bash
cd frontend

# Copy environment file
cp .env.example .env

# Install dependencies
yarn install  # or: npm install

# Run frontend
yarn dev  # or: npm run dev
```

### Step 3: Open Browser
Go to: `http://localhost:5173`

---

## 🔐 Login Credentials

| Field | Value |
|-------|-------|
| **Email** | `vithanasubodhi@gmail.com` |
| **Registration No** | `REG001` (auto-fills when you click 🔍) |
| **Private Key** | `password123` |

### Login Steps:
1. Go to **Login** tab
2. Enter email: `vithanasubodhi@gmail.com`
3. Click the **🔍 search icon** next to email field
4. Wait for "Registration number found!" message
5. Click **"Prove Identity"**
6. Enter private key: `password123`
7. Click **"Prove Identity"** in the modal

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| **Overview Dashboard** | Sales analytics, maps, and KPIs |
| **Data Upload** | Chunked CSV uploads up to 500MB |
| **Training & Forecasting** | Prophet, ARIMA, XGBoost, RandomForest ML models |
| **Drill-down Analytics** | Deep-dive into sales data |
| **Combo Engine** | Association rule mining (Apriori, FP-Growth) with detailed bundle analytics |
| **KPI & A/B Testing** | Statistical hypothesis testing |
| **Reports** | PDF, CSV, Excel export |
| **Federated Hub** | Privacy-preserving federated learning |
| **Common Hub** | Industry benchmarks and collaborative insights |
| **Activity Log** | Track all user actions |

---

## 📁 Project Structure

```
b2b-intellica/
├── backend/
│   ├── server.py          # FastAPI application (monolithic)
│   ├── routes/            # Modular API routes
│   │   ├── federated_v2.py
│   │   └── realtime.py
│   ├── requirements.txt   # Python dependencies
│   └── .env.example       # Environment config (copy to .env)
├── frontend/
│   ├── src/
│   │   ├── pages/         # Page components
│   │   │   ├── tenant/    # Tenant dashboard pages
│   │   │   ├── AuthPortal.jsx
│   │   │   ├── NetworkHub.jsx
│   │   │   └── CommonHub.jsx
│   │   ├── components/ui/ # Shadcn UI components
│   │   └── lib/           # Auth & i18n utilities
│   ├── package.json       # Node dependencies
│   └── .env.example       # Environment config (copy to .env)
├── memory/
│   └── PRD.md             # Product Requirements Document
└── README.md
```

---

## 🛠️ Tech Stack

**Backend:**
- FastAPI (Python web framework)
- MongoDB Atlas (Database)
- Motor (Async MongoDB driver)
- scikit-learn, statsmodels, Prophet (ML)
- mlxtend (Association rules)
- ReportLab (PDF generation)

**Frontend:**
- React 18 with Vite
- Tailwind CSS
- shadcn/ui components
- ECharts for visualizations
- Axios for API calls

---

## 🔧 Environment Variables

### Backend (.env)
```env
MONGO_URL=mongodb+srv://...          # MongoDB Atlas connection string
DB_NAME=b2b_intellica                # Database name
JWT_SECRET=your-secret-key           # JWT signing key
RESEND_API_KEY=re_xxxxx              # Resend email API key
SENDER_EMAIL=onboarding@resend.dev   # Sender email address
CORS_ORIGINS=*                       # Allowed CORS origins
```

### Frontend (.env)
```env
VITE_BACKEND_URL=http://localhost:8001   # Backend API URL
```

---

## 🐛 Troubleshooting

### "Email not found" on login
- Make sure you're using the correct credentials (see Login Credentials above)
- Verify the backend is running on port 8001
- Check that MONGO_URL in backend/.env points to MongoDB Atlas

### Backend won't start
```bash
# Check if port 8001 is in use
lsof -i :8001

# Kill the process if needed
kill -9 <PID>
```

### Frontend can't connect to backend
- Verify VITE_BACKEND_URL in frontend/.env is `http://localhost:8001`
- Make sure backend is running before starting frontend

---

*Version: 2.4.0 | Last Updated: March 2026*
