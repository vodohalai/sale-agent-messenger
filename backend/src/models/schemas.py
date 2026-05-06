from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class Product(BaseModel):
    id: str
    name_vi: str
    name_en: str
    description_vi: Optional[str] = None
    description_en: Optional[str] = None
    price: float
    currency: str = "VND"
    category: Optional[str] = None
    image_url: Optional[str] = None
    stock: int = 0

class ProductCreate(BaseModel):
    name_vi: str
    name_en: str
    description_vi: Optional[str] = None
    description_en: Optional[str] = None
    price: float
    currency: str = "VND"
    category: Optional[str] = None
    image_url: Optional[str] = None
    stock: int = 0

class ProductUpdate(BaseModel):
    name_vi: Optional[str] = None
    name_en: Optional[str] = None
    description_vi: Optional[str] = None
    description_en: Optional[str] = None
    price: Optional[float] = None
    currency: Optional[str] = None
    category: Optional[str] = None
    image_url: Optional[str] = None
    stock: Optional[int] = None

class Message(BaseModel):
    role: str
    content: str
    products_shared: Optional[List[str]] = None

class ChatRequest(BaseModel):
    message: str
    platform: str
    platform_user_id: str
    conversation_id: Optional[str] = None
    language: str = "vi"

class ChatResponse(BaseModel):
    response: str
    conversation_id: str
    products_shared: Optional[List[Product]] = None

class Conversation(BaseModel):
    id: str
    platform: str
    platform_user_id: str
    language: str = "vi"
    status: str = "active"
    created_at: str
    updated_at: str

class BroadcastCreate(BaseModel):
    title: str
    message: str
    target_platform: str = "all"
    scheduled_at: Optional[str] = None

class Broadcast(BaseModel):
    id: str
    title: str
    message: str
    target_platform: str
    sent_count: int = 0
    status: str = "pending"
    scheduled_at: Optional[str] = None
    created_at: str

class LoginRequest(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    token: str
    user: dict
