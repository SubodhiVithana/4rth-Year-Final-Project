"""Utils package initialization"""
from .database import db, client, logger, JWT_SECRET, JWT_ALGORITHM, JWT_EXPIRATION_HOURS
from .database import RESEND_API_KEY, SENDER_EMAIL, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM
from .helpers import (
    generate_registration_no, generate_keypair, generate_challenge, 
    verify_proof, create_jwt_token, get_current_user, verify_tenant_access, 
    log_activity, security
)
from .websocket_manager import ws_manager, ConnectionManager
