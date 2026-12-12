from pydantic import BaseModel, Field
from typing import Optional
from decimal import Decimal
from datetime import datetime

class CustomerBase(BaseModel):
    name: str = Field(..., max_length=200)
    phone: Optional[str] = Field(None, max_length=20)
    bi_number: str = Field(..., max_length=20)
    nif: Optional[str] = Field(None, max_length=20)
    credit_limit: Decimal = Field(default=0, ge=0)

class CustomerCreate(CustomerBase):
    pass

class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    credit_limit: Optional[Decimal] = Field(None, ge=0)
    is_active: Optional[bool] = None

class Customer(CustomerBase):
    id: int
    total_debt: Decimal
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True