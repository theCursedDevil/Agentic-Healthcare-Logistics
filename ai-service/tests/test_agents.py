"""
AI Service — Unit Tests
Run: pytest tests/ -v
"""
import pytest
import asyncio

# ── Triage Agent tests ─────────────────────────────────────────────
class TestTriageAgent:
    @pytest.mark.asyncio
    async def test_triage_fallback_severe(self, monkeypatch):
        from config import get_settings
        monkeypatch.setenv("LLM_PROVIDER", "none")
        get_settings.cache_clear()
        from app.agents.triage_agent import _run_triage
        state = {
            "patient_id": "test-001", "patient_name": "Test Patient",
            "from_village": "Malegaon", "to_hospital": "AIIMS Mumbai",
            "appointment_date": "2024-04-01", "appointment_time": "10:00",
            "patients_count": 1, "special_needs": "chest pain breathless",
            "language": "en-IN", "voice_transcript": "",
            "triage_result": None, "transport_options": None,
            "selected_transport": None, "accommodation_options": None,
            "selected_accommodation": None, "scam_flags": None,
            "security_result": None, "current_agent": "triage",
            "completed_agents": [], "errors": [], "job_id": "test-job-1",
            "messages": [], "itinerary_id": None, "fast_pass_token": None, "status": "running",
        }
        result = await _run_triage(state)
        get_settings.cache_clear()
        assert result["severity"] in ["severe", "critical"]
        assert result["recommended_department"] != ""

    @pytest.mark.asyncio
    async def test_triage_fallback_mild(self, monkeypatch):
        from config import get_settings
        monkeypatch.setenv("LLM_PROVIDER", "none")
        get_settings.cache_clear()
        from app.agents.triage_agent import _run_triage
        state = {
            "patient_id": "test-002", "patient_name": "Test Patient",
            "from_village": "Nashik", "to_hospital": "KEM Hospital",
            "appointment_date": "2024-04-05", "appointment_time": "09:00",
            "patients_count": 1, "special_needs": "routine checkup",
            "language": "en-IN", "voice_transcript": "",
            "triage_result": None, "transport_options": None,
            "selected_transport": None, "accommodation_options": None,
            "selected_accommodation": None, "scam_flags": None,
            "security_result": None, "current_agent": "triage",
            "completed_agents": [], "errors": [], "job_id": "test-job-2",
            "messages": [], "itinerary_id": None, "fast_pass_token": None, "status": "running",
        }
        result = await _run_triage(state)
        get_settings.cache_clear()
        assert result["severity"] in ["mild", "moderate"]


# ── Scam Detector tests ────────────────────────────────────────────
class TestScamDetector:
    def test_scam_flag_above_threshold(self):
        from app.agents.scam_detector_agent import _analyse, SCAM_THRESHOLD
        # Standard cab fare for 280 km = 14.0 * 280 + 50 = 3970 INR; 6000 is ~51.1% over
        option = {"id": 1, "name": "Private Cab", "type": "cab", "fare": 6000,
                  "standard_fare": 0, "scam_warning": None}
        flag = _analyse(option, 280.0)
        assert flag is not None
        assert flag["overprice_percent"] > SCAM_THRESHOLD

    def test_no_flag_for_fair_price(self):
        from app.agents.scam_detector_agent import _analyse
        option = {"id": 2, "name": "MSRTC Bus", "type": "bus", "fare": 200,
                  "standard_fare": 0, "scam_warning": None}
        flag = _analyse(option, 280.0)
        # 200 fare for 280 km bus should be ~336 standard — 200 is UNDER, no flag
        assert flag is None


# ── Maps Tool tests ────────────────────────────────────────────────
class TestMapsTool:
    @pytest.mark.asyncio
    async def test_known_distance(self):
        from app.tools.maps_tool import get_distance_km
        dist = await get_distance_km("malegaon", "aiims mumbai")
        assert dist == 278.0

    @pytest.mark.asyncio
    async def test_fallback_distance(self):
        from app.tools.maps_tool import get_distance_km
        dist = await get_distance_km("unknown_village", "unknown_hospital")
        assert dist == 300.0  # default fallback


# ── Security Agent tests ───────────────────────────────────────────
class TestSecurityAgent:
    def test_rsa_key_generation(self):
        from app.agents.security_agent import _get_rsa_keys, _sign_payload
        priv, pub = _get_rsa_keys()
        assert priv is not None
        assert pub is not None

    def test_sign_payload(self):
        from app.agents.security_agent import _sign_payload
        payload = {"token": "TEST-123", "patient_id": "p001", "hospital": "AIIMS"}
        signature = _sign_payload(payload)
        assert len(signature) > 50
        assert isinstance(signature, str)

    def test_get_public_key_pem(self):
        from app.agents.security_agent import get_public_key_pem
        pem = get_public_key_pem()
        assert pem.startswith("-----BEGIN PUBLIC KEY-----")


# ── Train API Tool tests ───────────────────────────────────────────
class TestTrainTool:
    @pytest.mark.asyncio
    async def test_search_known_route(self):
        from app.tools.train_api_tool import search_trains
        trains = await search_trains("malegaon", "aiims mumbai", "2024-04-01")
        assert len(trains) >= 1
        assert "fare" in trains[0]
        assert "departure" in trains[0]

    @pytest.mark.asyncio
    async def test_search_unknown_route_fallback(self):
        from app.tools.train_api_tool import search_trains
        trains = await search_trains("unknown_village", "unknown_hospital", "2024-04-01")
        assert len(trains) >= 1  # Should always return fallback

# ── Hospital Tool tests ────────────────────────────────────────────
import pytest

class TestHospitalTool:
    @pytest.mark.asyncio
    async def test_get_known_hospital(self):
        from app.tools.hospital_tool import get_hospital_info
        info = await get_hospital_info("aiims mumbai")
        assert "official_name" in info
        assert "departments" in info
        assert len(info["departments"]) > 0

    @pytest.mark.asyncio
    async def test_get_unknown_hospital_fallback(self):
        from app.tools.hospital_tool import get_hospital_info
        info = await get_hospital_info("Random Hospital XYZ")
        assert "official_name" in info


# ── LLM Provider (Groq / Ollama) tests ─────────────────────────────
class TestLLMProvider:
    def test_strip_code_fences(self):
        from app.tools.llm_provider import _strip_code_fences
        raw = '```json\n{"severity": "mild"}\n```'
        assert _strip_code_fences(raw) == '{"severity": "mild"}'

    def test_provider_selection_groq_and_ollama(self, monkeypatch):
        from config import get_settings
        from app.tools.llm_provider import get_active_provider_name, get_llm_candidates

        get_settings.cache_clear()
        monkeypatch.setenv("LLM_PROVIDER", "groq")
        monkeypatch.setenv("GROQ_API_KEY", "gsk_test_real_key_123456")
        assert get_active_provider_name() == "groq"
        candidates = get_llm_candidates()
        assert [name for name, _ in candidates] == ["groq"]

        get_settings.cache_clear()
        monkeypatch.setenv("LLM_PROVIDER", "ollama")
        monkeypatch.delenv("GROQ_API_KEY", raising=False)
        assert get_active_provider_name() == "ollama"
        candidates = get_llm_candidates()
        assert [name for name, _ in candidates] == ["ollama"]

        get_settings.cache_clear()
        monkeypatch.setenv("LLM_PROVIDER", "none")
        assert get_active_provider_name() == "rule-based"
        assert get_llm_candidates() == []
        get_settings.cache_clear()
