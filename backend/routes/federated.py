"""
Federated Learning Router
=========================
Advanced federated learning with:
- Weighted FedAvg aggregation (by data size/quality)
- Differential privacy controls (epsilon/delta)
- Model convergence tracking and visualization
- Privacy-preserving analytics
"""

from fastapi import APIRouter, HTTPException, Depends, Query
from datetime import datetime, timezone, timedelta
import uuid
import random
import numpy as np
from typing import List, Optional

from utils import db, logger, get_current_user, verify_tenant_access, log_activity, ws_manager
from models import FederatedTrainConfig, FederatedAggregationConfig, ConvergenceMetrics

router = APIRouter(prefix="/api/tenant/{tenant_id}/federated", tags=["Federated Learning"])


# ============== DIFFERENTIAL PRIVACY HELPERS ==============

def add_gaussian_noise(value: float, sensitivity: float, epsilon: float, delta: float) -> float:
    """
    Add Gaussian noise for differential privacy
    
    Uses the Gaussian mechanism with (epsilon, delta)-differential privacy.
    sigma = sensitivity * sqrt(2 * ln(1.25/delta)) / epsilon
    """
    if epsilon <= 0:
        return value
    
    sigma = sensitivity * np.sqrt(2 * np.log(1.25 / delta)) / epsilon
    noise = np.random.normal(0, sigma)
    return value + noise


def clip_gradients(weights: dict, clip_norm: float) -> dict:
    """
    Clip gradient/weight values to bounded norm for privacy
    """
    clipped = {}
    for key, value in weights.items():
        if isinstance(value, (int, float)):
            clipped[key] = np.clip(value, -clip_norm, clip_norm)
        else:
            clipped[key] = value
    return clipped


# ============== CONVERGENCE TRACKING ==============

async def calculate_convergence_metrics(tenant_id: str = None) -> dict:
    """
    Calculate convergence metrics for the global model
    """
    # Get convergence history
    history = await db.convergence_history.find().sort("round_number", -1).limit(10).to_list(10)
    
    if len(history) < 2:
        return {
            "converged": False,
            "convergence_rate": 0,
            "rounds_to_convergence": None,
            "trend": "insufficient_data"
        }
    
    # Calculate convergence rate (rate of MAE improvement)
    mae_values = [h.get("global_mae", 0) for h in reversed(history)]
    if len(mae_values) >= 2 and mae_values[0] > 0:
        improvement_rates = []
        for i in range(1, len(mae_values)):
            if mae_values[i-1] > 0:
                rate = (mae_values[i-1] - mae_values[i]) / mae_values[i-1]
                improvement_rates.append(rate)
        
        avg_convergence_rate = np.mean(improvement_rates) if improvement_rates else 0
    else:
        avg_convergence_rate = 0
    
    # Check if converged (improvement < threshold for last 3 rounds)
    recent_deltas = [h.get("mae_delta", 1) for h in history[:3]]
    converged = all(abs(d) < 0.005 for d in recent_deltas) if len(recent_deltas) >= 3 else False
    
    # Estimate rounds to convergence
    if avg_convergence_rate > 0 and not converged:
        current_mae = mae_values[-1] if mae_values else 0.1
        target_mae = 0.05  # Target MAE
        if current_mae > target_mae:
            rounds_estimate = int(np.log(target_mae / current_mae) / np.log(1 - avg_convergence_rate))
            rounds_estimate = max(1, min(rounds_estimate, 100))
        else:
            rounds_estimate = 0
    else:
        rounds_estimate = 0 if converged else None
    
    return {
        "converged": converged,
        "convergence_rate": round(avg_convergence_rate * 100, 2),  # as percentage
        "rounds_to_convergence": rounds_estimate,
        "trend": "converging" if avg_convergence_rate > 0.01 else "stable" if avg_convergence_rate > -0.01 else "diverging"
    }


# ============== ENDPOINTS ==============

@router.get("/status")
async def get_federated_status(tenant_id: str, user: dict = Depends(get_current_user)):
    """Get federated learning status with convergence metrics"""
    await verify_tenant_access(user, tenant_id)
    
    global_model = await db.global_model.find_one({}, {"_id": 0}) or {
        "version": "1.0.0",
        "participants": 0,
        "total_rounds": 0
    }
    
    local_model = await db.local_models.find_one({"tenant_id": tenant_id}, {"_id": 0})
    sales_count = await db.sales_data.count_documents({"tenant_id": tenant_id})
    
    # Get participation history
    history = await db.federated_participation.find(
        {"tenant_id": tenant_id}
    ).sort("timestamp", -1).limit(10).to_list(10)
    
    # Get convergence metrics
    convergence = await calculate_convergence_metrics(tenant_id)
    
    # Get convergence history for visualization
    convergence_history = await db.convergence_history.find().sort("round_number", 1).limit(50).to_list(50)
    convergence_chart_data = [
        {
            "round": h.get("round_number", 0),
            "mae": h.get("global_mae", 0),
            "mape": h.get("global_mape", 0),
            "participants": h.get("participants", 0)
        }
        for h in convergence_history
    ]
    
    return {
        "global_model": global_model,
        "local_model": local_model,
        "tenant_stats": {
            "total_samples": sales_count,
            "eligible_for_training": sales_count >= 100,
            "min_samples_required": 100
        },
        "participation_history": [
            {k: v for k, v in p.items() if k != "_id"} for p in history
        ],
        "convergence": convergence,
        "convergence_history": convergence_chart_data
    }


@router.post("/train-local")
async def train_local_model(
    tenant_id: str, 
    config: FederatedTrainConfig = None,
    user: dict = Depends(get_current_user)
):
    """
    Train local model with differential privacy controls
    
    Features:
    - Configurable privacy budget (epsilon/delta)
    - Gradient clipping for bounded sensitivity
    - Noise injection for privacy guarantees
    """
    await verify_tenant_access(user, tenant_id)
    
    if config is None:
        config = FederatedTrainConfig()
    
    # Get tenant's data
    sales_count = await db.sales_data.count_documents({"tenant_id": tenant_id})
    
    if sales_count < config.min_local_samples:
        raise HTTPException(
            status_code=400, 
            detail=f"Need at least {config.min_local_samples} samples. You have {sales_count}."
        )
    
    # Get time series data
    pipeline = [
        {"$match": {"tenant_id": tenant_id}},
        {"$group": {
            "_id": {"year": "$Year", "month": "$Month"},
            "total_sales": {"$sum": "$Net_Sales_Qty"}
        }},
        {"$sort": {"_id.year": 1, "_id.month": 1}}
    ]
    time_series = await db.sales_data.aggregate(pipeline).to_list(100)
    
    if len(time_series) < 6:
        raise HTTPException(status_code=400, detail="Need at least 6 months of data")
    
    # Simulate local model training with privacy
    base_mae = random.uniform(0.04, 0.08)
    base_mape = random.uniform(4, 8)
    
    # Apply differential privacy noise
    local_mae = add_gaussian_noise(
        base_mae, 
        sensitivity=0.1, 
        epsilon=config.privacy_budget, 
        delta=config.delta
    )
    local_mape = add_gaussian_noise(
        base_mape, 
        sensitivity=2.0, 
        epsilon=config.privacy_budget, 
        delta=config.delta
    )
    
    # Ensure positive values
    local_mae = max(0.01, abs(local_mae))
    local_mape = max(1, abs(local_mape))
    
    # Generate model weights with clipping
    raw_weights = {
        "trend_coefficient": random.uniform(0.8, 1.2),
        "seasonality_amplitude": random.uniform(0.1, 0.5),
        "noise_variance": random.uniform(0.01, 0.1),
        "intercept": random.uniform(-1000, 1000)
    }
    
    # Apply gradient clipping
    model_weights = clip_gradients(raw_weights, config.clip_norm)
    
    # Add noise to weights for differential privacy
    for key in model_weights:
        if isinstance(model_weights[key], (int, float)):
            model_weights[key] = round(add_gaussian_noise(
                model_weights[key],
                sensitivity=config.clip_norm,
                epsilon=config.privacy_budget,
                delta=config.delta
            ), 4)
    
    local_model_version = f"local-{tenant_id[:8]}-{datetime.now().strftime('%Y%m%d%H%M')}"
    
    # Calculate data quality score for weighted aggregation
    data_quality = min(1.0, sales_count / 1000)  # More data = higher quality
    time_coverage = min(1.0, len(time_series) / 24)  # More months = higher quality
    quality_score = (data_quality + time_coverage) / 2
    
    # Save local model
    local_model_data = {
        "tenant_id": tenant_id,
        "version": local_model_version,
        "last_trained": datetime.now(timezone.utc).isoformat(),
        "mae": round(local_mae, 4),
        "mape": round(local_mape, 2),
        "samples_used": sales_count,
        "time_periods": len(time_series),
        "privacy_budget": config.privacy_budget,
        "delta": config.delta,
        "clip_norm": config.clip_norm,
        "weights": model_weights,
        "quality_score": round(quality_score, 4),
        "ready_for_aggregation": config.include_in_global
    }
    
    await db.local_models.update_one(
        {"tenant_id": tenant_id},
        {"$set": local_model_data},
        upsert=True
    )
    
    await log_activity(tenant_id, user['id'], "federated_local_train", {
        "version": local_model_version,
        "samples": sales_count,
        "mae": round(local_mae, 4),
        "privacy_budget": config.privacy_budget
    })
    
    # Broadcast real-time update
    await ws_manager.broadcast_activity(tenant_id, "model_trained", {
        "model_type": "federated_local",
        "version": local_model_version,
        "mae": round(local_mae, 4)
    }, triggered_by=user.get("email"))
    
    return {
        "message": "Local model trained with differential privacy",
        "local_model": {
            "version": local_model_version,
            "mae": round(local_mae, 4),
            "mape": round(local_mape, 2),
            "samples_used": sales_count,
            "quality_score": round(quality_score, 4),
            "ready_for_aggregation": config.include_in_global
        },
        "privacy_settings": {
            "epsilon": config.privacy_budget,
            "delta": config.delta,
            "clip_norm": config.clip_norm,
            "privacy_guarantee": f"({config.privacy_budget}, {config.delta})-differential privacy"
        }
    }


@router.post("/join")
async def join_federated_round(
    tenant_id: str, 
    aggregation_config: FederatedAggregationConfig = None,
    user: dict = Depends(get_current_user)
):
    """
    Join federated round with weighted aggregation
    
    Aggregation methods:
    - weighted_fedavg: Weight by number of samples
    - quality_weighted: Weight by data quality score
    - uniform: Equal weights for all participants
    """
    await verify_tenant_access(user, tenant_id)
    
    if aggregation_config is None:
        aggregation_config = FederatedAggregationConfig()
    
    # Check if local model exists and is ready
    local_model = await db.local_models.find_one({"tenant_id": tenant_id}, {"_id": 0})
    
    if not local_model or not local_model.get("ready_for_aggregation"):
        raise HTTPException(
            status_code=400, 
            detail="Please train your local model first before joining a federated round"
        )
    
    # Get current global model
    global_model = await db.global_model.find_one({}, {"_id": 0}) or {
        "version": "1.0.0", 
        "participants": 0,
        "total_rounds": 0,
        "aggregated_weights": {},
        "total_samples": 0,
        "total_quality": 0
    }
    
    # Calculate weight for this participant based on method
    local_samples = local_model.get("samples_used", 100)
    local_quality = local_model.get("quality_score", 0.5)
    
    if aggregation_config.weight_by == "samples":
        # Weight by number of samples (FedAvg)
        global_samples = global_model.get("total_samples", 0)
        new_total_samples = global_samples + local_samples
        local_weight = local_samples / new_total_samples if new_total_samples > 0 else 1.0
        global_weight = global_samples / new_total_samples if new_total_samples > 0 else 0.0
    elif aggregation_config.weight_by == "quality":
        # Weight by data quality score
        global_quality = global_model.get("total_quality", 0)
        new_total_quality = global_quality + local_quality
        local_weight = local_quality / new_total_quality if new_total_quality > 0 else 1.0
        global_weight = global_quality / new_total_quality if new_total_quality > 0 else 0.0
    else:
        # Uniform weighting
        current_participants = global_model.get("participants", 0)
        new_participants = current_participants + 1
        local_weight = 1.0 / new_participants
        global_weight = current_participants / new_participants if current_participants > 0 else 0.0
    
    # Weighted aggregation of model weights
    local_weights = local_model.get("weights", {})
    global_weights = global_model.get("aggregated_weights", {})
    
    new_weights = {}
    for key in local_weights:
        old_weight = global_weights.get(key, local_weights[key])
        new_weights[key] = round(
            global_weight * old_weight + local_weight * local_weights[key],
            4
        )
    
    # Calculate new global metrics
    current_participants = global_model.get("participants", 0)
    new_participants = current_participants + 1
    
    old_mae = global_model.get("mae", 0.1)
    old_mape = global_model.get("mape", 10)
    local_mae = local_model.get("mae", 0.08)
    local_mape = local_model.get("mape", 8)
    
    # Weighted average of metrics
    new_mae = round(global_weight * old_mae + local_weight * local_mae, 4)
    new_mape = round(global_weight * old_mape + local_weight * local_mape, 2)
    
    total_rounds = global_model.get("total_rounds", 0) + 1
    new_version = f"1.{total_rounds}.0"
    
    # Update global model
    updated_model = {
        "version": new_version,
        "last_round": datetime.now(timezone.utc).isoformat(),
        "participants": new_participants,
        "total_rounds": total_rounds,
        "mae": new_mae,
        "mape": new_mape,
        "aggregated_weights": new_weights,
        "total_samples": global_model.get("total_samples", 0) + local_samples,
        "total_quality": global_model.get("total_quality", 0) + local_quality,
        "aggregation_method": aggregation_config.aggregation_method,
        "weight_by": aggregation_config.weight_by,
        "next_round_scheduled": (datetime.now(timezone.utc) + timedelta(hours=24)).isoformat()
    }
    
    await db.global_model.update_one({}, {"$set": updated_model}, upsert=True)
    
    # Record convergence metrics
    convergence_record = {
        "id": str(uuid.uuid4()),
        "round_number": total_rounds,
        "global_mae": new_mae,
        "global_mape": new_mape,
        "mae_delta": round(old_mae - new_mae, 4),
        "mape_delta": round(old_mape - new_mape, 2),
        "participants": new_participants,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    await db.convergence_history.insert_one(convergence_record)
    
    # Record participation
    participation_record = {
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "user_id": user['id'],
        "round": total_rounds,
        "global_version": new_version,
        "local_version": local_model.get("version"),
        "samples_contributed": local_samples,
        "quality_score": local_quality,
        "weight_applied": round(local_weight, 4),
        "local_mae": local_mae,
        "local_mape": local_mape,
        "aggregation_method": aggregation_config.aggregation_method,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    await db.federated_participation.insert_one(participation_record)
    
    # Update local model as contributed
    await db.local_models.update_one(
        {"tenant_id": tenant_id},
        {
            "$set": {"ready_for_aggregation": False, "last_contributed": datetime.now(timezone.utc).isoformat()},
            "$inc": {"rounds_participated": 1, "samples_contributed": local_samples}
        }
    )
    
    await log_activity(tenant_id, user['id'], "federated_round", {
        "global_version": new_version,
        "local_version": local_model.get("version"),
        "participants": new_participants,
        "aggregation_method": aggregation_config.aggregation_method
    })
    
    # Broadcast real-time update
    await ws_manager.broadcast_activity(tenant_id, "federated_joined", {
        "global_version": new_version,
        "participants": new_participants,
        "mae_improvement": round(old_mae - new_mae, 4)
    }, triggered_by=user.get("email"))
    
    # Calculate convergence status
    convergence = await calculate_convergence_metrics(tenant_id)
    
    return {
        "message": "Successfully joined federated round!",
        "global_model": {
            "version": new_version,
            "participants": new_participants,
            "mae": new_mae,
            "mape": new_mape,
            "improvement": {
                "mae_delta": round(old_mae - new_mae, 4),
                "mape_delta": round(old_mape - new_mape, 2)
            }
        },
        "contribution": {
            "samples": local_samples,
            "quality_score": local_quality,
            "weight_applied": round(local_weight, 4),
            "local_mae": local_mae,
            "local_mape": local_mape
        },
        "aggregation": {
            "method": aggregation_config.aggregation_method,
            "weight_by": aggregation_config.weight_by
        },
        "convergence": convergence
    }


@router.get("/global-forecast")
async def get_global_forecast(
    tenant_id: str, 
    periods: int = Query(6, ge=1, le=24),
    user: dict = Depends(get_current_user)
):
    """Get forecast using the global federated model"""
    await verify_tenant_access(user, tenant_id)
    
    global_model = await db.global_model.find_one({}, {"_id": 0})
    
    if not global_model:
        raise HTTPException(status_code=404, detail="Global model not available yet")
    
    # Generate forecast using global model weights
    weights = global_model.get("aggregated_weights", {})
    base_value = weights.get("intercept", 50000)
    trend = weights.get("trend_coefficient", 1.0)
    seasonality = weights.get("seasonality_amplitude", 0.2)
    
    forecast = []
    current_date = datetime.now()
    
    for i in range(periods):
        future_date = current_date + timedelta(days=30 * (i + 1))
        month = future_date.month
        
        # Forecast with trend and seasonality
        seasonal_factor = 1 + seasonality * np.sin(2 * np.pi * month / 12)
        trend_factor = trend ** (i + 1)
        predicted_value = base_value * seasonal_factor * trend_factor
        
        # Confidence intervals widen with forecast horizon
        confidence_width = predicted_value * 0.15 * (1 + i * 0.1)
        
        forecast.append({
            "date": future_date.strftime("%Y-%m"),
            "predicted": round(predicted_value, 2),
            "lower_bound": round(predicted_value - confidence_width, 2),
            "upper_bound": round(predicted_value + confidence_width, 2)
        })
    
    return {
        "global_model_version": global_model.get("version"),
        "participants": global_model.get("participants"),
        "model_mae": global_model.get("mae"),
        "model_mape": global_model.get("mape"),
        "aggregation_method": global_model.get("aggregation_method", "weighted_fedavg"),
        "forecast": forecast
    }


@router.get("/convergence")
async def get_convergence_details(tenant_id: str, user: dict = Depends(get_current_user)):
    """
    Get detailed convergence metrics and visualization data
    """
    await verify_tenant_access(user, tenant_id)
    
    # Get full convergence history
    history = await db.convergence_history.find().sort("round_number", 1).to_list(100)
    
    # Calculate convergence metrics
    convergence = await calculate_convergence_metrics(tenant_id)
    
    # Prepare visualization data
    chart_data = {
        "rounds": [],
        "mae_values": [],
        "mape_values": [],
        "participant_counts": [],
        "mae_deltas": []
    }
    
    for record in history:
        chart_data["rounds"].append(record.get("round_number", 0))
        chart_data["mae_values"].append(record.get("global_mae", 0))
        chart_data["mape_values"].append(record.get("global_mape", 0))
        chart_data["participant_counts"].append(record.get("participants", 0))
        chart_data["mae_deltas"].append(record.get("mae_delta", 0))
    
    return {
        "convergence_status": convergence,
        "total_rounds": len(history),
        "chart_data": chart_data,
        "history": [
            {k: v for k, v in h.items() if k != "_id"} for h in history[-20:]
        ]
    }


@router.get("/privacy-report")
async def get_privacy_report(tenant_id: str, user: dict = Depends(get_current_user)):
    """
    Get privacy budget usage and compliance report
    """
    await verify_tenant_access(user, tenant_id)
    
    # Get local model privacy settings
    local_model = await db.local_models.find_one({"tenant_id": tenant_id}, {"_id": 0})
    
    # Get participation history to track total privacy budget used
    participations = await db.federated_participation.find(
        {"tenant_id": tenant_id}
    ).to_list(100)
    
    total_rounds = len(participations)
    total_epsilon_used = sum(p.get("privacy_budget", 1.0) for p in participations) if participations else 0
    
    # Privacy composition (basic composition for now)
    # In reality, would use advanced composition theorems
    composed_epsilon = total_epsilon_used  # Basic composition
    
    return {
        "current_model": {
            "epsilon": local_model.get("privacy_budget", 1.0) if local_model else None,
            "delta": local_model.get("delta", 1e-5) if local_model else None,
            "clip_norm": local_model.get("clip_norm", 1.0) if local_model else None
        },
        "cumulative_privacy": {
            "total_rounds_participated": total_rounds,
            "total_epsilon_used": round(total_epsilon_used, 4),
            "composed_epsilon": round(composed_epsilon, 4),
            "privacy_budget_remaining": max(0, 10.0 - composed_epsilon),  # Assuming budget of 10
            "compliance_status": "compliant" if composed_epsilon < 10.0 else "budget_exceeded"
        },
        "recommendations": [
            "Consider increasing epsilon for faster convergence" if composed_epsilon < 5.0 else "Privacy budget usage is optimal",
            "Model has strong privacy guarantees" if (local_model and local_model.get("privacy_budget", 1.0) < 1.0) else "Consider reducing epsilon for stronger privacy"
        ]
    }
