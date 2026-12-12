from sqlalchemy import Column, Integer, String, DECIMAL, Boolean, DateTime
from datetime import datetime
from app.core.database import Base

class Customer(Base):
    __tablename__ = "customers"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    phone = Column(String(20))
    bi_number = Column(String(20), unique=True, index=True)
    nif = Column(String(20), nullable=True)
    credit_limit = Column(DECIMAL(12,2), default=0)
    total_debt = Column(DECIMAL(12,2), default=0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.now)