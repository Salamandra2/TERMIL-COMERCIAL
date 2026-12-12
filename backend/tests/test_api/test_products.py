import pytest
from decimal import Decimal


class TestProducts:
    """Testes de produtos com autenticação"""

    def test_create_product(self, client, auth_headers):
        product_data = {
            "name": "Produto Teste",
            "barcode": "5601234567890",
            "category": "Testes",
            "cost_price": 100.00,
            "sale_price": 150.00,
            "stock_quantity": 10,
            "min_stock": 2,
            "vat_rate": 14.00,
            "vat_exempt": False,
        }

        response = client.post(
            "/api/products/", json=product_data, headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["name"] == product_data["name"]
        assert data["barcode"] == product_data["barcode"]

    def test_get_products(self, client, auth_headers):
        response = client.get("/api/products/", headers=auth_headers)
        assert response.status_code == 200
        assert isinstance(response.json(), list)

    def test_get_product_by_barcode(self, client, auth_headers):
        # Primeiro cria um produto
        product_data = {
            "name": "Produto Busca",
            "barcode": "5601234567891",
            "category": "Testes",
            "cost_price": 100.00,
            "sale_price": 150.00,
            "stock_quantity": 10,
            "min_stock": 2,
            "vat_rate": 14.00,
            "vat_exempt": False,
        }
        client.post("/api/products/", json=product_data, headers=auth_headers)

        # Depois busca por código de barras
        response = client.get(
            "/api/products/barcode/5601234567891", headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["barcode"] == "5601234567891"
