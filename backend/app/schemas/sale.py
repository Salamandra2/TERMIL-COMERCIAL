from pydantic import BaseModel, Field, validator
from typing import Optional, List
from decimal import Decimal
from datetime import datetime

class SalePaymentItem(BaseModel):
    payment_type: str
    amount: Decimal = Field(..., ge=0)
    reference: Optional[str] = None

class SaleItemCreate(BaseModel):
    product_id: int
    quantity: Decimal = Field(..., gt=0)
    unit_price: Optional[Decimal] = None
    is_by_weight: bool = False
    weight_kg: Optional[Decimal] = None

class SaleCreate(BaseModel):
    customer_id: Optional[int] = None
    items: List[SaleItemCreate]
    payments: List[SalePaymentItem]
    discount_amount: Decimal = Field(default=0, ge=0)
    is_credit: bool = False
    notes: Optional[str] = None
    
    @validator('payments')
    def validate_payments(cls, v):
        if not v:
            raise ValueError("Pelo menos um método de pagamento é necessário")
        return v

class ChangeRequest(BaseModel):
    total_amount: Decimal = Field(..., ge=0)
    payments: List[SalePaymentItem]

class ChangeCalculation(BaseModel):
    total_received: Decimal
    change_due: Decimal
    payments: List[SalePaymentItem]

class SaleItemResponse(BaseModel):
    id: int
    product_id: int
    product_name: str
    quantity: Decimal
    unit_price: Decimal
    vat_rate: Decimal
    vat_amount: Decimal
    total_price: Decimal
    is_by_weight: bool
    weight_kg: Optional[Decimal]

    class Config:
        from_attributes = True

class SalePaymentResponse(SalePaymentItem):
    id: int
    change_given: Decimal = 0

    class Config:
        from_attributes = True

class Sale(BaseModel):
    id: int
    customer_id: Optional[int]
    customer_name: Optional[str]
    sale_date: datetime
    subtotal: Decimal
    vat_amount: Decimal
    discount_amount: Decimal
    total_amount: Decimal
    payment_method: str
    is_credit: bool
    credit_paid: Decimal
    sale_type: str
    invoice_number: str
    status: str
    notes: Optional[str]
    items: List[SaleItemResponse]
    payments: List[SalePaymentResponse]
    
    class Config:
        from_attributes = True