from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.cash import CashSession, CashMovement
from app.schemas.cash import (
    CashSessionCreate,
    CashSession as CashSessionSchema,
    CashMovementCreate,
    CashMovement as CashMovementSchema,
)
from decimal import Decimal
from datetime import datetime

router = APIRouter()


@router.post("/session/open", response_model=CashSessionSchema)
def open_session(
    session_data: CashSessionCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    # Verificar se já existe sessão aberta
    existing = db.query(CashSession).filter(CashSession.status == "open").first()
    if existing:
        raise HTTPException(status_code=400, detail="Já existe uma sessão aberta")

    db_session = CashSession(
        opening_balance=session_data.opening_balance,
        cashier_id=current_user.id,
        notes=session_data.notes,
    )
    db.add(db_session)
    db.commit()
    db.refresh(db_session)
    return db_session


@router.get("/session/open", response_model=CashSessionSchema)
def get_open_session(db: Session = Depends(get_db)):
    session = db.query(CashSession).filter(CashSession.status == "open").first()
    if not session:
        raise HTTPException(status_code=404, detail="Nenhuma sessão aberta")
    return session


@router.post("/session/close/{session_id}")
def close_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    session = db.query(CashSession).filter(CashSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Sessão não encontrada")

    if session.cashier_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Apenas o caixa que abriu a sessão ou um admin pode fechá-la",
        )

    session.status = "closed"
    session.closing_time = datetime.now()
    db.commit()
    return {"message": "Sessão fechada com sucesso"}


# ============================================================
# Movimentações de caixa (item 10 - Semana 2)
# ============================================================


@router.post("/movements", response_model=CashMovementSchema)
def create_movement(
    movement: CashMovementCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Registra uma entrada ou saída de caixa (sangria, suprimento, etc.)"""
    # Verificar se existe sessão aberta
    session = db.query(CashSession).filter(CashSession.status == "open").first()
    if not session:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Nenhuma sessão de caixa aberta",
        )

    # Verificar se o movimento pertence à sessão aberta
    if movement.cash_session_id != session.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="O movimento deve pertencer à sessão de caixa aberta",
        )

    db_movement = CashMovement(
        cash_session_id=movement.cash_session_id,
        movement_type=movement.movement_type,
        amount=movement.amount,
        reason=movement.reason,
    )
    db.add(db_movement)
    db.commit()
    db.refresh(db_movement)
    return db_movement


@router.get("/movements", response_model=List[CashMovementSchema])
def list_movements(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Lista movimentações da sessão de caixa aberta (ou todas se admin)"""
    session = db.query(CashSession).filter(CashSession.status == "open").first()
    if not session:
        return []

    query = db.query(CashMovement).filter(CashMovement.cash_session_id == session.id)
    if current_user.role != "admin":
        query = query.filter(CashMovement.cash_session_id == session.id)

    return query.all()
