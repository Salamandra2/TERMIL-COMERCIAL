.PHONY: install back-install front-install run-backend run-frontend run seed test test-cov lint format clean docker-build docker-up docker-down help

# ============================================================
# Variáveis
# ============================================================
PYTHON := python
PIP := pip
YARN := yarn

# ============================================================
# Ajuda
# ============================================================
help:  ## Mostrar esta ajuda
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

# ============================================================
# Instalação
# ============================================================
install: back-install front-install  ## Instalar todas as dependências

back-install:  ## Instalar dependências do backend (Python)
	cd backend && $(PYTHON) -m venv venv && venv\Scripts\activate && $(PIP) install -r requirements.txt

front-install:  ## Instalar dependências do frontend (Node/Yarn)
	cd frontend && $(YARN) install

# ============================================================
# Execução
# ============================================================
run-backend:  ## Iniciar apenas o backend (FastAPI/uvicorn)
	cd backend && venv\Scripts\activate && uvicorn main:app --reload --host 0.0.0.0 --port 8000

run-frontend:  ## Iniciar apenas o frontend (React)
	cd frontend && $(YARN) start

run:  ## Iniciar backend e frontend (via start.bat - Windows)
	./start.bat

# ============================================================
# Banco de dados
# ============================================================
seed:  ## Popular o banco com dados iniciais
	cd backend && venv\Scripts\activate && python scripts/seed_data.py

# ============================================================
# Testes
# ============================================================
test:  ## Executar testes (pytest)
	cd backend && venv\Scripts\activate && pytest tests/ -v

test-cov:  ## Executar testes com cobertura de código
	cd backend && venv\Scripts\activate && pytest tests/ --cov=app --cov-report=html --cov-report=term

# ============================================================
# Qualidade de código
# ============================================================
lint:  ## Executar linter (flake8) no backend
	cd backend && venv\Scripts\activate && python -m flake8 app/ --max-line-length=120 || echo "flake8 não instalado. Rode: pip install flake8"

format:  ## Formatar código com black (backend)
	cd backend && venv\Scripts\activate && python -m black app/ --line-length=120 || echo "black não instalado. Rode: pip install black"

# ============================================================
# Docker
# ============================================================
docker-build:  ## Build da imagem Docker do backend
	docker build -t mercadinho-backend ./backend

docker-up:  •  Subir containers (backend + postgres)
	docker-compose up -d

docker-down:  •  Parar e remover containers
	docker-compose down

# ============================================================
# Limpeza
# ============================================================
clean:  ## Limpar arquivos gerados (cache, banco, build)
	cd backend && rm -rf __pycache__ app/**/__pycache__ *.db .pytest_cache logs/
	cd frontend && rm -rf node_modules build dist
