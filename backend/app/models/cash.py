from sqlalchemy import Column, Integer, String, DECIMAL, DateTime, Text
from datetime import datetime
from app.core.database import Base

class CashSession(Base):
    __tablename__ = "cash_sessions"
    
    id = Column(Integer, primary_key=True, index=True)
    cashier_id = Column(Integer, nullable=False)
    opening_balance = Column(DECIMAL(12,2), default=0)
    opening_time = Column(DateTime, default=datetime.now)
    closing_balance = Column(DECIMAL(12,2), nullable=True)
    closing_time = Column(DateTime, nullable=True)
    expected_balance = Column(DECIMAL(12,2), nullable=True)
    difference = Column(DECIMAL(12,2), nullable=True)
    status = Column(String(20), default="open")
    notes = Column(Text, nullable=True)

class CashMovement(Base):
    __tablename__ = "cash_movements"
    
    id = Column(Integer, primary_key=True, index=True)
    cash_session_id = Column(Integer, nullable=False)
    movement_type = Column(String(20), nullable=False)
    amount = Column(DECIMAL(12,2), nullable=False)
    reason = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.now)