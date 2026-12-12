from sqlalchemy import Column, Integer, String, DECIMAL, Boolean, DateTime, Date
from datetime import datetime
from app.core.database import Base

class Product(Base):
    __tablename__ = "products"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    barcode = Column(String(50), unique=True, index=True)
    category = Column(String(100))
    cost_price = Column(DECIMAL(12,2), nullable=False, default=0)
    sale_price = Column(DECIMAL(12,2), nullable=False, default=0)
    stock_quantity = Column(DECIMAL(10,3), default=0)
    min_stock = Column(DECIMAL(10,3), default=0)
    is_by_weight = Column(Boolean, default=False)
    vat_rate = Column(DECIMAL(5,2), default=14.00)
    vat_exempt = Column(Boolean, default=False)
    expiry_date = Column(Date, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.now)