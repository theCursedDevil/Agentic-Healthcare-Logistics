"""
Security Agent — LangGraph node
Simulates Aadhaar/ABHA identity verification.
Signs QR payload with RSA-2048 private key.
Generates single-use Fast Pass token with TTL.
"""
import uuid
import json
import base64
from datetime import datetime, timedelta
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.backends import default_backend
from loguru import logger
from app.graph.state_schema import PatientJourneyState, SecurityResult

# ── In-memory RSA key pair (in prod: load from HSM / PII Vault) ─────
_private_key = None
_public_key  = None


def _get_rsa_keys():
    global _private_key, _public_key
    if _private_key is None:
        _private_key = rsa.generate_private_key(
            public_exponent=65537,
            key_size=2048,
            backend=default_backend(),
        )
        _public_key = _private_key.public_key()
        logger.info("RSA-2048 key pair generated")
    return _private_key, _public_key


def _sign_payload(payload: dict) -> str:
    """RSA-2048 PSS sign a JSON payload → base64 signature."""
    priv, _ = _get_rsa_keys()
    message  = json.dumps(payload, sort_keys=True).encode("utf-8")
    sig = priv.sign(
        message,
        padding.PSS(
            mgf=padding.MGF1(hashes.SHA256()),
            salt_length=padding.PSS.MAX_LENGTH,
        ),
        hashes.SHA256(),
    )
    return base64.b64encode(sig).decode("utf-8")


def get_public_key_pem() -> str:
    """Return public key PEM — hospital scanner uses this to verify."""
    _, pub = _get_rsa_keys()
    return pub.public_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PublicFormat.SubjectPublicKeyInfo,
    ).decode("utf-8")


async def _verify_aadhaar(patient_id: str) -> dict:
    """
    Simulates UIDAI Aadhaar OTP verification.
    Production: call https://resident.uidai.gov.in/web/resident/verify
    """
    return {
        "verified": True,
        "aadhaar_last4": "XXXX",
        "abha_id": f"ABHA-{patient_id[:8].upper()}",
        "name_match": True,
    }


async def security_node(state: PatientJourneyState) -> PatientJourneyState:
    logger.info(f"[{state['job_id']}] Security Agent started")
    state["current_agent"] = "security"

    try:
        # Step 1 — Aadhaar identity verification
        identity = await _verify_aadhaar(state["patient_id"])
        logger.info(f"[{state['job_id']}] Identity verified: {identity['abha_id']}")

        # Step 2 — Build token payload
        token      = f"HC-{uuid.uuid4().hex[:20].upper()}"
        issued_at  = datetime.utcnow()
        expires_at = issued_at + timedelta(days=3)

        qr_payload = {
            "token":            token,
            "patient_id":       state["patient_id"],
            "patient_name":     state["patient_name"],
            "hospital":         state["to_hospital"],
            "from_village":     state["from_village"],
            "appointment_date": state["appointment_date"],
            "appointment_time": state.get("appointment_time", ""),
            "issued_at":        issued_at.isoformat(),
            "expires_at":       expires_at.isoformat(),
        }

        # Step 3 — RSA-2048 sign
        signature = _sign_payload(qr_payload)
        logger.info(f"[{state['job_id']}] QR payload signed with RSA-2048")

        state["security_result"] = SecurityResult(
            identity_verified=True,
            aadhaar_verified=True,
            fast_pass_token=token,
            qr_payload=json.dumps(qr_payload),
            error=None,
        )
        state["fast_pass_token"] = token
        state["completed_agents"].append("security")
        logger.info(f"[{state['job_id']}] Fast Pass issued: {token}")

    except Exception as e:
        logger.error(f"[{state['job_id']}] Security Agent failed: {e}")
        state["errors"].append(f"security: {str(e)}")
        state["security_result"] = SecurityResult(
            identity_verified=False,
            aadhaar_verified=False,
            fast_pass_token=None,
            qr_payload=None,
            error=str(e),
        )

    return state
