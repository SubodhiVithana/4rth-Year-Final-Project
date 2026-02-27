# B2B Intellica - Federated BI Platform

## Important: Database Setup

**The most common issue when running locally:** Your local MongoDB is **separate** from the cloud database.

If you signed up on the preview (cloud) environment, that account **does not exist** in your local MongoDB.

### Solution: Sign up again locally

When running on your local machine:
1. Go to `http://localhost:3000/auth`
2. Click **"Create Workspace"** tab
3. Create a **new account** for local development
4. Save your **Private Key** - you'll need it to login

---

## Local Development Setup

### Prerequisites
- Node.js 18+ (LTS recommended)
- Python 3.10+
- MongoDB (local or Atlas)

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your settings

# Start backend
python -m uvicorn server:app --reload --port 8001
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install --legacy-peer-deps

# Configure environment
cp .env.example .env.local
# Edit .env.local - set VITE_BACKEND_URL=http://localhost:8001

# Start frontend
npm run dev
```

---

## Environment Configuration

### Backend (.env)

```env
# MongoDB - Local or Atlas
MONGO_URL=mongodb://localhost:27017
# For Atlas: MONGO_URL=mongodb+srv://user:pass@cluster.mongodb.net

DB_NAME=b2b_intellica

# Security
JWT_SECRET=your-secure-secret-key

# Email (optional - works without these)
RESEND_API_KEY=re_xxxx  # Optional
SMTP_HOST=smtp.gmail.com  # Optional
SMTP_PORT=587
SMTP_USER=your@email.com
SMTP_PASS=your-app-password
```

### Frontend (.env.local)

```env
VITE_BACKEND_URL=http://localhost:8001
```

---

## Common Issues

### "Email not found in our records"
- You're trying to login with an account that doesn't exist in this database
- **Solution:** Create a new account on your local installation

### Session expires while browsing
- This was a bug in the auth system that has been fixed
- The app now only logs you out on actual authentication errors (401/403)
- Temporary errors (network issues, server restarts) no longer cause logout

### ModuleNotFoundError: No module named 'resend'
- Run: `pip install resend==2.0.0`
- Or just install all requirements: `pip install -r requirements.txt`

---

## Features

- **ZKP Authentication:** Secure zero-knowledge proof based login
- **Multi-tenant:** Strict data isolation between companies
- **ML Forecasting:** Prophet, ARIMA, XGBoost, RandomForest, LSTM
- **Experiment Tracking:** Create, run, and compare ML experiments
- **Federated Learning:** Privacy-preserving collaborative ML
- **Reports:** PDF, CSV, Excel export
- **Real-time:** WebSocket for live updates

---

## Project Structure

```
b2b-intellica/
├── backend/
│   ├── server.py          # Main API (FastAPI)
│   ├── requirements.txt   # Python dependencies
│   └── .env               # Backend config
├── frontend/
│   ├── src/
│   │   ├── pages/         # React pages
│   │   ├── components/    # UI components
│   │   └── lib/           # Utilities
│   ├── package.json       # Node dependencies
│   └── .env.local         # Frontend config
└── README.md
```

---

## Support

For issues, check:
1. MongoDB is running: `mongosh` or check MongoDB Compass
2. Backend is running: `curl http://localhost:8001/api/health`
3. Frontend is running: Open `http://localhost:3000`
