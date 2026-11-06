"""Authentication validation schemas."""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field, ConfigDict


class UserRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=72)


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=72)


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    is_admin: bool
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class DevBypassRequest(BaseModel):
    role: str = Field(default="student", description="'student' or 'admin'")


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
