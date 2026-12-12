from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, List
from uuid import uuid4
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi import HTTPException, status, Depends
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.models.user import User as UserModel
from app.models.token import TokenBlacklist

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verifica se a senha corresponde ao hash"""
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """Gera hash da senha"""
    return pwd_context.hash(password)


def _now_utc():
    return datetime.now(timezone.utc)


def create_access_token(data: Dict, expires_delta: Optional[timedelta] = None) -> str:
    """Cria token JWT de acesso com jti (ID único) para revogação"""
    to_encode = data.copy()
    if expires_delta:
        expire = _now_utc() + expires_delta
    else:
        expire = _now_utc() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)

    jti = str(uuid4())
    to_encode.update({
        "exp": expire,
        "type": "access",
        "jti": jti,
    })
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt


def create_refresh_token(data: Dict, expires_delta: Optional[timedelta] = None) -> str:
    """Cria token JWT de refresh com jti (ID único) para revogação"""
    to_encode = data.copy()
    if expires_delta:
        expire = _now_utc() + expires_delta
    else:
        expire = _now_utc() + timedelta(days=getattr(settings, "REFRESH_TOKEN_EXPIRE_DAYS", 7))

    jti = str(uuid4())
    to_encode.update({
        "exp": expire,
        "type": "refresh",
        "jti": jti,
    })
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt


def revoke_token(db: Session, jti: str, token_type: str, expires_at: datetime):
    """Adiciona um token à blacklist (logout real)"""
    blacklisted = TokenBlacklist(
        jti=jti,
        token_type=token_type,
        expires_at=expires_at,
    )
    db.add(blacklisted)
    db.commit()


def is_token_revoked(db: Session, jti: str) -> bool:
    """Verifica se um token está na blacklist"""
    return db.query(TokenBlacklist).filter(TokenBlacklist.jti == jti).first() is not None


def decode_access_token(token: str) -> Dict:
    """Decodifica token JWT de acesso"""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        if payload.get("type") != "access":
            raise JWTError("Tipo de token inválido")
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido",
            headers={"WWW-Authenticate": "Bearer"},
        )


def decode_refresh_token(token: str) -> Dict:
    """Decodifica token JWT de refresh"""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        if payload.get("type") != "refresh":
            raise JWTError("Tipo de token inválido")
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token inválido",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
) -> UserModel:
    """Obtém o usuário autenticado do banco de dados"""
    token = credentials.credentials
    payload = decode_access_token(token)
    user_id = payload.get("sub")
    jti = payload.get("jti")

    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Verifica se o token foi revogado (logout real)
    if jti and is_token_revoked(db, jti):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token revogado. Faça login novamente.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = db.query(UserModel).filter(UserModel.id == int(user_id)).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuário não encontrado",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuário inativo",
        )
    return user


def require_role(allowed_roles: List[str]):
    """Retorna uma dependência que exige um dos roles permitidos"""

    def role_checker(current_user: UserModel = Depends(get_current_user)) -> UserModel:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Acesso restrito a: {', '.join(allowed_roles)}",
            )
        return current_user

    return role_checker


# Dependências prontas para uso nas rotas
get_current_active_user = get_current_user
get_current_admin_user = require_role(["admin"])
get_current_cashier_user = require_role(["admin", "cashier"])
