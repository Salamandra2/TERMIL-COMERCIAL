from pydantic import BaseModel, Field
from typing import Optional
from decimal import Decimal
from datetime import datetime, date

class ProductBase(BaseModel):
    name: str = Field(..., max_length=200)
    barcode: Optional[str] = Field(None, max_length=50)
    category: Optional[str] = Field(None, max_length=100)
    cost_price: Decimal = Field(..., ge=0)
    sale_price: Decimal = Field(..., ge=0)
    stock_quantity: Decimal = Field(default=0, ge=0)
    min_stock: Decimal = Field(default=0, ge=0)
    is_by_weight: bool = False
    vat_rate: Decimal = Field(default=14.00, ge=0, le=100)
    vat_exempt: bool = False
    expiry_date: Optional[date] = None

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    sale_price: Optional[Decimal] = Field(None, ge=0)
    stock_quantity: Optional[Decimal] = Field(None, ge=0)
    min_stock: Optional[Decimal] = Field(None, ge=0)
    cost_price: Optional[Decimal] = Field(None, ge=0)
    is_active: Optional[bool] = None

class Product(ProductBase):
    id: int
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True