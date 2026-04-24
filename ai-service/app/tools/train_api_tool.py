"""
Train API Tool
Queries Indian Railways / IRCTC for train schedules.
Production: use RailwayAPI.com or official IRCTC partner API.
This module has a full mock that returns realistic Maharashtra train data.
"""
import httpx
from loguru import logger
from datetime import datetime


# Mock train database — common Maharashtra routes
TRAIN_DATABASE = [
    {
        "from_patterns": ["malegaon", "niphad", "manmad"],
        "to_patterns":   ["mumbai", "cst", "ltt", "dadar"],
        "trains": [
            {"name": "Tapovan Express (12134)",    "departure": "06:05 AM", "arrival": "11:45 AM", "duration": "5h 40m", "fare": 185, "class": "2S"},
            {"name": "Panchavati Express (12102)", "departure": "07:20 AM", "arrival": "13:10 PM", "duration": "5h 50m", "fare": 175, "class": "SL"},
            {"name": "Devagiri Express (17058)",   "departure": "21:30 PM", "arrival": "04:10 AM", "duration": "6h 40m", "fare": 205, "class": "SL"},
        ],
    },
    {
        "from_patterns": ["dhule"],
        "to_patterns":   ["mumbai", "cst", "ltt"],
        "trains": [
            {"name": "Nandurbar Express (11095)", "departure": "07:00 AM", "arrival": "13:30 PM", "duration": "6h 30m", "fare": 210, "class": "2S"},
            {"name": "Surat Mumbai Express",      "departure": "09:15 AM", "arrival": "16:00 PM", "duration": "6h 45m", "fare": 195, "class": "SL"},
        ],
    },
    {
        "from_patterns": ["nashik", "nashik road"],
        "to_patterns":   ["mumbai", "cst", "dadar"],
        "trains": [
            {"name": "Panchavati Express (12102)",  "departure": "06:20 AM", "arrival": "09:10 AM", "duration": "2h 50m", "fare": 100, "class": "2S"},
            {"name": "Tapovan Express (12134)",     "departure": "07:35 AM", "arrival": "10:25 AM", "duration": "2h 50m", "fare": 110, "class": "2S"},
            {"name": "Intercity Express",           "departure": "13:40 PM", "arrival": "16:45 PM", "duration": "3h 05m", "fare": 95,  "class": "2S"},
        ],
    },
    {
        "from_patterns": ["pune"],
        "to_patterns":   ["mumbai", "cst", "dadar"],
        "trains": [
            {"name": "Deccan Queen (12123)",      "departure": "07:15 AM", "arrival": "10:25 AM", "duration": "3h 10m", "fare": 130, "class": "CC"},
            {"name": "Shatabdi Express (12027)",  "departure": "09:50 AM", "arrival": "12:40 PM", "duration": "2h 50m", "fare": 520, "class": "CC"},
            {"name": "Pragati Express (12123)",   "departure": "05:55 AM", "arrival": "09:00 AM", "duration": "3h 05m", "fare": 115, "class": "2S"},
        ],
    },
    {
        "from_patterns": ["aurangabad"],
        "to_patterns":   ["mumbai", "ltt", "cst"],
        "trains": [
            {"name": "Aurangabad Express (11401)", "departure": "21:55 PM", "arrival": "06:05 AM", "duration": "8h 10m", "fare": 255, "class": "SL"},
            {"name": "Janshatabdi (12071)",        "departure": "05:35 AM", "arrival": "11:40 AM", "duration": "6h 05m", "fare": 345, "class": "CC"},
        ],
    },
]


def _match_route(from_place: str, to_place: str) -> list[dict]:
    from_lower = from_place.lower()
    to_lower   = to_place.lower()
    for route in TRAIN_DATABASE:
        from_match = any(p in from_lower for p in route["from_patterns"])
        to_match   = any(p in to_lower   for p in route["to_patterns"])
        if from_match and to_match:
            return route["trains"]
    return []


async def search_trains(from_village: str, to_hospital: str, date: str) -> list[dict]:
    """
    Search for available trains on a given date.
    Returns list of train option dicts.
    """
    try:
        # Real IRCTC API call would go here:
        # async with httpx.AsyncClient() as client:
        #     r = await client.get(
        #         "https://railwayapi.com/api/trains-between-stations/",
        #         params={"from_station": from_code, "to_station": to_code,
        #                 "date": date, "apikey": settings.RAILWAY_API_KEY}
        #     )
        #     return r.json()["trains"]

        trains = _match_route(from_village, to_hospital)
        if not trains:
            logger.info(f"No train data for {from_village}→{to_hospital}, using generic fallback")
            trains = [
                {"name": f"{from_village} → {to_hospital} Express", "departure": "06:10 AM",
                 "arrival": "11:30 AM", "duration": "5h 20m", "fare": 180, "class": "2S"},
                {"name": f"Night Train to {to_hospital}",            "departure": "22:00 PM",
                 "arrival": "05:30 AM", "duration": "7h 30m", "fare": 165, "class": "SL"},
            ]
        logger.info(f"Found {len(trains)} trains for {from_village}→{to_hospital}")
        return trains

    except Exception as e:
        logger.error(f"Train API error: {e}")
        return []


async def search_buses(from_village: str, to_hospital: str, date: str) -> list[dict]:
    """
    Search MSRTC / state bus services.
    """
    return [
        {"name": f"MSRTC Semi-Luxury — {from_village}", "departure": "07:00 AM",
         "arrival": "—", "duration": "6h 45m", "fare": 220, "type": "bus"},
        {"name": f"MSRTC Ordinary — {from_village}",    "departure": "05:30 AM",
         "arrival": "—", "duration": "7h 30m", "fare": 175, "type": "bus"},
    ]
