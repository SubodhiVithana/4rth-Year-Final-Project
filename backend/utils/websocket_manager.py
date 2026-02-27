"""
WebSocket Connection Manager
============================
Enhanced WebSocket manager for real-time collaboration features.
Supports multi-user presence, activity notifications, and live updates.
"""

from fastapi import WebSocket
from typing import Dict, List, Set
from datetime import datetime, timezone
import json
import asyncio


class ConnectionManager:
    """
    Enhanced WebSocket Connection Manager for Real-time Collaboration
    
    Features:
    - Per-tenant connection tracking
    - User presence management (who's online)
    - Activity broadcasting (data changes, model updates)
    - Cursor/selection sharing for collaboration
    - Heartbeat/ping support
    """
    
    def __init__(self):
        # tenant_id -> list of WebSocket connections
        self.active_connections: Dict[str, List[WebSocket]] = {}
        # tenant_id -> set of user emails currently online
        self.online_users: Dict[str, Set[str]] = {}
        # websocket -> user info mapping
        self.connection_info: Dict[WebSocket, dict] = {}
    
    async def connect(self, websocket: WebSocket, tenant_id: str, user_email: str, user_name: str):
        """Accept connection and register user presence"""
        await websocket.accept()
        
        if tenant_id not in self.active_connections:
            self.active_connections[tenant_id] = []
            self.online_users[tenant_id] = set()
        
        self.active_connections[tenant_id].append(websocket)
        self.online_users[tenant_id].add(user_email)
        
        # Store connection info for later reference
        self.connection_info[websocket] = {
            "tenant_id": tenant_id,
            "email": user_email,
            "name": user_name,
            "connected_at": datetime.now(timezone.utc).isoformat()
        }
        
        # Broadcast user joined notification
        await self.broadcast_to_tenant(tenant_id, {
            "type": "user_joined",
            "user": user_name,
            "email": user_email,
            "online_count": len(self.online_users[tenant_id]),
            "online_users": list(self.online_users[tenant_id]),
            "timestamp": datetime.now(timezone.utc).isoformat()
        }, exclude=websocket)
    
    def disconnect(self, websocket: WebSocket, tenant_id: str):
        """Remove connection and update presence"""
        if tenant_id in self.active_connections:
            if websocket in self.active_connections[tenant_id]:
                self.active_connections[tenant_id].remove(websocket)
        
        # Get user info before removing
        user_info = self.connection_info.pop(websocket, {})
        user_email = user_info.get("email")
        
        if user_email and tenant_id in self.online_users:
            # Only remove from online users if no other connections from same user
            other_connections = [
                ws for ws in self.active_connections.get(tenant_id, [])
                if self.connection_info.get(ws, {}).get("email") == user_email
            ]
            if not other_connections:
                self.online_users[tenant_id].discard(user_email)
        
        return user_info
    
    async def broadcast_to_tenant(self, tenant_id: str, message: dict, exclude: WebSocket = None):
        """Send message to all connected clients of a tenant"""
        if tenant_id not in self.active_connections:
            return
        
        disconnected = []
        for connection in self.active_connections[tenant_id]:
            if connection == exclude:
                continue
            try:
                await connection.send_json(message)
            except Exception:
                disconnected.append(connection)
        
        # Clean up disconnected clients
        for ws in disconnected:
            self.disconnect(ws, tenant_id)
    
    async def send_to_user(self, tenant_id: str, user_email: str, message: dict):
        """Send message to specific user in a tenant"""
        if tenant_id not in self.active_connections:
            return
        
        for connection in self.active_connections[tenant_id]:
            info = self.connection_info.get(connection, {})
            if info.get("email") == user_email:
                try:
                    await connection.send_json(message)
                except Exception:
                    pass
    
    def get_online_users(self, tenant_id: str) -> List[str]:
        """Get list of online users for a tenant"""
        return list(self.online_users.get(tenant_id, set()))
    
    def get_connection_count(self, tenant_id: str) -> int:
        """Get number of active connections for a tenant"""
        return len(self.active_connections.get(tenant_id, []))
    
    async def broadcast_activity(self, tenant_id: str, activity_type: str, details: dict, triggered_by: str = None):
        """
        Broadcast activity notification to all tenant users
        
        Activity types:
        - data_uploaded: New data uploaded
        - model_trained: ML model training completed
        - experiment_run: New experiment executed
        - report_generated: Report created
        - federated_joined: Tenant joined federated round
        - settings_changed: Settings updated
        """
        message = {
            "type": "activity",
            "activity_type": activity_type,
            "details": details,
            "triggered_by": triggered_by,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        await self.broadcast_to_tenant(tenant_id, message)
    
    async def broadcast_data_update(self, tenant_id: str, update_type: str, data: dict):
        """
        Broadcast data updates for live dashboard refresh
        
        Update types:
        - sales_summary: Updated sales statistics
        - forecast_update: New forecast available
        - kpi_change: KPI values changed
        - model_metrics: ML model metrics updated
        """
        message = {
            "type": "data_update",
            "update_type": update_type,
            "data": data,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        await self.broadcast_to_tenant(tenant_id, message)


# Global WebSocket manager instance
ws_manager = ConnectionManager()
