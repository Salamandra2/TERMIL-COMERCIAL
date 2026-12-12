import pytest
from fastapi.testclient import TestClient


class TestSettings:
    """Testes de configurações da empresa"""

    def test_get_company(self, client: TestClient, auth_headers):
        """GET /api/settings/company deve retornar dados da empresa"""
        response = client.get("/api/settings/company", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "company_name" in data
        assert "address" in data
        assert "nif" in data
        assert "phone" in data

    def test_update_company_as_admin(self, client: TestClient, auth_headers):
        """PUT /api/settings/company como admin deve atualizar"""
        response = client.put(
            "/api/settings/company",
            json={"company_name": "TERMIL COMERCIAL ATUALIZADO"},
            headers=auth_headers,
        )
        assert response.status_code == 200
        data = response.json()
        assert data["company_name"] == "TERMIL COMERCIAL ATUALIZADO"

    def test_update_company_as_cashier(self, client: TestClient, cashier_auth_headers):
        """PUT /api/settings/company como caixa deve retornar 403"""
        response = client.put(
            "/api/settings/company",
            json={"company_name": "Tentativa Caixa"},
            headers=cashier_auth_headers,
        )
        assert response.status_code == 403

    def test_get_company_without_auth(self, client: TestClient):
        """GET /api/settings/company sem token deve retornar 403"""
        response = client.get("/api/settings/company")
        assert response.status_code == 403


class TestProductsAuth:
    """Testes de autenticação em produtos"""

    def test_get_products_requires_auth(self, client: TestClient):
        """GET /api/products/ sem token deve retornar 403"""
        response = client.get("/api/products/")
        assert response.status_code == 403

    def test_create_product_requires_auth(self, client: TestClient):
        """POST /api/products/ sem token deve retornar 403"""
        response = client.post("/api/products/", json={"name": "Teste"})
        assert response.status_code == 403

    def test_create_product_with_auth(self, client: TestClient, auth_headers):
        """POST /api/products/ com token deve funcionar"""
        response = client.post(
            "/api/products/",
            json={
                "name": "Produto Teste Auth",
                "barcode": "5601234567999",
                "category": "Testes",
                "cost_price": 100.00,
                "sale_price": 150.00,
                "stock_quantity": 10,
                "vat_rate": 14.00,
            },
            headers=auth_headers,
        )
        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "Produto Teste Auth"
