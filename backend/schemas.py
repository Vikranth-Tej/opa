from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, EmailStr, field_validator


# ── User ──────────────────────────────────────────────────────────────────
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: Optional[str] = "user"

    @field_validator("password")
    @classmethod
    def password_min_length(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters.")
        return v


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    role: str
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class RoleUpdate(BaseModel):
    role: str


# ── Product ───────────────────────────────────────────────────────────────
class ProductBase(BaseModel):
    name: str
    category: str
    price: Decimal
    description: str
    stock: Optional[int] = 50
    image_url: str


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    price: Optional[Decimal] = None
    description: Optional[str] = None
    stock: Optional[int] = None
    image_url: Optional[str] = None


class ProductResponse(ProductBase):
    id: int
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


# ── Order ─────────────────────────────────────────────────────────────────
class OrderItemCreate(BaseModel):
    productId: int
    quantity: int = 1
    price: Decimal


class OrderCreate(BaseModel):
    items: List[OrderItemCreate]
    totalAmount: Optional[Decimal] = None


class OrderResponse(BaseModel):
    id: int
    user_id: int
    total_amount: Decimal
    status: str
    created_at: Optional[datetime] = None
    user_name: Optional[str] = None
    user_email: Optional[str] = None

    model_config = {"from_attributes": True}


# ── Admin stats ───────────────────────────────────────────────────────────
class AdminStatsResponse(BaseModel):
    totalUsers: int
    adminCount: int
    customerCount: int
    totalProducts: int
    totalInventoryUnits: int
    totalOrders: int
    totalRevenue: Decimal
