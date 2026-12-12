from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class CompanySettingsBase(BaseModel):
    company_name: Optional[str] = None
    address: Optional[str] = None
    nif: Optional[str] = None
    phone: Optional[str] = None
    logo: Optional[str] = None
    footer: Optional[str] = None
    thank_you: Optional[str] = None


class CompanySettings(CompanySettingsBase):
    id: int
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
