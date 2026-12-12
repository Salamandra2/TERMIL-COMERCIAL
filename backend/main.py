import time
import uuid
from fastapi import FastAPI, Depends, HTTPException, status, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.docs import get_swagger_ui_html, get_redoc_html
from fastapi.openapi.utils import get_openapi
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError, IntegrityError
from pydantic import ValidationError

from app.core.config import settings as app_settings
from app.core.database import engine, Base
from app.core.logging import setup_logging, logger
from app.core.security import get_current_active_user, security
from app.api import products, sales, customers, cash, reports, auth, settings as settings_api

# Importar todos os modelos para garantir que as tabelas sejam criadas
from app.models import (  # noqa: F401
    User, Product, Customer, Sale, SaleItem, SalePayment,
    CashSession, CashMovement, CompanySettings, TokenBlacklist,
)

# Configurar logging estruturado
setup_logging(
    log_level="DEBUG" if app_settings.DEBUG else "INFO",
    log_dir="logs",
)

# Criar tabelas
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Mercadinho POS",
    version="1.0.0",
    description="Sistema POS para Mercadinho de Bairro em Angola",
    docs_url=None,  # Desabilitar docs padrão para proteger
    redoc_url=None,
)

# Middleware de logging de requests
@app.middleware("http")
async def log_requests(request: Request, call_next):
    request_id = str(uuid.uuid4())[:8]
    start_time = time.time()

    # Log da requisição entrante
    logger.info(
        "Request iniciada",
        extra={
            "request_id": request_id,
            "method": request.method,
            "path": request.url.path,
            "client": request.client.host if request.client else "unknown",
        },
    )

    try:
        response = await call_next(request)
        process_time = (time.time() - start_time) * 1000

        # Log da resposta
        logger.info(
            "Request concluída",
            extra={
                "request_id": request_id,
                "method": request.method,
                "path": request.url.path,
                "status_code": response.status_code,
                "process_time_ms": round(process_time, 2),
            },
        )

        # Adicionar headers de rastreamento
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Process-Time-MS"] = str(round(process_time, 2))

        return response
    except Exception as exc:
        process_time = (time.time() - start_time) * 1000
        logger.error(
            "Erro não tratado na request",
            extra={
                "request_id": request_id,
                "method": request.method,
                "path": request.url.path,
                "error": str(exc),
                "process_time_ms": round(process_time, 2),
            },
            exc_info=True,
        )
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "Erro interno do servidor", "request_id": request_id},
        )


# ============================================================
# Exception Handlers Globais
# ============================================================


@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(request: Request, exc: SQLAlchemyError):
    """Trata erros de banco de dados"""
    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4())[:8])
    logger.error(
        "Erro de banco de dados",
        extra={
            "request_id": request_id,
            "path": request.url.path,
            "method": request.method,
            "error": str(exc),
        },
        exc_info=True,
    )
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "detail": "Erro interno do banco de dados",
            "request_id": request_id,
        },
    )


@app.exception_handler(IntegrityError)
async def integrity_error_handler(request: Request, exc: IntegrityError):
    """Trata erros de integridade (chave duplicada, foreign key, etc.)"""
    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4())[:8])
    logger.warning(
        "Erro de integridade",
        extra={
            "request_id": request_id,
            "path": request.url.path,
            "method": request.method,
            "error": str(exc),
        },
    )
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content={
            "detail": "Erro de integridade de dados",
            "request_id": request_id,
        },
    )


@app.exception_handler(ValidationError)
async def validation_exception_handler(request: Request, exc: ValidationError):
    """Trata erros de validação Pydantic"""
    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4())[:8])
    logger.warning(
        "Erro de validação",
        extra={
            "request_id": request_id,
            "path": request.url.path,
            "method": request.method,
            "errors": exc.errors(),
        },
    )
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "detail": "Erro de validação",
            "errors": exc.errors(),
            "request_id": request_id,
        },
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    """Trata HTTPExceptions com logging"""
    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4())[:8])
    logger.warning(
        "HTTP Exception",
        extra={
            "request_id": request_id,
            "path": request.url.path,
            "method": request.method,
            "status_code": exc.status_code,
            "detail": exc.detail,
        },
    )
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail, "request_id": request_id},
    )


@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    """Trata qualquer exceção não capturada"""
    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4())[:8])
    logger.critical(
        "Exceção não tratada",
        extra={
            "request_id": request_id,
            "path": request.url.path,
            "method": request.method,
            "error": str(exc),
            "error_type": type(exc).__name__,
        },
        exc_info=True,
    )
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "detail": "Erro interno do servidor",
            "request_id": request_id,
        },
    )


# Configurar CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=app_settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Rotas públicas (sem autenticação)
app.include_router(auth.router, prefix="/api/auth", tags=["Autenticação"])

# Rotas protegidas (requerem autenticação)
app.include_router(
    products.router,
    prefix="/api/products",
    tags=["Produtos"],
    dependencies=[Depends(get_current_active_user)],
)
app.include_router(
    sales.router,
    prefix="/api/sales",
    tags=["Vendas"],
    dependencies=[Depends(get_current_active_user)],
)
app.include_router(
    customers.router,
    prefix="/api/customers",
    tags=["Clientes"],
    dependencies=[Depends(get_current_active_user)],
)
app.include_router(
    cash.router,
    prefix="/api/cash",
    tags=["Caixa"],
    dependencies=[Depends(get_current_active_user)],
)
app.include_router(
    reports.router,
    prefix="/api/reports",
    tags=["Relatórios"],
    dependencies=[Depends(get_current_active_user)],
)
app.include_router(
    settings_api.router,
    prefix="/api/settings",
    tags=["Configurações"],
    dependencies=[Depends(get_current_active_user)],
)

# Documentação protegida (apenas para autenticados)
@app.get("/docs", include_in_schema=False)
async def custom_swagger_ui_html(current_user=Depends(get_current_active_user)):
    return get_swagger_ui_html(
        openapi_url="/openapi.json",
        title=f"{app.title} - Documentação",
    )


@app.get("/redoc", include_in_schema=False)
async def redoc_html(current_user=Depends(get_current_active_user)):
    return get_redoc_html(
        openapi_url="/openapi.json",
        title=f"{app.title} - Documentação",
    )


@app.get("/openapi.json", include_in_schema=False)
async def openapi(current_user=Depends(get_current_active_user)):
    return get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
    )


@app.get("/")
def root():
    return {
        "message": "API POS Mercadinho Angolano",
        "version": "1.0.0",
        "status": "online",
    }


@app.get("/health")
def health():
    return {"status": "healthy"}
