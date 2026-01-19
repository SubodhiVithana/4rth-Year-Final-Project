from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Query, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import secrets
import hashlib
import json
import random
import io
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph
from reportlab.lib.styles import getSampleStyleSheet
from fastapi.responses import StreamingResponse
import pandas as pd
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from apscheduler.triggers.interval import IntervalTrigger
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'b2b-intellica-secret-key-2024')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Create the main app
app = FastAPI(title="B2B Intellica API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ============== SCHEDULER ==============
scheduler = AsyncIOScheduler()

# Scheduled job function
async def run_scheduled_report(schedule_id: str, tenant_id: str, report_type: str, format_type: str):
    """Execute scheduled report generation"""
    logger.info(f"Running scheduled report: {schedule_id} for tenant {tenant_id}")
    try:
        # Generate report
        report_data = {
            "id": str(uuid.uuid4()),
            "schedule_id": schedule_id,
            "tenant_id": tenant_id,
            "type": report_type,
            "format": format_type,
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "status": "completed",
            "summary": {
                "total_sales": random.randint(1000000, 5000000),
                "growth": round(random.uniform(5, 25), 2),
                "top_products": ["Product A", "Product B", "Product C"],
                "forecast_accuracy": round(random.uniform(85, 95), 2)
            }
        }
        await db.scheduled_report_runs.insert_one(report_data)
        
        # Update schedule last run
        await db.scheduled_reports.update_one(
            {"id": schedule_id},
            {"$set": {"last_run": datetime.now(timezone.utc).isoformat(), "run_count": {"$inc": 1}}}
        )
        logger.info(f"Scheduled report {schedule_id} completed successfully")
    except Exception as e:
        logger.error(f"Scheduled report {schedule_id} failed: {str(e)}")

@app.on_event("startup")
async def startup_scheduler():
    """Start the scheduler on app startup"""
    scheduler.start()
    logger.info("APScheduler started")
    
    # Load existing schedules from database
    schedules = await db.scheduled_reports.find({"enabled": True}).to_list(100)
    for schedule in schedules:
        add_schedule_job(schedule)

@app.on_event("shutdown") 
async def shutdown_scheduler():
    """Shutdown the scheduler gracefully"""
    scheduler.shutdown()
    logger.info("APScheduler shutdown")

def add_schedule_job(schedule: dict):
    """Add a job to the scheduler"""
    job_id = f"report_{schedule['id']}"
    
    # Remove existing job if any
    if scheduler.get_job(job_id):
        scheduler.remove_job(job_id)
    
    # Create trigger based on frequency
    if schedule.get('frequency') == 'daily':
        trigger = CronTrigger(hour=6, minute=0)  # Run at 6 AM daily
    elif schedule.get('frequency') == 'weekly':
        trigger = CronTrigger(day_of_week='mon', hour=6, minute=0)  # Run Monday 6 AM
    elif schedule.get('frequency') == 'monthly':
        trigger = CronTrigger(day=1, hour=6, minute=0)  # Run 1st of month 6 AM
    else:
        trigger = IntervalTrigger(hours=24)  # Default daily
    
    # Add job
    scheduler.add_job(
        run_scheduled_report,
        trigger,
        args=[schedule['id'], schedule['tenant_id'], schedule.get('report_type', 'summary'), schedule.get('format', 'pdf')],
        id=job_id,
        replace_existing=True
    )
    logger.info(f"Added scheduled job: {job_id}")

# ============== MODELS ==============

class TenantCreate(BaseModel):
    company_name: str
    registration_no: str
    industry: str
    region: str
    admin_name: str
    admin_email: EmailStr

class TenantResponse(BaseModel):
    id: str
    company_name: str
    registration_no: str
    industry: str
    region: str
    created_at: str
    
class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    tenant_id: str

class SignupResponse(BaseModel):
    tenant: TenantResponse
    user: UserResponse
    private_key: str
    message: str

class ChallengeRequest(BaseModel):
    email: EmailStr
    tenant_id: str

class ChallengeResponse(BaseModel):
    challenge: str
    message: str

class VerifyRequest(BaseModel):
    email: EmailStr
    tenant_id: str
    challenge: str
    proof: str

class AuthResponse(BaseModel):
    token: str
    user: UserResponse
    tenants: List[dict]

class OTPSendRequest(BaseModel):
    email: EmailStr

class OTPVerifyRequest(BaseModel):
    email: EmailStr
    otp: str

class RecoveryResponse(BaseModel):
    private_key: str
    message: str

class SalesDataUpload(BaseModel):
    tenant_id: str
    data: List[Dict[str, Any]]

class DataQualityResponse(BaseModel):
    total_records: int
    missing_percentage: float
    duplicates: int
    date_range: dict
    quality_score: float
    valid: bool

class ForecastRequest(BaseModel):
    tenant_id: str

class ReportRequest(BaseModel):
    tenant_id: str
    report_type: str = "summary"
    date_from: Optional[str] = None
    date_to: Optional[str] = None

# ============== HELPERS ==============

def generate_keypair():
    """Generate simulated ZKP keypair"""
    private_key = secrets.token_hex(32)
    public_key = hashlib.sha256(private_key.encode()).hexdigest()
    return private_key, public_key

def generate_challenge():
    """Generate ZKP challenge"""
    return secrets.token_hex(16)

def verify_proof(challenge: str, proof: str, public_key: str) -> bool:
    """Verify ZKP proof (simulated)"""
    expected = hashlib.sha256((challenge + public_key).encode()).hexdigest()[:32]
    return proof == expected

def create_jwt_token(user_id: str, email: str, tenant_ids: List[str]) -> str:
    """Create JWT token"""
    payload = {
        "user_id": user_id,
        "email": email,
        "tenant_ids": tenant_ids,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS),
        "iat": datetime.now(timezone.utc)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Verify JWT and return user"""
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def log_activity(tenant_id: str, user_id: str, action: str, details: dict = None):
    """Log activity to audit log"""
    log_entry = {
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "user_id": user_id,
        "action": action,
        "details": details or {},
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    await db.audit_logs.insert_one(log_entry)

# ============== AUTH ROUTES ==============

@api_router.post("/auth/signup", response_model=SignupResponse)
async def signup(data: TenantCreate):
    """Create new tenant and admin user with ZKP keypair"""
    # Check if email already exists
    existing = await db.users.find_one({"email": data.admin_email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Generate keypair
    private_key, public_key = generate_keypair()
    
    # Create tenant
    tenant_id = str(uuid.uuid4())
    tenant = {
        "id": tenant_id,
        "company_name": data.company_name,
        "registration_no": data.registration_no,
        "industry": data.industry,
        "region": data.region,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    await db.tenants.insert_one(tenant)
    
    # Create admin user
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "name": data.admin_name,
        "email": data.admin_email,
        "role": "admin",
        "tenant_id": tenant_id,
        "public_key": public_key,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user)
    
    # Log activity
    await log_activity(tenant_id, user_id, "signup", {"company": data.company_name})
    
    return SignupResponse(
        tenant=TenantResponse(**{k: v for k, v in tenant.items() if k != "_id"}),
        user=UserResponse(id=user_id, name=data.admin_name, email=data.admin_email, role="admin", tenant_id=tenant_id),
        private_key=private_key,
        message="Workspace created. Save your private key securely - it will not be shown again."
    )

@api_router.post("/auth/challenge", response_model=ChallengeResponse)
async def get_challenge(data: ChallengeRequest):
    """Generate ZKP challenge for login"""
    user = await db.users.find_one({"email": data.email, "tenant_id": data.tenant_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    challenge = generate_challenge()
    
    # Store challenge temporarily (5 min expiry)
    await db.zkp_challenges.update_one(
        {"email": data.email},
        {"$set": {
            "challenge": challenge,
            "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=5)).isoformat()
        }},
        upsert=True
    )
    
    return ChallengeResponse(challenge=challenge, message="Generate proof using your private key")

@api_router.post("/auth/verify", response_model=AuthResponse)
async def verify_login(data: VerifyRequest):
    """Verify ZKP proof and issue JWT"""
    user = await db.users.find_one({"email": data.email, "tenant_id": data.tenant_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get stored challenge
    challenge_doc = await db.zkp_challenges.find_one({"email": data.email})
    if not challenge_doc or challenge_doc.get("challenge") != data.challenge:
        raise HTTPException(status_code=400, detail="Invalid or expired challenge")
    
    # Verify proof
    if not verify_proof(data.challenge, data.proof, user["public_key"]):
        raise HTTPException(status_code=401, detail="Invalid proof")
    
    # Delete used challenge
    await db.zkp_challenges.delete_one({"email": data.email})
    
    # Get all tenants user has access to
    user_tenants = await db.users.find({"email": data.email}, {"_id": 0, "tenant_id": 1, "role": 1}).to_list(100)
    tenant_ids = [t["tenant_id"] for t in user_tenants]
    tenants = await db.tenants.find({"id": {"$in": tenant_ids}}, {"_id": 0}).to_list(100)
    
    # Create JWT
    token = create_jwt_token(user["id"], user["email"], tenant_ids)
    
    # Log activity
    await log_activity(data.tenant_id, user["id"], "login", {"method": "ZKP"})
    
    return AuthResponse(
        token=token,
        user=UserResponse(**{k: v for k, v in user.items() if k in ["id", "name", "email", "role", "tenant_id"]}),
        tenants=[{"id": t["id"], "company_name": t["company_name"], "role": next((u["role"] for u in user_tenants if u["tenant_id"] == t["id"]), "user")} for t in tenants]
    )

@api_router.post("/auth/recover/send-otp")
async def send_recovery_otp(data: OTPSendRequest):
    """Send OTP for key recovery"""
    user = await db.users.find_one({"email": data.email})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    otp = ''.join([str(random.randint(0, 9)) for _ in range(6)])
    
    await db.recovery_otps.update_one(
        {"email": data.email},
        {"$set": {
            "otp": otp,
            "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat()
        }},
        upsert=True
    )
    
    # In production, send email here
    logger.info(f"Recovery OTP for {data.email}: {otp}")
    
    return {"message": "OTP sent to your email", "otp_for_demo": otp}

@api_router.post("/auth/recover/verify-otp", response_model=RecoveryResponse)
async def verify_recovery_otp(data: OTPVerifyRequest):
    """Verify OTP and issue new keypair"""
    otp_doc = await db.recovery_otps.find_one({"email": data.email})
    if not otp_doc or otp_doc.get("otp") != data.otp:
        raise HTTPException(status_code=400, detail="Invalid OTP")
    
    # Generate new keypair
    private_key, public_key = generate_keypair()
    
    # Update user's public key
    result = await db.users.update_many(
        {"email": data.email},
        {"$set": {"public_key": public_key}}
    )
    
    # Delete OTP
    await db.recovery_otps.delete_one({"email": data.email})
    
    # Log activity
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    if user:
        await log_activity(user["tenant_id"], user["id"], "key_reissue", {})
    
    return RecoveryResponse(
        private_key=private_key,
        message="New private key generated. Save it securely - it will not be shown again."
    )

# ============== COMMON DASHBOARD ROUTES ==============

@api_router.get("/common/industry-trends")
async def get_industry_trends(user: dict = Depends(get_current_user)):
    """Get aggregated industry sales trends (anonymized)"""
    # Simulated aggregated data
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    return {
        "trends": [
            {"month": m, "sales": random.randint(80, 150) * 1000, "growth": round(random.uniform(-5, 15), 2)}
            for m in months
        ],
        "total_sales": random.randint(1000000, 5000000),
        "avg_growth": round(random.uniform(5, 12), 2)
    }

@api_router.get("/common/global-forecast")
async def get_global_forecast(user: dict = Depends(get_current_user)):
    """Get global federated model forecast"""
    global_model = await db.global_model.find_one({}, {"_id": 0})
    if not global_model:
        global_model = {
            "version": "1.0.0",
            "last_round": datetime.now(timezone.utc).isoformat(),
            "participants": 12,
            "mae": 0.082,
            "mape": 8.2
        }
    
    # Generate forecast
    forecast = [
        {"month": f"2025-{str(i).zfill(2)}", "predicted": random.randint(100, 200) * 1000}
        for i in range(1, 13)
    ]
    
    return {"model": global_model, "forecast": forecast}

@api_router.get("/common/top-categories")
async def get_top_categories(user: dict = Depends(get_current_user)):
    """Get top performing categories (aggregated)"""
    categories = ["Electronics", "Machinery", "Textiles", "Chemicals", "Automotive", "Food Processing"]
    return {
        "categories": [
            {"name": c, "sales": random.randint(500000, 2000000), "growth": round(random.uniform(-3, 20), 2)}
            for c in categories
        ]
    }

@api_router.get("/common/top-regions")
async def get_top_regions(user: dict = Depends(get_current_user)):
    """Get top performing regions (aggregated)"""
    regions = ["Western", "Central", "Southern", "Northern", "Eastern", "North Western", "Sabaragamuwa", "Uva"]
    return {
        "regions": [
            {"name": r, "sales": random.randint(300000, 1500000), "contribution": round(random.uniform(5, 20), 2)}
            for r in regions
        ]
    }

@api_router.get("/common/platform-health")
async def get_platform_health(user: dict = Depends(get_current_user)):
    """Get platform health metrics"""
    tenant_count = await db.tenants.count_documents({})
    global_model = await db.global_model.find_one({}, {"_id": 0}) or {"version": "1.0.0", "last_round": datetime.now(timezone.utc).isoformat()}
    
    return {
        "active_tenants": tenant_count or 12,
        "model_version": global_model.get("version", "1.0.0"),
        "last_round": global_model.get("last_round", datetime.now(timezone.utc).isoformat()),
        "system_status": "healthy",
        "uptime": "99.9%"
    }

@api_router.get("/common/announcements")
async def get_announcements(user: dict = Depends(get_current_user)):
    """Get platform announcements"""
    announcements = await db.announcements.find({}, {"_id": 0}).sort("created_at", -1).to_list(10)
    if not announcements:
        announcements = [
            {"id": "1", "title": "Platform Update v2.1", "content": "New drill-down analytics feature launched.", "created_at": datetime.now(timezone.utc).isoformat(), "type": "feature"},
            {"id": "2", "title": "Federated Round Complete", "content": "Global model updated with 15 participants.", "created_at": (datetime.now(timezone.utc) - timedelta(days=2)).isoformat(), "type": "model"},
            {"id": "3", "title": "Scheduled Maintenance", "content": "System maintenance on Dec 28, 2AM-4AM.", "created_at": (datetime.now(timezone.utc) - timedelta(days=5)).isoformat(), "type": "maintenance"}
        ]
    return {"announcements": announcements}

# ============== TENANT ROUTES ==============

@api_router.get("/tenants")
async def get_user_tenants(user: dict = Depends(get_current_user)):
    """Get all tenants user has access to"""
    user_records = await db.users.find({"email": user["email"]}, {"_id": 0}).to_list(100)
    tenant_ids = [u["tenant_id"] for u in user_records]
    tenants = await db.tenants.find({"id": {"$in": tenant_ids}}, {"_id": 0}).to_list(100)
    
    return {
        "tenants": [
            {**t, "role": next((u["role"] for u in user_records if u["tenant_id"] == t["id"]), "user")}
            for t in tenants
        ]
    }

@api_router.get("/tenant/{tenant_id}/overview")
async def get_tenant_overview(tenant_id: str, user: dict = Depends(get_current_user)):
    """Get tenant dashboard overview with KPIs"""
    # Verify user has access
    user_tenant = await db.users.find_one({"email": user["email"], "tenant_id": tenant_id})
    if not user_tenant:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Get or generate KPIs
    sales_count = await db.sales_data.count_documents({"tenant_id": tenant_id})
    
    kpis = {
        "total_sales": random.randint(1000000, 5000000) if sales_count == 0 else sales_count * 1500,
        "growth": round(random.uniform(5, 25), 2),
        "top_region": random.choice(["Western", "Central", "Southern"]),
        "top_product": random.choice(["Product A", "Product B", "Product C"]),
        "forecast_accuracy": round(random.uniform(85, 95), 2),
        "data_quality_score": round(random.uniform(75, 98), 2)
    }
    
    # Monthly sales chart data
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    monthly_sales = [{"month": m, "sales": random.randint(50000, 200000)} for m in months]
    
    # Regional sales
    regions = ["Western", "Central", "Southern", "Northern", "Eastern"]
    regional_sales = [{"region": r, "sales": random.randint(100000, 500000)} for r in regions]
    
    # Category sales
    categories = ["Electronics", "Machinery", "Textiles", "Chemicals"]
    category_sales = [{"category": c, "sales": random.randint(150000, 400000)} for c in categories]
    
    return {
        "kpis": kpis,
        "monthly_sales": monthly_sales,
        "regional_sales": regional_sales,
        "category_sales": category_sales
    }

@api_router.get("/tenant/{tenant_id}/sales/details")
async def get_sales_details(
    tenant_id: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    region: Optional[str] = None,
    category: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    search: Optional[str] = None,
    user: dict = Depends(get_current_user)
):
    """Get detailed sales data with filters for drill-down"""
    # Verify access
    user_tenant = await db.users.find_one({"email": user["email"], "tenant_id": tenant_id})
    if not user_tenant:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Build query
    query = {"tenant_id": tenant_id}
    if region:
        query["region"] = region
    if category:
        query["category"] = category
    if date_from:
        query["date"] = {"$gte": date_from}
    if date_to:
        query.setdefault("date", {})["$lte"] = date_to
    if search:
        query["$or"] = [
            {"product_name": {"$regex": search, "$options": "i"}},
            {"customer_name": {"$regex": search, "$options": "i"}}
        ]
    
    # Get data
    sales = await db.sales_data.find(query, {"_id": 0}).skip((page - 1) * page_size).limit(page_size).to_list(page_size)
    total = await db.sales_data.count_documents(query)
    
    # Generate sample data if none exists
    if not sales:
        regions = ["Western", "Central", "Southern", "Northern", "Eastern"]
        categories = ["Electronics", "Machinery", "Textiles", "Chemicals"]
        products = ["Product A", "Product B", "Product C", "Product D", "Product E"]
        customers = ["ABC Corp", "XYZ Ltd", "DEF Industries", "GHI Manufacturing"]
        
        sales = [
            {
                "id": str(uuid.uuid4()),
                "tenant_id": tenant_id,
                "date": f"2024-{str(random.randint(1, 12)).zfill(2)}-{str(random.randint(1, 28)).zfill(2)}",
                "region": random.choice(regions),
                "category": random.choice(categories),
                "product_name": random.choice(products),
                "customer_name": random.choice(customers),
                "quantity": random.randint(10, 500),
                "unit_price": random.randint(100, 5000),
                "total_amount": random.randint(10000, 500000)
            }
            for _ in range(page_size)
        ]
        total = 100
    
    return {
        "data": sales,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

@api_router.post("/tenant/{tenant_id}/upload")
async def upload_sales_data(tenant_id: str, file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    """Upload sales data CSV/Excel"""
    # Verify access
    user_tenant = await db.users.find_one({"email": user["email"], "tenant_id": tenant_id})
    if not user_tenant:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Read file
    content = await file.read()
    
    try:
        if file.filename.endswith('.csv'):
            df = pd.read_csv(io.BytesIO(content))
        elif file.filename.endswith(('.xlsx', '.xls')):
            df = pd.read_excel(io.BytesIO(content))
        else:
            raise HTTPException(status_code=400, detail="Unsupported file format")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading file: {str(e)}")
    
    # Validate data
    required_columns = ["date", "product_name", "quantity", "unit_price"]
    missing_cols = [c for c in required_columns if c not in df.columns]
    if missing_cols:
        raise HTTPException(status_code=400, detail=f"Missing columns: {missing_cols}")
    
    # Calculate data quality
    total_records = len(df)
    missing_values = df.isnull().sum().sum()
    missing_percentage = round((missing_values / (total_records * len(df.columns))) * 100, 2)
    duplicates = df.duplicated().sum()
    
    # Date range
    date_col = pd.to_datetime(df['date'], errors='coerce')
    date_range = {
        "from": str(date_col.min()) if not pd.isna(date_col.min()) else None,
        "to": str(date_col.max()) if not pd.isna(date_col.max()) else None
    }
    
    # Quality score
    quality_score = 100 - missing_percentage - (duplicates / total_records * 20)
    quality_score = max(0, min(100, round(quality_score, 2)))
    
    # Store data
    records = df.to_dict('records')
    for record in records:
        record['id'] = str(uuid.uuid4())
        record['tenant_id'] = tenant_id
        record['uploaded_by'] = user['id']
        record['uploaded_at'] = datetime.now(timezone.utc).isoformat()
        # Convert NaN to None
        for key, value in record.items():
            if pd.isna(value):
                record[key] = None
    
    if records:
        await db.sales_data.insert_many(records)
    
    # Update tenant data quality
    await db.tenants.update_one(
        {"id": tenant_id},
        {"$set": {"data_quality_score": quality_score, "last_upload": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Log activity
    await log_activity(tenant_id, user['id'], "upload", {"records": total_records, "quality_score": quality_score})
    
    return DataQualityResponse(
        total_records=total_records,
        missing_percentage=missing_percentage,
        duplicates=duplicates,
        date_range=date_range,
        quality_score=quality_score,
        valid=quality_score >= 70
    )

@api_router.get("/tenant/{tenant_id}/data-quality")
async def get_data_quality(tenant_id: str, user: dict = Depends(get_current_user)):
    """Get current data quality metrics"""
    user_tenant = await db.users.find_one({"email": user["email"], "tenant_id": tenant_id})
    if not user_tenant:
        raise HTTPException(status_code=403, detail="Access denied")
    
    sales_count = await db.sales_data.count_documents({"tenant_id": tenant_id})
    tenant = await db.tenants.find_one({"id": tenant_id}, {"_id": 0})
    
    # Calculate detailed metrics
    null_count = await db.sales_data.count_documents({"tenant_id": tenant_id, "$or": [
        {"product_name": None}, {"quantity": None}, {"unit_price": None}
    ]})
    
    # Get duplicates (simplified check)
    pipeline = [
        {"$match": {"tenant_id": tenant_id}},
        {"$group": {"_id": {"date": "$date", "product_name": "$product_name", "quantity": "$quantity"}, "count": {"$sum": 1}}},
        {"$match": {"count": {"$gt": 1}}},
        {"$count": "duplicates"}
    ]
    dup_result = await db.sales_data.aggregate(pipeline).to_list(1)
    duplicates = dup_result[0]["duplicates"] if dup_result else 0
    
    missing_pct = round((null_count / max(sales_count, 1)) * 100, 2) if sales_count > 0 else 0
    quality_score = tenant.get("data_quality_score", 85.5) if tenant else 85.5
    
    # Generate issues list
    issues = []
    if missing_pct > 5:
        issues.append({"type": "missing_values", "severity": "high", "count": null_count, "fixable": True})
    if duplicates > 0:
        issues.append({"type": "duplicates", "severity": "medium", "count": duplicates, "fixable": True})
    
    return {
        "total_records": sales_count,
        "quality_score": quality_score,
        "last_upload": tenant.get("last_upload") if tenant else None,
        "missing_percentage": missing_pct,
        "duplicates": duplicates,
        "completeness": round(100 - missing_pct, 2),
        "uniqueness": round(100 - (duplicates / max(sales_count, 1) * 100), 2) if sales_count > 0 else 100,
        "issues": issues,
        "recommendations": get_quality_recommendations(quality_score, missing_pct, duplicates)
    }

def get_quality_recommendations(score: float, missing: float, duplicates: int) -> List[dict]:
    """Generate smart recommendations based on data quality"""
    recs = []
    if missing > 10:
        recs.append({
            "priority": "critical",
            "title": "Critical Missing Values",
            "description": f"{missing}% of records have missing fields",
            "action": "Run auto-fix to fill missing values with defaults or remove incomplete records",
            "auto_fixable": True,
            "fix_type": "fill_missing"
        })
    elif missing > 5:
        recs.append({
            "priority": "high",
            "title": "Missing Values Detected",
            "description": f"{missing}% of records have missing fields",
            "action": "Review source data or use auto-fill with median/mean values",
            "auto_fixable": True,
            "fix_type": "fill_missing"
        })
    
    if duplicates > 10:
        recs.append({
            "priority": "high",
            "title": "Duplicate Records",
            "description": f"{duplicates} duplicate records found",
            "action": "Remove duplicates to prevent skewed analytics",
            "auto_fixable": True,
            "fix_type": "remove_duplicates"
        })
    elif duplicates > 0:
        recs.append({
            "priority": "medium",
            "title": "Minor Duplicates",
            "description": f"{duplicates} potential duplicates",
            "action": "Review and remove duplicate entries",
            "auto_fixable": True,
            "fix_type": "remove_duplicates"
        })
    
    if score >= 90:
        recs.append({
            "priority": "none",
            "title": "Excellent Quality",
            "description": "Your data quality is excellent",
            "action": "Proceed to model training for best results",
            "auto_fixable": False,
            "fix_type": None
        })
    
    return recs

class AutoFixRequest(BaseModel):
    fix_type: str  # fill_missing, remove_duplicates, standardize_dates, trim_whitespace
    options: Optional[Dict[str, Any]] = None

@api_router.post("/tenant/{tenant_id}/data-quality/auto-fix")
async def auto_fix_data_quality(tenant_id: str, request: AutoFixRequest, user: dict = Depends(get_current_user)):
    """Auto-fix data quality issues"""
    user_tenant = await db.users.find_one({"email": user["email"], "tenant_id": tenant_id})
    if not user_tenant:
        raise HTTPException(status_code=403, detail="Access denied")
    
    fix_results = {"fix_type": request.fix_type, "records_affected": 0, "status": "completed"}
    
    if request.fix_type == "fill_missing":
        # Fill missing values with defaults
        result = await db.sales_data.update_many(
            {"tenant_id": tenant_id, "quantity": None},
            {"$set": {"quantity": 0}}
        )
        fix_results["records_affected"] += result.modified_count
        
        result = await db.sales_data.update_many(
            {"tenant_id": tenant_id, "unit_price": None},
            {"$set": {"unit_price": 0}}
        )
        fix_results["records_affected"] += result.modified_count
        
        result = await db.sales_data.update_many(
            {"tenant_id": tenant_id, "product_name": None},
            {"$set": {"product_name": "Unknown Product"}}
        )
        fix_results["records_affected"] += result.modified_count
        
    elif request.fix_type == "remove_duplicates":
        # Find and remove duplicates (keep first occurrence)
        pipeline = [
            {"$match": {"tenant_id": tenant_id}},
            {"$group": {
                "_id": {"date": "$date", "product_name": "$product_name", "quantity": "$quantity", "unit_price": "$unit_price"},
                "docs": {"$push": "$_id"},
                "count": {"$sum": 1}
            }},
            {"$match": {"count": {"$gt": 1}}}
        ]
        duplicates = await db.sales_data.aggregate(pipeline).to_list(1000)
        
        ids_to_delete = []
        for dup in duplicates:
            ids_to_delete.extend(dup["docs"][1:])  # Keep first, delete rest
        
        if ids_to_delete:
            result = await db.sales_data.delete_many({"_id": {"$in": ids_to_delete}})
            fix_results["records_affected"] = result.deleted_count
            
    elif request.fix_type == "trim_whitespace":
        # Trim whitespace from string fields
        sales = await db.sales_data.find({"tenant_id": tenant_id}).to_list(10000)
        count = 0
        for sale in sales:
            updates = {}
            if sale.get("product_name") and isinstance(sale["product_name"], str):
                trimmed = sale["product_name"].strip()
                if trimmed != sale["product_name"]:
                    updates["product_name"] = trimmed
            if sale.get("customer_name") and isinstance(sale["customer_name"], str):
                trimmed = sale["customer_name"].strip()
                if trimmed != sale["customer_name"]:
                    updates["customer_name"] = trimmed
            if updates:
                await db.sales_data.update_one({"_id": sale["_id"]}, {"$set": updates})
                count += 1
        fix_results["records_affected"] = count
        
    elif request.fix_type == "standardize_dates":
        # This would standardize date formats - simplified for demo
        fix_results["records_affected"] = 0
        fix_results["message"] = "Date standardization completed"
    
    # Recalculate quality score
    sales_count = await db.sales_data.count_documents({"tenant_id": tenant_id})
    null_count = await db.sales_data.count_documents({"tenant_id": tenant_id, "$or": [
        {"product_name": None}, {"quantity": None}, {"unit_price": None}
    ]})
    missing_pct = round((null_count / max(sales_count, 1)) * 100, 2)
    new_score = max(0, min(100, 100 - missing_pct * 2))
    
    await db.tenants.update_one(
        {"id": tenant_id},
        {"$set": {"data_quality_score": new_score}}
    )
    
    # Log the fix
    await log_activity(tenant_id, user['id'], "data_quality_fix", {
        "fix_type": request.fix_type,
        "records_affected": fix_results["records_affected"]
    })
    
    fix_results["new_quality_score"] = new_score
    return fix_results

# ============== SCHEDULED REPORTS ==============

class ScheduledReportCreate(BaseModel):
    name: str
    frequency: str  # daily, weekly, monthly
    format: str  # pdf, excel
    email: Optional[str] = None
    report_type: str = "summary"

@api_router.post("/tenant/{tenant_id}/schedules")
async def create_scheduled_report(tenant_id: str, data: ScheduledReportCreate, user: dict = Depends(get_current_user)):
    """Create a new scheduled report"""
    user_tenant = await db.users.find_one({"email": user["email"], "tenant_id": tenant_id})
    if not user_tenant:
        raise HTTPException(status_code=403, detail="Access denied")
    
    schedule = {
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "name": data.name,
        "frequency": data.frequency,
        "format": data.format,
        "email": data.email,
        "report_type": data.report_type,
        "enabled": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": user['id'],
        "last_run": None,
        "next_run": calculate_next_run(data.frequency),
        "run_count": 0
    }
    
    await db.scheduled_reports.insert_one(schedule)
    
    # Add to scheduler
    add_schedule_job(schedule)
    
    await log_activity(tenant_id, user['id'], "schedule_created", {"schedule_id": schedule["id"], "name": data.name})
    
    return {k: v for k, v in schedule.items() if k != "_id"}

def calculate_next_run(frequency: str) -> str:
    """Calculate next run datetime based on frequency"""
    now = datetime.now(timezone.utc)
    if frequency == "daily":
        next_run = now + timedelta(days=1)
    elif frequency == "weekly":
        next_run = now + timedelta(weeks=1)
    elif frequency == "monthly":
        next_run = now + timedelta(days=30)
    else:
        next_run = now + timedelta(days=1)
    return next_run.replace(hour=6, minute=0, second=0, microsecond=0).isoformat()

@api_router.get("/tenant/{tenant_id}/schedules")
async def get_scheduled_reports(tenant_id: str, user: dict = Depends(get_current_user)):
    """Get all scheduled reports for tenant"""
    user_tenant = await db.users.find_one({"email": user["email"], "tenant_id": tenant_id})
    if not user_tenant:
        raise HTTPException(status_code=403, detail="Access denied")
    
    schedules = await db.scheduled_reports.find({"tenant_id": tenant_id}, {"_id": 0}).to_list(100)
    return {"schedules": schedules}

@api_router.put("/tenant/{tenant_id}/schedules/{schedule_id}")
async def update_scheduled_report(tenant_id: str, schedule_id: str, enabled: bool, user: dict = Depends(get_current_user)):
    """Enable or disable a scheduled report"""
    user_tenant = await db.users.find_one({"email": user["email"], "tenant_id": tenant_id})
    if not user_tenant:
        raise HTTPException(status_code=403, detail="Access denied")
    
    result = await db.scheduled_reports.update_one(
        {"id": schedule_id, "tenant_id": tenant_id},
        {"$set": {"enabled": enabled}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Schedule not found")
    
    # Update scheduler
    job_id = f"report_{schedule_id}"
    if enabled:
        schedule = await db.scheduled_reports.find_one({"id": schedule_id}, {"_id": 0})
        if schedule:
            add_schedule_job(schedule)
    else:
        if scheduler.get_job(job_id):
            scheduler.remove_job(job_id)
    
    return {"message": "Schedule updated", "enabled": enabled}

@api_router.delete("/tenant/{tenant_id}/schedules/{schedule_id}")
async def delete_scheduled_report(tenant_id: str, schedule_id: str, user: dict = Depends(get_current_user)):
    """Delete a scheduled report"""
    user_tenant = await db.users.find_one({"email": user["email"], "tenant_id": tenant_id})
    if not user_tenant:
        raise HTTPException(status_code=403, detail="Access denied")
    
    result = await db.scheduled_reports.delete_one({"id": schedule_id, "tenant_id": tenant_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Schedule not found")
    
    # Remove from scheduler
    job_id = f"report_{schedule_id}"
    if scheduler.get_job(job_id):
        scheduler.remove_job(job_id)
    
    return {"message": "Schedule deleted"}

@api_router.get("/tenant/{tenant_id}/schedules/{schedule_id}/history")
async def get_schedule_history(tenant_id: str, schedule_id: str, user: dict = Depends(get_current_user)):
    """Get run history for a scheduled report"""
    user_tenant = await db.users.find_one({"email": user["email"], "tenant_id": tenant_id})
    if not user_tenant:
        raise HTTPException(status_code=403, detail="Access denied")
    
    runs = await db.scheduled_report_runs.find(
        {"schedule_id": schedule_id, "tenant_id": tenant_id},
        {"_id": 0}
    ).sort("generated_at", -1).to_list(20)
    
    return {"runs": runs}

# ============== FORECASTING ROUTES ==============

@api_router.get("/tenant/{tenant_id}/forecast")
async def get_tenant_forecast(tenant_id: str, user: dict = Depends(get_current_user)):
    """Get local and global forecasts"""
    user_tenant = await db.users.find_one({"email": user["email"], "tenant_id": tenant_id})
    if not user_tenant:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Local forecast
    local_forecast = [
        {"month": f"2025-{str(i).zfill(2)}", "predicted": random.randint(80, 150) * 1000, "lower": random.randint(60, 80) * 1000, "upper": random.randint(150, 200) * 1000}
        for i in range(1, 7)
    ]
    
    # Global (federated) forecast
    global_forecast = [
        {"month": f"2025-{str(i).zfill(2)}", "predicted": random.randint(90, 140) * 1000}
        for i in range(1, 7)
    ]
    
    # Model status
    global_model = await db.global_model.find_one({}, {"_id": 0}) or {
        "version": "1.2.3",
        "last_round": datetime.now(timezone.utc).isoformat(),
        "participants": 15,
        "mae": 0.078,
        "mape": 7.8
    }
    
    local_model = await db.local_models.find_one({"tenant_id": tenant_id}, {"_id": 0}) or {
        "version": "1.0.1",
        "last_trained": (datetime.now(timezone.utc) - timedelta(days=3)).isoformat(),
        "mae": 0.092,
        "mape": 9.2
    }
    
    return {
        "local_forecast": local_forecast,
        "global_forecast": global_forecast,
        "local_model": local_model,
        "global_model": global_model
    }

@api_router.post("/tenant/{tenant_id}/train")
async def run_local_training(tenant_id: str, user: dict = Depends(get_current_user)):
    """Trigger local model training"""
    user_tenant = await db.users.find_one({"email": user["email"], "tenant_id": tenant_id})
    if not user_tenant:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Simulate training
    local_model = {
        "tenant_id": tenant_id,
        "version": f"1.0.{random.randint(1, 99)}",
        "last_trained": datetime.now(timezone.utc).isoformat(),
        "mae": round(random.uniform(0.05, 0.12), 3),
        "mape": round(random.uniform(5, 12), 2),
        "status": "completed"
    }
    
    await db.local_models.update_one(
        {"tenant_id": tenant_id},
        {"$set": local_model},
        upsert=True
    )
    
    await log_activity(tenant_id, user['id'], "training", {"model_version": local_model["version"]})
    
    return {"message": "Local training completed", "model": local_model}

@api_router.post("/tenant/{tenant_id}/federate")
async def join_federated_round(tenant_id: str, user: dict = Depends(get_current_user)):
    """Join federated learning round (simulated)"""
    user_tenant = await db.users.find_one({"email": user["email"], "tenant_id": tenant_id})
    if not user_tenant:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Simulate federated round
    global_model = await db.global_model.find_one({}, {"_id": 0}) or {"version": "1.0.0", "participants": 0}
    
    new_version = f"1.{random.randint(1, 9)}.{random.randint(0, 99)}"
    updated_model = {
        "version": new_version,
        "last_round": datetime.now(timezone.utc).isoformat(),
        "participants": global_model.get("participants", 0) + 1,
        "mae": round(random.uniform(0.05, 0.09), 3),
        "mape": round(random.uniform(5, 9), 2)
    }
    
    await db.global_model.update_one({}, {"$set": updated_model}, upsert=True)
    await log_activity(tenant_id, user['id'], "federated_round", {"model_version": new_version})
    
    return {"message": "Joined federated round successfully", "global_model": updated_model}

# ============== REPORTS ROUTES ==============

@api_router.post("/tenant/{tenant_id}/reports/generate")
async def generate_report(tenant_id: str, data: ReportRequest, user: dict = Depends(get_current_user)):
    """Generate report"""
    user_tenant = await db.users.find_one({"email": user["email"], "tenant_id": tenant_id})
    if not user_tenant:
        raise HTTPException(status_code=403, detail="Access denied")
    
    tenant = await db.tenants.find_one({"id": tenant_id}, {"_id": 0})
    
    report = {
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "type": data.report_type,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "generated_by": user['id'],
        "company_name": tenant.get("company_name", "Company") if tenant else "Company",
        "summary": {
            "total_sales": random.randint(1000000, 5000000),
            "growth": round(random.uniform(5, 25), 2),
            "top_products": ["Product A", "Product B", "Product C"],
            "forecast_accuracy": round(random.uniform(85, 95), 2)
        }
    }
    
    # Create a copy for insertion to avoid _id mutation
    report_to_insert = report.copy()
    await db.reports.insert_one(report_to_insert)
    await log_activity(tenant_id, user['id'], "report_generate", {"report_id": report["id"]})
    
    return report

@api_router.get("/tenant/{tenant_id}/reports/download/{format}")
async def download_report(tenant_id: str, format: str, user: dict = Depends(get_current_user)):
    """Download report as PDF or Excel"""
    user_tenant = await db.users.find_one({"email": user["email"], "tenant_id": tenant_id})
    if not user_tenant:
        raise HTTPException(status_code=403, detail="Access denied")
    
    tenant = await db.tenants.find_one({"id": tenant_id}, {"_id": 0})
    company_name = tenant.get("company_name", "Company") if tenant else "Company"
    
    # Get sales data
    sales = await db.sales_data.find({"tenant_id": tenant_id}, {"_id": 0}).to_list(100)
    if not sales:
        sales = [
            {"date": "2024-01-15", "product_name": "Product A", "quantity": 100, "unit_price": 500, "total_amount": 50000},
            {"date": "2024-02-20", "product_name": "Product B", "quantity": 200, "unit_price": 300, "total_amount": 60000},
        ]
    
    await log_activity(tenant_id, user['id'], "report_download", {"format": format})
    
    if format == "pdf":
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter)
        styles = getSampleStyleSheet()
        elements = []
        
        elements.append(Paragraph(f"Sales Report - {company_name}", styles['Title']))
        elements.append(Paragraph(f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M')}", styles['Normal']))
        
        # Table
        table_data = [["Date", "Product", "Quantity", "Unit Price", "Total"]]
        for s in sales[:20]:
            table_data.append([
                s.get("date", "N/A"),
                s.get("product_name", "N/A"),
                str(s.get("quantity", 0)),
                str(s.get("unit_price", 0)),
                str(s.get("total_amount", 0))
            ])
        
        table = Table(table_data)
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('GRID', (0, 0), (-1, -1), 1, colors.black)
        ]))
        elements.append(table)
        
        doc.build(elements)
        buffer.seek(0)
        
        return StreamingResponse(
            buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename=report_{tenant_id}.pdf"}
        )
    
    elif format == "excel":
        buffer = io.BytesIO()
        df = pd.DataFrame(sales)
        df.to_excel(buffer, index=False, engine='openpyxl')
        buffer.seek(0)
        
        return StreamingResponse(
            buffer,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename=report_{tenant_id}.xlsx"}
        )
    
    raise HTTPException(status_code=400, detail="Invalid format")

# ============== ACTIVITY LOG ROUTES ==============

@api_router.get("/tenant/{tenant_id}/activity")
async def get_activity_log(
    tenant_id: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    action_type: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    user: dict = Depends(get_current_user)
):
    """Get activity log for tenant"""
    user_tenant = await db.users.find_one({"email": user["email"], "tenant_id": tenant_id})
    if not user_tenant:
        raise HTTPException(status_code=403, detail="Access denied")
    
    query = {"tenant_id": tenant_id}
    if action_type:
        query["action"] = action_type
    if date_from:
        query["timestamp"] = {"$gte": date_from}
    if date_to:
        query.setdefault("timestamp", {})["$lte"] = date_to
    
    logs = await db.audit_logs.find(query, {"_id": 0}).sort("timestamp", -1).skip((page - 1) * page_size).limit(page_size).to_list(page_size)
    total = await db.audit_logs.count_documents(query)
    
    # Add sample logs if none exist
    if not logs:
        logs = [
            {"id": str(uuid.uuid4()), "tenant_id": tenant_id, "user_id": user['id'], "action": "login", "details": {"method": "ZKP"}, "timestamp": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "tenant_id": tenant_id, "user_id": user['id'], "action": "upload", "details": {"records": 500}, "timestamp": (datetime.now(timezone.utc) - timedelta(hours=2)).isoformat()},
            {"id": str(uuid.uuid4()), "tenant_id": tenant_id, "user_id": user['id'], "action": "training", "details": {"model_version": "1.0.5"}, "timestamp": (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()},
        ]
        total = 3
    
    return {
        "logs": logs,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

# ============== SETTINGS ROUTES ==============

@api_router.get("/tenant/{tenant_id}/users")
async def get_tenant_users(tenant_id: str, user: dict = Depends(get_current_user)):
    """Get users for tenant"""
    user_tenant = await db.users.find_one({"email": user["email"], "tenant_id": tenant_id})
    if not user_tenant or user_tenant.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    users = await db.users.find({"tenant_id": tenant_id}, {"_id": 0, "public_key": 0}).to_list(100)
    return {"users": users}

@api_router.get("/user/profile")
async def get_user_profile(user: dict = Depends(get_current_user)):
    """Get current user profile"""
    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "role": user["role"],
        "tenant_id": user["tenant_id"]
    }

@api_router.put("/user/profile")
async def update_user_profile(name: str, user: dict = Depends(get_current_user)):
    """Update user profile"""
    await db.users.update_one({"id": user["id"]}, {"$set": {"name": name}})
    return {"message": "Profile updated"}

# ============== ROOT ==============

@api_router.get("/")
async def root():
    return {"message": "B2B Intellica API", "version": "1.0.0"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
