import sys
import os

# Garantir que o diretório backend/ está no sys.path antes de qualquer importação
backend_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.dirname(backend_dir)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)
if parent_dir not in sys.path:
    sys.path.insert(0, parent_dir)

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.core.database import Base, get_db
from app.core.security import get_password_hash
from app.models.user import User
from app.models.settings import CompanySettings
from decimal import Decimal
from main import app

# Configuração do banco de dados de teste
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


def seed_test_db(db):
    """Popula o banco de teste com dados essenciais"""
    # Criar usuário admin
    admin = User(
        username="admin",
        email="admin@termilcomercial.ao",
        full_name="Administrador",
        hashed_password=get_password_hash("admin123"),
        is_admin=True,
        role="admin",
    )
    db.add(admin)

    # Criar usuário caixa
    cashier = User(
        username="caixa1",
        email="caixa@termilcomercial.ao",
        full_name="Caixa Principal",
        hashed_password=get_password_hash("caixa123"),
        is_admin=False,
        role="cashier",
    )
    db.add(cashier)

    # Criar configurações da empresa
    company = CompanySettings(
        id=1,
        company_name="TERMIL COMERCIAL",
        address="Rua Direita do Cazenga, Luanda",
        nif="5417098765",
        phone="+244 923 000 000",
        footer="Documento processado por programa validado — Regime Geral de IVA (14%)",
        thank_you="Obrigado pela sua preferência!",
    )
    db.add(company)

    db.commit()


@pytest.fixture(scope="session")
def client():
    """Fixture do cliente de teste com banco isolado"""
    Base.metadata.create_all(bind=engine)

    # Popular banco de teste com dados essenciais
    db = TestingSessionLocal()
    seed_test_db(db)
    db.close()

    with TestClient(app) as test_client:
        yield test_client

    Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def db_session():
    """Sessão de banco de dados isolada por teste"""
    connection = engine.connect()
    transaction = connection.begin()
    session = TestingSessionLocal(bind=connection)

    yield session

    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture
def auth_headers(client: TestClient):
    """Headers com token de autenticação do admin"""
    response = client.post(
        "/api/auth/login",
        json={"username": "admin", "password": "admin123"},
    )
    assert response.status_code == 200, f"Login falhou: {response.text}"
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def cashier_auth_headers(client: TestClient):
    """Headers com token de autenticação do caixa"""
    response = client.post(
        "/api/auth/login",
        json={"username": "caixa1", "password": "caixa123"},
    )
    assert response.status_code == 200, f"Login caixa falhou: {response.text}"
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def client_tokens(client: TestClient):
    """Retorna os tokens de acesso e refresh do admin"""
    response = client.post(
        "/api/auth/login",
        json={"username": "admin", "password": "admin123"},
    )
    assert response.status_code == 200
    data = response.json()
    return {
        "access_token": data["access_token"],
        "refresh_token": data["refresh_token"],
    }
