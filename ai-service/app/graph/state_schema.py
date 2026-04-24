from typing import TypedDict, Annotated, List, Optional, Dict, Any
from langgraph.graph.message import add_messages


class TransportOption(TypedDict):
    id: int
    name: str
    icon: str
    type: str
    fare: float
    standard_fare: float
    duration: str
    departure: str
    arrival: str
    provider: str
    scam_warning: Optional[float]


class AccommodationOption(TypedDict):
    id: int
    name: str
    type: str
    distance: str
    price_per_night: float
    rating: float
    verified: bool
    phone: str
    address: str
    amenities: List[str]


class TriageResult(TypedDict):
    severity: str
    recommended_department: str
    urgency: str
    notes: str


class SecurityResult(TypedDict):
    identity_verified: bool
    aadhaar_verified: bool
    fast_pass_token: Optional[str]
    qr_payload: Optional[str]
    error: Optional[str]


class PatientJourneyState(TypedDict):
    patient_id: str
    patient_name: str
    from_village: str
    to_hospital: str
    appointment_date: str
    appointment_time: Optional[str]
    patients_count: int
    special_needs: Optional[str]
    language: str
    voice_transcript: Optional[str]

    triage_result: Optional[TriageResult]
    transport_options: Optional[List[TransportOption]]
    selected_transport: Optional[TransportOption]
    accommodation_options: Optional[List[AccommodationOption]]
    selected_accommodation: Optional[AccommodationOption]
    scam_flags: Optional[List[Dict[str, Any]]]
    security_result: Optional[SecurityResult]

    current_agent: str
    completed_agents: List[str]
    errors: List[str]
    job_id: str

    messages: Annotated[list, add_messages]

    itinerary_id: Optional[str]
    fast_pass_token: Optional[str]
    status: str
