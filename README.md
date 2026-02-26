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
| Frontend | React, Tailwind CSS, shadcn/ui, ECharts |
| Backend | FastAPI, Pydantic, Motor (async MongoDB) |
| Database | MongoDB (Atlas compatible) |
| ML | Prophet, statsmodels, mlxtend, scipy |

## Quick Start

### Prerequisites

- Node.js 18+
- Python 3.10+
- MongoDB Atlas account (free tier) or local MongoDB

### 1. Clone Repository

```bash
git clone https://github.com/YOUR_USERNAME/b2b-intellica.git
cd b2b-intellica
```

### 2. Setup MongoDB Atlas (Recommended)

1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas) and create free account
2. Create a **FREE Shared Cluster** (M0)
3. **Database Access** → Add user with password
4. **Network Access** → Add IP `0.0.0.0/0`
5. **Connect** → Get connection string

### 3. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
```

Edit `backend/.env`:
```env
MONGO_URL="mongodb+srv://YOUR_USER:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority"
DB_NAME="b2b_intellica"
CORS_ORIGINS="http://localhost:3000"
JWT_SECRET="your-secret-key-change-in-production"
```

Start backend:
```bash
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### 4. Frontend Setup

```bash
cd frontend

# Install dependencies
yarn install

# Configure environment
cp .env.example .env
```

Edit `frontend/.env`:
```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

Start frontend:
```bash
yarn start
```

### 5. Access Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8001/api
- **API Docs**: http://localhost:8001/docs

## Project Structure

```
├── backend/
│   ├── server.py          # FastAPI application
│   ├── requirements.txt   # Python dependencies
│   ├── .env.example       # Environment template
│   └── tests/             # Backend tests
├── frontend/
│   ├── src/
│   │   ├── pages/         # React pages
│   │   ├── components/    # UI components
│   │   └── lib/           # Auth & utilities
│   ├── public/
│   │   └── sri-lanka-provinces.geojson
│   ├── package.json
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

## Environment Variables

### Backend (.env)
```env
MONGO_URL=           # MongoDB connection string (Atlas or local)
DB_NAME=             # Database name
CORS_ORIGINS=        # Frontend URL
JWT_SECRET=          # Secret for JWT tokens
```

### Frontend (.env)
```env
REACT_APP_BACKEND_URL=   # Backend API URL
```

## License

MIT License

---

Built with ❤️ for Sri Lankan manufacturers
