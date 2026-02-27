"""
Shared Helper Functions
=======================
Common utility functions used across multiple routers.
"""

from datetime import datetime, timezone, timedelta
from fastapi import HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import jwt
import secrets
import hashlib
import uuid
import random

from .database import db, JWT_SECRET, JWT_ALGORITHM, JWT_EXPIRATION_HOURS, logger

security = HTTPBearer()


def generate_registration_no():
    """Generate unique registration number"""
    timestamp = datetime.now().strftime("%Y%m%d")
    random_part = ''.join([str(random.randint(0, 9)) for _ in range(6)])
    return f"REG{timestamp}{random_part}"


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


def create_jwt_token(user_id: str, email: str, tenant_id: str, registration_no: str) -> str:
    """Create JWT token with 6-hour expiry"""
    payload = {
        "user_id": user_id,
        "email": email,
        "tenant_id": tenant_id,
        "registration_no": registration_no,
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


async def verify_tenant_access(user: dict, tenant_id: str):
    """Verify user has access to the tenant"""
    if user.get("tenant_id") != tenant_id:
        raise HTTPException(status_code=403, detail="Access denied - you can only access your own company dashboard")
    return True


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
