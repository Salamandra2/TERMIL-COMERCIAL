import pytest
from fastapi.testclient import TestClient


class TestAuth:
    """Testes de autenticação"""

    def test_login_success(self, client: TestClient):
        """Login com credenciais válidas deve retornar token"""
        response = client.post(
            "/api/auth/login",
            json={"username": "admin", "password": "admin123"},
        )
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "refresh_token" in data
        assert data["token_type"] == "bearer"
        assert data["user"]["username"] == "admin"
        assert data["user"]["role"] == "admin"

    def test_login_with_email(self, client: TestClient):
        """Login usando email em vez de username deve funcionar"""
        response = client.post(
            "/api/auth/login",
            json={"username": "admin@termilcomercial.ao", "password": "admin123"},
        )
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data

    def test_login_wrong_password(self, client: TestClient):
        """Login com senha incorreta deve retornar 401"""
        response = client.post(
            "/api/auth/login",
            json={"username": "admin", "password": "senha_errada"},
        )
        assert response.status_code == 401

    def test_login_nonexistent_user(self, client: TestClient):
        """Login com usuário inexistente deve retornar 401"""
        response = client.post(
            "/api/auth/login",
            json={"username": "nao_existe", "password": "qualquer"},
        )
        assert response.status_code == 401

    def test_get_me_with_token(self, client: TestClient, auth_headers):
        """GET /api/auth/me com token válido deve retornar dados do usuário"""
        response = client.get("/api/auth/me", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["username"] == "admin"
        assert data["role"] == "admin"

    def test_get_me_without_token(self, client: TestClient):
        """GET /api/auth/me sem token deve retornar 403"""
        response = client.get("/api/auth/me")
        assert response.status_code == 403

    def test_refresh_token(self, client: TestClient, auth_headers, client_tokens):
        """POST /api/auth/refresh deve renovar o access token"""
        response = client.post(
            "/api/auth/refresh",
            json={"refresh_token": client_tokens["refresh_token"]},
        )
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "refresh_token" in data

    def test_logout(self, client: TestClient, auth_headers):
        """POST /api/auth/logout deve retornar sucesso"""
        response = client.post("/api/auth/logout", headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["message"] == "Logout realizado com sucesso"

    def test_access_after_logout(self, client: TestClient, auth_headers):
        """Após logout, o token deve ser revogado (401)"""
        # Fazer logout
        client.post("/api/auth/logout", headers=auth_headers)

        # Tentar acessar rota protegida com o mesmo token
        response = client.get("/api/auth/me", headers=auth_headers)
        assert response.status_code == 401

    def test_protected_route_without_auth(self, client: TestClient):
        """Rotas protegidas sem token devem retornar 403"""
        response = client.get("/api/products/")
        assert response.status_code == 403

    def test_admin_only_route_with_cashier(self, client: TestClient, cashier_auth_headers):
        """Rota apenas admin (PUT /settings/company) com caixa deve retornar 403"""
        response = client.put(
            "/api/settings/company",
            json={"company_name": "Tentativa"},
            headers=cashier_auth_headers,
        )
        assert response.status_code == 403



