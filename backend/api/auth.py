"""
JWT authentication: login, token refresh, dependency for protected routes.
"""
from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from pydantic import BaseModel

from backend.config import settings

router = APIRouter(prefix="/auth", tags=["auth"])
security = HTTPBearer(auto_error=False)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenData(BaseModel):
    sub: Optional[str] = None
    exp: Optional[datetime] = None


def create_access_token(subject: str) -> str:
    expire = datetime.utcnow() + timedelta(minutes=settings.jwt_expire_minutes)
    to_encode = {"sub": subject, "exp": expire}
    return jwt.encode(to_encode, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_token(token: str) -> Optional[TokenData]:
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
        return TokenData(sub=payload.get("sub"), exp=datetime.fromtimestamp(payload["exp"]))
    except jwt.PyJWTError:
        return None


async def get_current_user_id(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
) -> Optional[str]:
    """Dependency: return user_id from JWT or None if no auth."""
    if not credentials:
        return None
    data = decode_token(credentials.credentials)
    return data.sub if data else None


@router.post("/token", response_model=Token)
def login(body: LoginRequest):
    """Issue JWT for username/password. (Demo: accept any username with password 'demo'.)"""
    if body.password != "demo":
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_access_token(subject=body.username)
    return Token(access_token=token)


@router.get("/me")
def me(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)):
    """Return current user from JWT."""
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    data = decode_token(credentials.credentials)
    if not data or not data.sub:
        raise HTTPException(status_code=401, detail="Invalid token")
    return {"user_id": data.sub}
