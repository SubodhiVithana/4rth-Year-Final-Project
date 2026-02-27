"""
Real-time Collaboration Router
==============================
WebSocket-based real-time collaboration features:
- Live dashboard updates when data changes
- Multi-user activity notifications
- User presence tracking (who's online)
- Real-time collaboration indicators
"""

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, HTTPException, Depends, Query
from datetime import datetime, timezone
import jwt
import uuid
import asyncio

from utils import db, logger, JWT_SECRET, JWT_ALGORITHM, ws_manager, get_current_user, verify_tenant_access

router = APIRouter(tags=["Real-time Collaboration"])


# ============== WEBSOCKET ENDPOINT ==============

@router.websocket("/ws/{tenant_id}")
async def websocket_endpoint(websocket: WebSocket, tenant_id: str):
    """
    Enhanced WebSocket endpoint for real-time collaboration
    
    Message types:
    - ping/pong: Keep-alive
    - broadcast: Send message to all users
    - cursor: Share cursor position (for collaboration)
    - typing: Show typing indicator
    - request_refresh: Request data refresh from server
    """
    # Verify token from query params
    token = websocket.query_params.get("token")
    if not token:
        await websocket.close(code=4001, reason="No token provided")
        return
    
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_tenant = payload.get("tenant_id")
        user_email = payload.get("email")
        
        if user_tenant != tenant_id:
            await websocket.close(code=4003, reason="Tenant mismatch")
            return
    except jwt.ExpiredSignatureError:
        await websocket.close(code=4001, reason="Token expired")
        return
    except jwt.InvalidTokenError:
        await websocket.close(code=4001, reason="Invalid token")
        return
    
    # Get user name for presence
    user = await db.users.find_one({"email": user_email}, {"_id": 0, "name": 1})
    user_name = user.get("name", user_email.split("@")[0]) if user else user_email.split("@")[0]
    
    # Connect with enhanced presence tracking
    await ws_manager.connect(websocket, tenant_id, user_email, user_name)
    
    # Send initial state
    await websocket.send_json({
        "type": "connected",
        "user": user_name,
        "online_users": ws_manager.get_online_users(tenant_id),
        "online_count": ws_manager.get_connection_count(tenant_id),
        "timestamp": datetime.now(timezone.utc).isoformat()
    })
    
    try:
        while True:
            data = await websocket.receive_json()
            message_type = data.get("type")
            
            if message_type == "ping":
                # Keep-alive response
                await websocket.send_json({
                    "type": "pong",
                    "timestamp": datetime.now(timezone.utc).isoformat()
                })
            
            elif message_type == "broadcast":
                # Broadcast message to all users in tenant
                await ws_manager.broadcast_to_tenant(tenant_id, {
                    "type": "user_message",
                    "from": user_name,
                    "email": user_email,
                    "message": data.get("message"),
                    "timestamp": datetime.now(timezone.utc).isoformat()
                }, exclude=websocket)
            
            elif message_type == "cursor":
                # Share cursor position (for collaborative editing)
                await ws_manager.broadcast_to_tenant(tenant_id, {
                    "type": "cursor_update",
                    "user": user_name,
                    "email": user_email,
                    "position": data.get("position"),
                    "page": data.get("page"),
                    "timestamp": datetime.now(timezone.utc).isoformat()
                }, exclude=websocket)
            
            elif message_type == "typing":
                # Show typing indicator
                await ws_manager.broadcast_to_tenant(tenant_id, {
                    "type": "typing_indicator",
                    "user": user_name,
                    "email": user_email,
                    "is_typing": data.get("is_typing", True),
                    "context": data.get("context"),
                    "timestamp": datetime.now(timezone.utc).isoformat()
                }, exclude=websocket)
            
            elif message_type == "page_view":
                # Track which page user is viewing
                await ws_manager.broadcast_to_tenant(tenant_id, {
                    "type": "user_page_view",
                    "user": user_name,
                    "email": user_email,
                    "page": data.get("page"),
                    "timestamp": datetime.now(timezone.utc).isoformat()
                }, exclude=websocket)
            
            elif message_type == "request_refresh":
                # Request data refresh - server will push latest data
                await push_latest_data(websocket, tenant_id, data.get("data_type"))
            
            elif message_type == "get_online_users":
                # Get list of online users
                await websocket.send_json({
                    "type": "online_users",
                    "users": ws_manager.get_online_users(tenant_id),
                    "count": ws_manager.get_connection_count(tenant_id),
                    "timestamp": datetime.now(timezone.utc).isoformat()
                })
    
    except WebSocketDisconnect:
        user_info = ws_manager.disconnect(websocket, tenant_id)
        
        # Broadcast user left notification
        await ws_manager.broadcast_to_tenant(tenant_id, {
            "type": "user_left",
            "user": user_name,
            "email": user_email,
            "online_count": ws_manager.get_connection_count(tenant_id),
            "online_users": ws_manager.get_online_users(tenant_id),
            "timestamp": datetime.now(timezone.utc).isoformat()
        })


async def push_latest_data(websocket: WebSocket, tenant_id: str, data_type: str):
    """Push latest data to requesting client"""
    try:
        if data_type == "sales_summary":
            # Get latest sales summary
            pipeline = [
                {"$match": {"tenant_id": tenant_id}},
                {"$group": {
                    "_id": None,
                    "total_sales": {"$sum": "$Net_Sales_Qty"},
                    "total_revenue": {"$sum": "$Net_Sales_Val"},
                    "record_count": {"$sum": 1}
                }}
            ]
            result = await db.sales_data.aggregate(pipeline).to_list(1)
            summary = result[0] if result else {"total_sales": 0, "total_revenue": 0, "record_count": 0}
            
            await websocket.send_json({
                "type": "data_refresh",
                "data_type": "sales_summary",
                "data": {
                    "total_sales": summary.get("total_sales", 0),
                    "total_revenue": summary.get("total_revenue", 0),
                    "record_count": summary.get("record_count", 0)
                },
                "timestamp": datetime.now(timezone.utc).isoformat()
            })
        
        elif data_type == "recent_activity":
            # Get recent activity
            activities = await db.audit_logs.find(
                {"tenant_id": tenant_id}
            ).sort("timestamp", -1).limit(10).to_list(10)
            
            await websocket.send_json({
                "type": "data_refresh",
                "data_type": "recent_activity",
                "data": [
                    {k: v for k, v in a.items() if k != "_id"} for a in activities
                ],
                "timestamp": datetime.now(timezone.utc).isoformat()
            })
        
        elif data_type == "model_status":
            # Get ML model status
            local_model = await db.local_models.find_one({"tenant_id": tenant_id}, {"_id": 0})
            global_model = await db.global_model.find_one({}, {"_id": 0})
            
            await websocket.send_json({
                "type": "data_refresh",
                "data_type": "model_status",
                "data": {
                    "local_model": local_model,
                    "global_model": global_model
                },
                "timestamp": datetime.now(timezone.utc).isoformat()
            })
    
    except Exception as e:
        logger.error(f"Error pushing data: {str(e)}")
        await websocket.send_json({
            "type": "error",
            "message": f"Failed to refresh {data_type}",
            "timestamp": datetime.now(timezone.utc).isoformat()
        })


# ============== REST ENDPOINTS FOR COLLABORATION STATE ==============

@router.get("/api/tenant/{tenant_id}/collaboration/status")
async def get_collaboration_status(tenant_id: str, user: dict = Depends(get_current_user)):
    """Get current collaboration status for tenant"""
    await verify_tenant_access(user, tenant_id)
    
    online_users = ws_manager.get_online_users(tenant_id)
    connection_count = ws_manager.get_connection_count(tenant_id)
    
    # Get recent activity
    recent_activity = await db.audit_logs.find(
        {"tenant_id": tenant_id}
    ).sort("timestamp", -1).limit(5).to_list(5)
    
    return {
        "online_users": online_users,
        "connection_count": connection_count,
        "recent_activity": [
            {
                "action": a.get("action"),
                "user_id": a.get("user_id"),
                "timestamp": a.get("timestamp"),
                "details": a.get("details", {})
            }
            for a in recent_activity
        ],
        "timestamp": datetime.now(timezone.utc).isoformat()
    }


@router.post("/api/tenant/{tenant_id}/collaboration/notify")
async def send_notification(
    tenant_id: str, 
    notification_type: str = Query(...),
    message: str = Query(...),
    user: dict = Depends(get_current_user)
):
    """Send notification to all users in tenant"""
    await verify_tenant_access(user, tenant_id)
    
    await ws_manager.broadcast_to_tenant(tenant_id, {
        "type": "notification",
        "notification_type": notification_type,
        "message": message,
        "from": user.get("name", user.get("email")),
        "timestamp": datetime.now(timezone.utc).isoformat()
    })
    
    return {"message": "Notification sent", "recipients": ws_manager.get_connection_count(tenant_id)}
