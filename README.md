# B2B Intellica

**Federated Business Intelligence Platform for Sri Lankan Manufacturers**

A privacy-preserving BI platform with ML-powered forecasting, association rule mining, and statistical testing.

## Features

- 🔐 **Zero-Knowledge Proof Authentication** - Secure login without passwords
- 🏢 **Multi-Tenant Architecture** - Strict data isolation between companies
- 📊 **ML Forecasting** - Prophet, ARIMA, Exponential Smoothing with auto-selection
- 🛒 **Combo Engine** - Product bundle discovery using Apriori & FP-Growth
- 📈 **A/B Testing** - Statistical analysis with T-Test & Cohen's d
- 🗺️ **Interactive Maps** - Sri Lanka provinces visualization with ECharts
- 📄 **Reports** - PDF, CSV, Excel export options

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React 18, Tailwind CSS, shadcn/ui, ECharts |
| Backend | FastAPI, Pydantic, Motor (async MongoDB) |
| Database | MongoDB (Atlas compatible) |
| ML | Prophet, statsmodels, mlxtend, scipy |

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

1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas) and create free account
2. Create a **FREE Shared Cluster** (M0)
3. **Database Access** → Add user with password
4. **Network Access** → Add IP `0.0.0.0/0` (allow all)
5. **Connect** → Copy connection string

### 3. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows PowerShell:
.\venv\Scripts\Activate.ps1
# On Windows CMD:
venv\Scripts\activate.bat
# On Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

**Edit `backend/.env` file** (already included - just paste your MongoDB URL):
```env
MONGO_URL=mongodb+srv://YOUR_USER:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
```

**Start backend:**
```bash
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### 4. Frontend Setup

Open a **new terminal** window:

```bash
cd frontend

# IMPORTANT: Delete any existing node_modules first
# On Windows PowerShell:
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
Remove-Item package-lock.json -ErrorAction SilentlyContinue

# On Mac/Linux:
rm -rf node_modules package-lock.json

# Install dependencies
npm install --legacy-peer-deps

# Start frontend
npm start
```

> 📝 **Note:** `.env.local` file is already included with the correct backend URL.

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
👆 **Just paste your MongoDB Atlas URL here!**

### Frontend - `frontend/.env.local`
```env
REACT_APP_BACKEND_URL=http://localhost:8001
```
👆 **Already configured - no changes needed!**

## Troubleshooting

### npm install fails with dependency errors

```bash
npm install --legacy-peer-deps
```

### Module not found errors / ajv-keywords errors

This happens when node_modules is corrupted. Fix:

```bash
# On Windows PowerShell:
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json
npm cache clean --force
npm install --legacy-peer-deps

# On Mac/Linux:
rm -rf node_modules package-lock.json
npm cache clean --force
npm install --legacy-peer-deps
```

### Python virtual environment not activating (Windows)

```powershell
# If you get execution policy error, run:
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
# Then try activating again:
.\venv\Scripts\Activate.ps1
```

### Backend connection errors

1. Check MongoDB Atlas connection string in `backend/.env`
2. Ensure your IP is whitelisted in Atlas Network Access
3. Verify username/password are correct

## Project Structure

```
├── backend/
│   ├── server.py          # FastAPI application
│   ├── requirements.txt   # Python dependencies
│   ├── .env               # ← Edit this with your MongoDB URL
│   └── .env.example       # Environment template
├── frontend/
│   ├── src/
│   │   ├── pages/         # React pages
│   │   ├── components/    # UI components
│   │   └── lib/           # Auth & utilities
│   ├── public/
│   │   └── sri-lanka-provinces.geojson
│   ├── package.json
│   ├── config-overrides.js # Webpack config for @ alias
│   ├── .env.local         # ← Already configured!
│   └── .env.example       # Environment template
└── README.md
```

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Create tenant & admin |
| POST | `/api/auth/challenge` | Get ZKP challenge |
| POST | `/api/auth/verify` | Verify proof & login |
| POST | `/api/auth/lookup-regno` | Lookup registration by email |

### ML & Analytics
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/tenant/{id}/ml/analyze-dataset` | Analyze & recommend model |
| POST | `/api/tenant/{id}/ml/train` | Train forecasting model |
| POST | `/api/tenant/{id}/combo-engine/analyze` | Find product bundles |
| POST | `/api/tenant/{id}/ab-test` | Run statistical tests |

### Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tenant/{id}/reports/download/pdf` | Download PDF report |
| GET | `/api/tenant/{id}/reports/download/csv` | Download CSV export |
| GET | `/api/tenant/{id}/reports/download/excel` | Download Excel report |

## License

MIT License

---

Built with ❤️ for Sri Lankan manufacturers
