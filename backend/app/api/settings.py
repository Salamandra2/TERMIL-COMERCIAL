from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_active_user, require_role
from app.models.settings import CompanySettings as CompanySettingsModel
from app.schemas.settings import CompanySettings, CompanySettingsBase

router = APIRouter()


def _get_settings(db: Session) -> CompanySettingsModel:
    settings = db.query(CompanySettingsModel).filter(CompanySettingsModel.id == 1).first()
    if not settings:
        settings = CompanySettingsModel(id=1)
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


@router.get("/company", response_model=CompanySettings)
def get_company(db: Session = Depends(get_db)):
    """Retorna os dados da empresa (usado no cabeçalho de faturas/recibos)"""
    return _get_settings(db)


@router.put("/company", response_model=CompanySettings)
def update_company(
    data: CompanySettingsBase,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(["admin"])),
):
    """Atualiza os dados da empresa (apenas admin)"""
    settings = _get_settings(db)
    for field, value in data.dict(exclude_unset=True).items():
        setattr(settings, field, value)
    db.commit()
    db.refresh(settings)
    return settings
