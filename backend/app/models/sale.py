from sqlalchemy import Column, Integer, String, DECIMAL, Boolean, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base


class Sale(Base):
    __tablename__ = "sales"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, nullable=True)
    customer_name = Column(String(200), nullable=True)
    sale_date = Column(DateTime, default=datetime.now)
    subtotal = Column(DECIMAL(12,2), nullable=False, default=0)
    vat_amount = Column(DECIMAL(12,2), default=0)
    discount_amount = Column(DECIMAL(12,2), default=0)
    total_amount = Column(DECIMAL(12,2), nullable=False, default=0)
    payment_method = Column(String(50), nullable=False)
    is_credit = Column(Boolean, default=False)
    credit_paid = Column(DECIMAL(12,2), default=0)
    sale_type = Column(String(20), default="venda")
    invoice_number = Column(String(50), unique=True, index=True)
    cashier_id = Column(Integer)
    status = Column(String(20), default="completed")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.now)

    # Relacionamentos
    items = relationship("SaleItem", back_populates="sale", cascade="all, delete-orphan")
    payments = relationship("SalePayment", back_populates="sale", cascade="all, delete-orphan")


class SaleItem(Base):
    __tablename__ = "sale_items"

    id = Column(Integer, primary_key=True, index=True)
    sale_id = Column(Integer, ForeignKey("sales.id"), nullable=False)
    product_id = Column(Integer, nullable=False)
    product_name = Column(String(200), nullable=True)
    quantity = Column(DECIMAL(10,3), nullable=False)
    unit_price = Column(DECIMAL(12,2), nullable=False)
    vat_rate = Column(DECIMAL(5,2), default=0)
    vat_amount = Column(DECIMAL(12,2), default=0)
    total_price = Column(DECIMAL(12,2), nullable=False)
    is_by_weight = Column(Boolean, default=False)
    weight_kg = Column(DECIMAL(10,3), nullable=True)

    sale = relationship("Sale", back_populates="items")


class SalePayment(Base):
    __tablename__ = "sale_payments"

    id = Column(Integer, primary_key=True, index=True)
    sale_id = Column(Integer, ForeignKey("sales.id"), nullable=False)
    payment_type = Column(String(30), nullable=False)
    amount = Column(DECIMAL(12,2), nullable=False)
    reference = Column(String(100), nullable=True)
    change_given = Column(DECIMAL(12,2), default=0)

    sale = relationship("Sale", back_populates="payments")
