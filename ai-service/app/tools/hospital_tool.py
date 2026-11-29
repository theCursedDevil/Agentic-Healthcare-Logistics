"""
Hospital Tool
Looks up hospital metadata: departments, OPD timings, availability.
Production: integrate with NHA (National Health Authority) hospital registry.
"""
from loguru import logger
from app.graph.checkpointer import get_mongo_client
from config import get_settings

settings = get_settings()

# Curated hospital database for Maharashtra
HOSPITAL_DATABASE = {
    "aiims delhi": {
        "official_name":   "All India Institute of Medical Sciences, New Delhi",
        "address":         "Sri Aurobindo Marg, Ansari Nagar, New Delhi - 110029",
        "phone":           "+91 11 2658 8500",
        "emergency":       "+91 11 2658 8700",
        "opd_timings":     "Mon–Sat 08:00 AM – 01:00 PM",
        "departments":     ["Cardiology", "Oncology", "Orthopedics", "Neurology",
                            "General Surgery", "Pediatrics", "Gynecology", "ENT",
                            "Ophthalmology", "Dermatology", "General Medicine"],
        "nearest_station": "New Delhi",
        "nearest_bus":     "AIIMS Gate / Safdarjung",
        "has_dharamshala": True,
        "beds":            2478,
        "type":            "Government / AIIMS",
        "lat":             28.5672,
        "lng":             77.2100,
    },
    "aiims mumbai": {
        "official_name":   "All India Institute of Medical Sciences, Mumbai",
        "address":         "Opp. Marol Depot, Andheri East, Mumbai - 400093",
        "phone":           "+91 22 6540 0000",
        "emergency":       "+91 22 6540 0111",
        "opd_timings":     "Mon–Sat 08:00 AM – 01:00 PM",
        "departments":     ["Cardiology", "Oncology", "Orthopedics", "Neurology",
                            "General Surgery", "Pediatrics", "Gynecology", "ENT",
                            "Ophthalmology", "Dermatology", "General Medicine"],
        "nearest_station": "Andheri",
        "nearest_bus":     "Marol Depot",
        "has_dharamshala": True,
        "beds":            1300,
        "type":            "Government / AIIMS",
        "lat":             19.1141,
        "lng":             72.8715,
    },
    "kem hospital": {
        "official_name":   "King Edward Memorial Hospital",
        "address":         "Acharya Donde Marg, Parel, Mumbai - 400012",
        "phone":           "+91 22 2410 7000",
        "emergency":       "+91 22 2410 7070",
        "opd_timings":     "Mon–Sat 08:00 AM – 12:00 PM",
        "departments":     ["General Medicine", "Surgery", "Orthopedics", "Cardiology",
                            "Pediatrics", "Gynecology", "Neurology", "Psychiatry"],
        "nearest_station": "Parel",
        "nearest_bus":     "KEM Hospital stop",
        "has_dharamshala": True,
        "beds":            1800,
        "type":            "Government / Municipal",
        "lat":             19.0014,
        "lng":             72.8411,
    },
    "nair hospital": {
        "official_name":   "BYL Nair Charitable Hospital",
        "address":         "Dr. A.L. Nair Road, Mumbai Central, Mumbai - 400008",
        "phone":           "+91 22 2302 0000",
        "emergency":       "+91 22 2302 0111",
        "opd_timings":     "Mon–Sat 07:30 AM – 12:30 PM",
        "departments":     ["General Medicine", "Surgery", "Gynecology", "Orthopedics",
                            "ENT", "Ophthalmology", "Pediatrics", "Dermatology"],
        "nearest_station": "Mumbai Central",
        "nearest_bus":     "Nair Hospital stop",
        "has_dharamshala": True,
        "beds":            1500,
        "type":            "Government / Municipal",
        "lat":             18.9668,
        "lng":             72.8199,
    },
    "tata memorial hospital": {
        "official_name":   "Tata Memorial Hospital",
        "address":         "Dr. Ernest Borges Road, Parel, Mumbai - 400012",
        "phone":           "+91 22 2417 7000",
        "emergency":       "+91 22 2417 7000",
        "opd_timings":     "Mon–Fri 08:00 AM – 12:00 PM",
        "departments":     ["Oncology", "Radiation Therapy", "Surgical Oncology",
                            "Medical Oncology", "Pediatric Oncology", "Palliative Care"],
        "nearest_station": "Parel",
        "nearest_bus":     "Tata Memorial stop",
        "has_dharamshala": True,
        "beds":            629,
        "type":            "Government / Specialist",
        "lat":             19.0046,
        "lng":             72.8414,
    },
    "sassoon hospital pune": {
        "official_name":   "Sassoon General Hospital",
        "address":         "Jai Prakash Narayan Rd, Pune - 411001",
        "phone":           "+91 20 2612 8000",
        "emergency":       "+91 20 2612 8111",
        "opd_timings":     "Mon–Sat 08:00 AM – 01:00 PM",
        "departments":     ["General Medicine", "Surgery", "Pediatrics",
                            "Orthopedics", "Gynecology", "Psychiatry", "Neurology"],
        "nearest_station": "Pune Junction",
        "nearest_bus":     "Sassoon Hospital stop",
        "has_dharamshala": True,
        "beds":            1400,
        "type":            "Government",
        "lat":             18.5230,
        "lng":             73.8589,
    },
}


async def get_hospital_info(hospital_name: str) -> dict:
    """
    Fetch hospital metadata from MongoDB (or fallback to local database).
    """
    # Try MongoDB first
    try:
        db  = get_mongo_client()[settings.MONGO_DB_NAME]
        doc = await db.hospitals.find_one(
            {"$text": {"$search": hospital_name}},
            {"_id": 0}
        )
        if doc:
            return doc
    except Exception as e:
        logger.warning(f"MongoDB hospital lookup failed: {e}")

    # Fallback to local database
    key = hospital_name.lower().strip()
    for db_key, info in HOSPITAL_DATABASE.items():
        if db_key in key or key in db_key:
            return info

    # Generic response for unknown hospitals
    return {
        "official_name":   hospital_name,
        "address":         "Please call ahead for directions",
        "phone":           "Directory assistance: 1800-111-565",
        "emergency":       "Emergency: 108",
        "opd_timings":     "Usually 08:00 AM – 12:00 PM",
        "departments":     ["General Medicine"],
        "nearest_station": "Please confirm locally",
        "has_dharamshala": False,
        "type":            "Hospital",
    }


async def check_opd_availability(hospital_name: str, department: str, date: str) -> dict:
    """
    Check OPD slot availability. Production: integrate with hospital HIS.
    """
    return {
        "hospital":       hospital_name,
        "department":     department,
        "date":           date,
        "available_slots": 12,
        "token_required": True,
        "token_time":     "07:30 AM onwards",
        "note":           "Arrive 30 min before OPD opens to get an early token.",
    }
