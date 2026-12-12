from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime
from datetime import datetime
from app.core.database import Base


class CompanySettings(Base):
    __tablename__ = "company_settings"

    id = Column(Integer, primary_key=True, index=True, default=1)
    company_name = Column(String(200), default="TERMIL COMERCIAL")
    address = Column(String(300), default="Rua Direita do Cazenga, Luanda")
    nif = Column(String(50), default="5417098765")
    phone = Column(String(50), default="+244 923 000 000")
    logo = Column(Text, nullable=True)
    footer = Column(Text, default="Documento processado por programa validado — Regime Geral de IVA (14%)")
    thank_you = Column(String(200), default="Obrigado pela sua preferência!")
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)
