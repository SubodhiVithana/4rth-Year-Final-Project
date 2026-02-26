# B2B Intellica

**Federated Business Intelligence Platform for Sri Lankan Manufacturers**

## Features

- 🔐 Zero-Knowledge Proof Authentication
- 🏢 Multi-Tenant Architecture
- 📊 ML Forecasting (Prophet, ARIMA, Exponential Smoothing)
- 🛒 Combo Engine (Apriori & FP-Growth)
- 📈 A/B Testing (T-Test & Cohen's d)
- 🗺️ Interactive Maps (ECharts)
- 📄 Reports (PDF, CSV, Excel)

## Prerequisites

- **Node.js 18, 20, or 24** - [Download](https://nodejs.org/)
- **Python 3.10+** - [Download](https://python.org/)
- **MongoDB Atlas** (free tier) - [Sign up](https://mongodb.com/atlas)

## Quick Start

### 1. Clone Repository

```bash
git clone https://github.com/YOUR_USERNAME/b2b-intellica.git
cd b2b-intellica
```

### 2. Setup MongoDB Atlas

1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create **FREE Shared Cluster** (M0)
3. **Database Access** → Add user with password
4. **Network Access** → Add IP `0.0.0.0/0`
5. **Connect** → Copy connection string

### 3. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate (Windows PowerShell)
.\venv\Scripts\Activate.ps1

# Activate (Mac/Linux)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

**Edit `backend/.env`** - Paste your MongoDB Atlas URL:
```env
MONGO_URL=mongodb+srv://YOUR_USER:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
```

**Start backend:**
```bash
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### 4. Frontend Setup (New Terminal)

```bash
cd frontend

# Clean install (IMPORTANT for Node.js v24)
rm -rf node_modules package-lock.json
npm install

# Start frontend
npm start
```

> **Note:** The frontend uses **Vite** which works with Node.js 18, 20, and 24.

### 5. Access Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8001/api
- **API Docs**: http://localhost:8001/docs

## Environment Files (Already Included)

### Backend - `backend/.env`
```env
MONGO_URL=mongodb+srv://USER:PASSWORD@cluster.mongodb.net/?retryWrites=true&w=majority
DB_NAME=b2b_intellica
CORS_ORIGINS=http://localhost:3000
JWT_SECRET=your-secret-key-change-in-production
```

### Frontend - `frontend/.env`
```env
VITE_BACKEND_URL=http://localhost:8001
```

## Troubleshooting

### Frontend won't start
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
npm start
```

### Backend MongoDB connection error
Make sure you've updated `backend/.env` with your **actual** MongoDB Atlas URL, not the placeholder.

### Python venv activation (Windows)
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
.\venv\Scripts\Activate.ps1
```

## Project Structure

```
├── backend/
│   ├── server.py          # FastAPI app
│   ├── requirements.txt   # Python deps
│   └── .env               # MongoDB config
├── frontend/
│   ├── src/               # React app
│   ├── vite.config.js     # Vite config
│   └── .env               # Backend URL
└── README.md
```

## License

MIT License

---

Built with ❤️ for Sri Lankan manufacturers
