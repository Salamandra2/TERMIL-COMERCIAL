# TERMIL COMERCIAL - Sistema POS

Sistema de Ponto de Venda (PDV) para mercadinhos de bairro em Angola, com backend FastAPI e frontend React.

---

## 📋 Sumário

- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Pré-requisitos](#pré-requisitos)
- [Instalação Rápida](#instalação-rápida)
- [Configuração Detalhada](#configuração-detalhada)
- [Credenciais Padrão](#credenciais-padrão)
- [Documentação da API](#documentação-da-api)
- [Executando Testes](#executando-testes)
- [Logs e Monitoramento](#logs-e-monitoramento)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [Segurança](#segurança)
- [Variáveis de Ambiente](#variáveis-de-ambiente)
- [Troubleshooting](#troubleshooting)
- [Licença](#licença)

---

## 📋 Funcionalidades

- Autenticação de usuários (admin / caixa) com login por username ou email
- Cadastro de produtos com código de barras, estoque e IVA
- Vendas com múltiplos métodos de pagamento (dinheiro, TPA, Multicaixa Express, fiado)
- Controle de caixa (abertura/fechamento de sessão, obrigatório para vender)
- Clientes com caderneta de fiado (crédito)
- Relatórios de vendas diárias e produtos mais vendidos
- Impressão de recibos térmicos ESC/POS (80mm) via WebUSB
- Configurações da empresa (NIF, endereço, rodapé de fatura)
- Logout real com revogação de tokens (blacklist JWT)
- Logs estruturados em JSON com rotação de arquivos
- Testes automatizados (31 testes cobrindo auth, caixa, vendas, produtos, configurações)

---

## 🛠️ Tecnologias

| Camada | Tecnologia |
|--------|------------|
| Backend | FastAPI, SQLAlchemy, SQLite/PostgreSQL, JWT (python-jose), bcrypt |
| Frontend | React 19, Craco, Tailwind CSS, Radix UI, Axios |
| Banco | SQLite (desenvolvimento) / PostgreSQL (produção) |
| Testes | pytest, httpx, TestClient |
| Logs | python-json-logger, logging com rotação |

---

## 📦 Pré-requisitos

- Python 3.11+
- Node.js 18+
- Yarn ou npm
- Git

---

## 🚀 Instalação Rápida

### Usando o Makefile (Linux/Mac)

```bash
make install      # Instala todas as dependências
make seed         # Popula o banco com dados iniciais
make run          # Inicia backend e frontend
```

### Usando scripts (Windows)

```cmd
start.bat         # Inicia backend (porta 8000) e frontend (porta 3000)
```

### Passo a passo manual

```bash
# 1. Clonar o repositório
git clone <repositorio>
cd "TERMIL COMERCIAL"

# 2. Backend
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
source venv/bin/activate       # Linux/Mac
pip install -r requirements.txt
cp .env.example .env           # Criar arquivo de ambiente
python scripts/seed_data.py    # Seed do banco
uvicorn main:app --reload --host 0.0.0.0 --port 8000

# 3. Frontend (novo terminal)
cd frontend
yarn install                   # ou npm install
yarn start                     # ou npm start
```

---

## ⚙️ Configuração Detalhada

### Backend

Copie `.env.example` para `.env` e ajuste conforme necessário:

```bash
cp backend/.env.example backend/.env
```

Variáveis principais:
- `DATABASE_URL` — String de conexão do banco (SQLite por padrão)
- `SECRET_KEY` — Chave secreta para JWT (OBRIGATÓRIO mudar em produção)
- `DEBUG` — Modo de depuração (True/False)
- `BACKEND_CORS_ORIGINS` — Origens permitidas para CORS (separadas por vírgula)
- `IVA_DEFAULT` — Alíquota padrão de IVA (14% para Angola)

### Frontend

O arquivo `frontend/.env` já está configurado para apontar para `http://localhost:8000`.

---

## 🔐 Credenciais Padrão

Após rodar o `seed_data.py`:

| Usuário | Email | Senha | Role |
|---------|-------|-------|------|
| Admin | admin@termilcomercial.ao | admin123 | admin |
| Caixa | caixa@termilcomercial.ao | caixa123 | cashier |

Ou use `admin` como username.

> ⚠️ **Altere as senhas padrão antes de usar em produção.**

---

## 📖 Documentação da API

Quando o backend estiver rodando:

| Recurso | URL | Requer Auth |
|---------|-----|-------------|
| Swagger UI | http://localhost:8000/docs | ✅ Sim |
| ReDoc | http://localhost:8000/redoc | ✅ Sim |
| OpenAPI JSON | http://localhost:8000/openapi.json | ✅ Sim |
| Health Check | http://localhost:8000/health | Não |

### Endpoints principais

**Autenticação** (público):
- `POST /api/auth/login` — Login (username ou email)
- `POST /api/auth/refresh` — Renovar access token
- `POST /api/auth/logout` — Logout real (revoga token)
- `GET /api/auth/me` — Dados do usuário autenticado

**Produtos** (requer auth):
- `GET /api/products/` — Listar produtos
- `POST /api/products/` — Criar produto
- `GET /api/products/barcode/{barcode}` — Buscar por código de barras

**Vendas** (requer auth + sessão de caixa aberta):
- `POST /api/sales/` — Criar venda
- `GET /api/sales/today` — Vendas de hoje

**Caixa** (requer auth):
- `POST /api/cash/session/open` — Abrir sessão
- `GET /api/cash/session/open` — Sessão aberta atual
- `POST /api/cash/session/close/{id}` — Fechar sessão
- `POST /api/cash/movements` — Registrar movimento (entrada/saída)
- `GET /api/cash/movements` — Listar movimentações

**Configurações** (requer auth):
- `GET /api/settings/company` — Dados da empresa
- `PUT /api/settings/company` — Atualizar (apenas admin)

---

## 🧪 Executando Testes

O projeto possui **31 testes automatizados** cobrindo autenticação, caixa, vendas, produtos e configurações.

```bash
# Usando Makefile
make test

# Ou diretamente
cd backend
pytest tests/ -v
```

### Cobertura de testes

| Módulo | Testes | O que cobre |
|--------|--------|-------------|
| `test_auth.py` | 11 | Login (username/email), senha errada, usuário inexistente, /me, refresh, logout, token revogado, rotas protegidas, admin vs cashier |
| `test_cash.py` | 8 | Abrir/fechar sessão, bloquear segunda sessão, movimentações entrada/saída, venda sem sessão |
| `test_products.py` | 3 | Criar, listar, buscar por código de barras (com auth) |
| `test_sales.py` | 2 | Venda sem sessão aberta (400), venda com sessão aberta (200) |
| `test_settings.py` | 7 | GET/PUT company, controle de role (admin vs cashier), auth obrigatória |

---

## 📋 Logs e Monitoramento

Os logs são gravados em formato JSON estruturado com rotação automática:

- `logs/app.log` — Logs gerais da aplicação
- `logs/errors.log` — Apenas erros (nível ERROR+)

Cada request é rastreada com um `request_id` único, incluído nos cabeçalhos da resposta (`X-Request-ID`) e nos logs.

Exemplo de log:
```json
{
  "timestamp": "2026-12-12T13:35:33",
  "level": "INFO",
  "request_id": "a1b2c3d4",
  "method": "POST",
  "path": "/api/auth/login",
  "client": "127.0.0.1",
  "status_code": 200,
  "process_time_ms": 45.2
}
```

---

## 📁 Estrutura do Projeto

```
TERMIL COMERCIAL/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── api/          # Rotas da API (auth, products, sales, customers, cash, reports, settings)
│   │   ├── core/         # Config, segurança, banco, logging
│   │   ├── models/       # Modelos SQLAlchemy (User, Product, Sale, CashSession, TokenBlacklist, etc.)
│   │   ├── schemas/      # Schemas Pydantic
│   │   └── utils/
│   ├── scripts/          # Seed do banco (seed_data.py)
│   ├── logs/             # Logs da aplicação (gerados automaticamente)
│   ├── main.py           # Ponto de entrada FastAPI
│   ├── requirements.txt  # Dependências Python
│   ├── .env              # Variáveis de ambiente (não versionado)
│   ├── .env.example      # Exemplo de variáveis de ambiente
│   ├── pytest.ini        # Configuração do pytest
│   └── venv/             # Ambiente virtual (não versionado)
├── frontend/
│   ├── src/
│   │   ├── api.js        # Cliente Axios com interceptors
│   │   ├── context/      # AuthContext
│   │   ├── lib/          # Utils (escpos, company)
│   │   ├── pages/        # Páginas React
│   │   └── components/   # Componentes
│   ├── .env
│   ├── package.json
│   └── build/            # Build de produção (não versionado)
├── start.bat             # Iniciar sistema (Windows)
├── stop.bat              # Parar sistema (Windows)
├── .gitignore
├── Makefile
├── pytest.ini
└── README.md
```

---

## 🔐 Segurança

- Senhas hasheadas com bcrypt
- Tokens JWT com expiração (access: 30 min, refresh: 7 dias)
- Tokens incluem `jti` (ID único) para revogação em logout real
- Blacklist de tokens revogados (tabela `token_blacklist`)
- Todas as rotas (exceto auth, /, /health) requerem autenticação
- Rota de configuração da empresa requer role `admin`
- CORS configurável via `.env`
- Logs de erro separados em `logs/errors.log`
- **IMPORTANTE:** Mude `SECRET_KEY` no `.env` antes de ir para produção
- Use HTTPS em produção

---

## ⚙️ Variáveis de Ambiente

| Variável | Padrão | Descrição |
|----------|--------|-----------|
| `DATABASE_URL` | `sqlite:///./mercadinho.db` | String de conexão do banco |
| `SECRET_KEY` | `change-me-in-production` | Chave secreta JWT (OBRIGATÓRIO mudar) |
| `ALGORITHM` | `HS256` | Algoritmo do JWT |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30` | Expiração do access token (minutos) |
| `REFRESH_TOKEN_EXPIRE_DAYS` | `7` | Expiração do refresh token (dias) |
| `APP_NAME` | `Mercadinho POS` | Nome da aplicação |
| `DEBUG` | `False` | Modo de depuração |
| `BACKEND_CORS_ORIGINS` | `http://localhost:3000,http://localhost:5173` | Origens CORS (vírgula separada) |
| `IVA_DEFAULT` | `14.0` | Alíquota IVA padrão (%) |
| `IVA_REDUCIDO` | `7.0` | Alíquota IVA reduzida (%) |
| `IVA_ISENTO` | `0.0` | Alíquota IVA isento (%) |

---

## 🛠️ Troubleshooting

| Problema | Solução |
|----------|---------|
| "Network error" no frontend | Verifique se o backend está rodando na porta 8000 |
| "Usuário ou senha incorretos" | Rode o `seed_data.py` para popular o banco; use `admin`/`admin123` ou `admin@termilcomercial.ao`/`admin123` |
| "Nenhuma sessão de caixa aberta" | Abra uma sessão de caixa antes de vender (`POST /api/cash/session/open`) |
| Token revogado após logout | Faça login novamente para obter um novo token |
| Porta 8000 já em uso | Pare outros processos na porta 8000 ou mude a porta no `uvicorn` |
| Erros de validação Pydantic | Verifique os campos obrigatórios no corpo da requisição |

---

## 📄 Licença

Privado - TERMIL COMERCIAL

---

## 🤝 Contribuição

1. Crie um branch para sua feature (`git checkout -b feature/minha-feature`)
2. Commit suas mudanças (`git commit -m "feat: descrição"`)
3. Push para o branch (`git push origin feature/minha-feature`)
4. Abra um Pull Request
