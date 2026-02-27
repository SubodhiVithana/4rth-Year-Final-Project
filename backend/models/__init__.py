"""
Pydantic Models
===============
All data models used across the application.
"""

from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any


# ============== AUTH MODELS ==============

class TenantCreate(BaseModel):
    company_name: str
    industry: str
    region: str
    admin_name: str
    admin_email: EmailStr


class TenantResponse(BaseModel):
    id: str
    registration_no: str
    company_name: str
    industry: str
    region: str
    created_at: str


class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    tenant_id: str
    registration_no: str


class SignupResponse(BaseModel):
    tenant: TenantResponse
    user: UserResponse
    private_key: str
    message: str


class ChallengeRequest(BaseModel):
    email: EmailStr
    registration_no: str


class ChallengeResponse(BaseModel):
    challenge: str
    message: str


class VerifyRequest(BaseModel):
    email: EmailStr
    registration_no: str
    challenge: str
    proof: str


class AuthResponse(BaseModel):
    token: str
    user: UserResponse
    tenant: dict


class OTPSendRequest(BaseModel):
    email: EmailStr


class OTPVerifyRequest(BaseModel):
    email: EmailStr
    otp: str


class RecoveryResponse(BaseModel):
    private_key: str
    registration_no: str
    message: str


# ============== DATA MODELS ==============

class DataQualityResponse(BaseModel):
    total_records: int
    missing_percentage: float
    duplicates: int
    date_range: dict
    quality_score: float
    valid: bool
    columns: List[str]


# ============== FEDERATED LEARNING MODELS ==============

class FederatedTrainConfig(BaseModel):
    """Configuration for local model training in federated learning"""
    min_local_samples: int = Field(default=100, description="Minimum samples required for training")
    privacy_budget: float = Field(default=1.0, ge=0.1, le=10.0, description="Epsilon for differential privacy")
    delta: float = Field(default=1e-5, ge=1e-8, le=1e-3, description="Delta for differential privacy")
    include_in_global: bool = Field(default=True, description="Whether to include in global aggregation")
    clip_norm: float = Field(default=1.0, ge=0.1, le=10.0, description="Gradient clipping norm for privacy")


class FederatedAggregationConfig(BaseModel):
    """Configuration for federated model aggregation"""
    aggregation_method: str = Field(default="weighted_fedavg", description="Aggregation algorithm")
    weight_by: str = Field(default="samples", description="How to weight contributions: samples, quality, uniform")
    min_participants: int = Field(default=2, description="Minimum participants for aggregation")
    convergence_threshold: float = Field(default=0.01, description="Convergence threshold for early stopping")


class ConvergenceMetrics(BaseModel):
    """Metrics for tracking model convergence"""
    round_number: int
    global_mae: float
    global_mape: float
    mae_delta: float
    mape_delta: float
    participants: int
    converged: bool
    convergence_rate: float


# ============== EMAIL MODELS ==============

class EmailSettings(BaseModel):
    provider: str = "resend"
    resend_api_key: str = ""
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_pass: str = ""
    smtp_from: str = ""


# ============== EXPERIMENT MODELS ==============

class ExperimentCreate(BaseModel):
    name: str
    model_type: str
    hyperparameters: Dict[str, Any] = {}
    forecast_periods: int = 6
    notes: str = ""


class ExperimentResult(BaseModel):
    id: str
    name: str
    model_type: str
    metrics: Dict[str, float]
    predictions: List[dict]
    run_date: str
    status: str
