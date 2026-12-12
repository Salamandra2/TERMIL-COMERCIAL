from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import (
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_access_token,
    decode_refresh_token,
    revoke_token,
    get_current_user,
    security,
)
from app.models.user import User as UserModel
from app.schemas.user import (
    LoginRequest,
    Token,
    User as UserSchema,
    RefreshRequest,
)

router = APIRouter()


def _authenticate_user(db: Session, username: str, password: str):
    """Autentica por username ou email"""
    user = (
        db.query(UserModel)
        .filter((UserModel.username == username) | (UserModel.email == username))
        .first()
    )
    if not user or not verify_password(password, user.hashed_password):
        return None
    return user


@router.post("/login", response_model=Token)
def login(request: LoginRequest, db: Session = Depends(get_db)):
    user = _authenticate_user(db, request.username, request.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuário ou senha incorretos",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuário inativo",
        )

    access_token = create_access_token(data={"sub": str(user.id), "username": user.username})
    refresh_token = create_refresh_token(data={"sub": str(user.id), "username": user.username})

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": user,
    }


@router.post("/refresh", response_model=Token)
def refresh_token(request: RefreshRequest, db: Session = Depends(get_db)):
    """Renova o access token usando o refresh token"""
    try:
        payload = decode_refresh_token(request.refresh_token)
    except HTTPException:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token inválido ou expirado",
        )

    user_id = payload.get("sub")
    username = payload.get("username")
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token inválido",
        )

    user = db.query(UserModel).filter(UserModel.id == int(user_id)).first()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuário não encontrado ou inativo",
        )

    access_token = create_access_token(data={"sub": str(user.id), "username": user.username})
    new_refresh_token = create_refresh_token(data={"sub": str(user.id), "username": user.username})

    return {
        "access_token": access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer",
        "user": user,
    }


@router.get("/me", response_model=UserSchema)
def get_current_user_info(current_user: UserModel = Depends(get_current_user)):
    """Retorna os dados do usuário autenticado"""
    return current_user


@router.post("/logout")
def logout(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user),
):
    """Logout real: revoga o token de acesso na blacklist"""
    token = credentials.credentials
    payload = decode_access_token(token)
    jti = payload.get("jti")
    exp = payload.get("exp")

    if jti and exp:
        from datetime import datetime, timezone
        expires_at = datetime.fromtimestamp(exp, tz=timezone.utc)
        revoke_token(db, jti, "access", expires_at)

    # Também revoga o refresh token se o cliente enviar (opcional)
    # Por enquanto, apenas o access token é revogado. O refresh expira naturalmente.

    return {"message": "Logout realizado com sucesso"}
