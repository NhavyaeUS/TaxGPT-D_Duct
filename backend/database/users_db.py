import json
import uuid
from pathlib import Path
from typing import Any, Dict, Optional


BASE_DIR = Path(__file__).resolve().parent
USERS_FILE = BASE_DIR / "users.json"


def _ensure_file() -> None:
    if not USERS_FILE.exists():
        USERS_FILE.parent.mkdir(parents=True, exist_ok=True)
        USERS_FILE.write_text(json.dumps({"users": []}, indent=2), encoding="utf-8")


def _load() -> Dict[str, Any]:
    _ensure_file()
    with USERS_FILE.open("r", encoding="utf-8") as f:
        try:
            data = json.load(f)
        except json.JSONDecodeError:
            data = {"users": []}
    if "users" not in data or not isinstance(data["users"], list):
        data["users"] = []
    return data


def _save(data: Dict[str, Any]) -> None:
    USERS_FILE.write_text(json.dumps(data, indent=2), encoding="utf-8")


def get_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
    data = _load()
    for user in data["users"]:
        if user.get("user_id") == user_id:
            return user
    return None


def get_user_by_email(email: str) -> Optional[Dict[str, Any]]:
    data = _load()
    for user in data["users"]:
        if user.get("email") == email:
            return user
    return None


def create_or_get_user(email: str, password: str) -> Dict[str, Any]:
    data = _load()
    existing = get_user_by_email(email)
    if existing:
        return existing

    # Simple default profile so the app works out-of-the-box
    user = {
        "user_id": str(uuid.uuid4()),
        "name": email.split("@")[0].title() if "@" in email else "User",
        "email": email,
        "password": password,
        "income": 1_200_000,  # 12L
        "employment_type": "salaried",
        "tax_regime": "new",
        "80C_used": 95_000,
        "80D_used": 25_000,
        "NPS_used": 0,
        "rent_paid": 84_000,
    }
    data["users"].append(user)
    _save(data)
    return user


def update_user_profile(user_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    data = _load()
    for idx, user in enumerate(data["users"]):
        if user.get("user_id") == user_id:
            merged = {**user, **updates}
            data["users"][idx] = merged
            _save(data)
            return merged
    return None

