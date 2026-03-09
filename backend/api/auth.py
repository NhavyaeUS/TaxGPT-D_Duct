from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr

from backend.database.users_db import create_or_get_user


router = APIRouter()


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    user_id: str
    name: str


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest) -> LoginResponse:
    user = create_or_get_user(payload.email, payload.password)
    if not user:
        raise HTTPException(status_code=400, detail="Unable to create or fetch user")
    return LoginResponse(user_id=user["user_id"], name=user.get("name", ""))  # type: ignore[arg-type]

