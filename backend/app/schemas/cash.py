from datetime import datetime
from pydantic import BaseModel, Field
from typing import Optional
from decimal import Decimal
from datetime import datetime

class CashSessionCreate(BaseModel):
    cashier_id: int
    opening_balance: Decimal = Field(default=0, ge=0)
    notes: Optional[str] = None

class CashSessionClose(BaseModel):
    closing_balance: Decimal = Field(..., ge=0)
    notes: Optional[str] = None

class CashSession(BaseModel):
    id: int
    cashier_id: int
    opening_balance: Decimal
    opening_time: datetime
    closing_balance: Optional[Decimal]
    closing_time: Optional[datetime]
    expected_balance: Optional[Decimal]
    difference: Optional[Decimal]
    status: str
    notes: Optional[str]
    
    class Config:
        from_attributes = True

class CashMovementCreate(BaseModel):
    cash_session_id: int
    movement_type: str
    amount: Decimal = Field(..., gt=0)
    reason: str = Field(..., max_length=200)

class CashMovement(BaseModel):
    id: int
    cash_session_id: int
    movement_type: str
    amount: Decimal
    reason: Optional[str]
    created_at: datetime
    
    class Config:
        from_attributes = True