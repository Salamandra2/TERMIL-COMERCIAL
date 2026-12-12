import pytest


def _ensure_no_open_session(client, auth_headers):
    """Fecha qualquer sessão de caixa aberta antes do teste"""
    resp = client.get("/api/cash/session/open", headers=auth_headers)
    if resp.status_code == 200:
        session_id = resp.json()["id"]
        client.post(f"/api/cash/session/close/{session_id}", headers=auth_headers)


class TestSales:
    """Testes de vendas com autenticação"""

    def test_create_sale_without_open_session(self, client, auth_headers):
        """Venda sem sessão de caixa aberta deve retornar 400"""
        _ensure_no_open_session(client, auth_headers)

        # Criar produto primeiro
        client.post(
            "/api/products/",
            json={
                "name": "Produto Venda Teste",
                "barcode": "5601234567997",
                "category": "Testes",
                "cost_price": 100.00,
                "sale_price": 150.00,
                "stock_quantity": 10,
                "vat_rate": 14.00,
            },
            headers=auth_headers,
        )

        sale_data = {
            "customer_id": None,
            "items": [
                {
                    "product_id": 1,
                    "quantity": 2,
                    "unit_price": 150.00,
                }
            ],
            "payments": [
                {
                    "payment_type": "dinheiro",
                    "amount": 300.00,
                }
            ],
            "discount_amount": 0,
            "is_credit": False,
        }

        response = client.post(
            "/api/sales/", json=sale_data, headers=auth_headers
        )
        assert response.status_code == 400
        assert "Nenhuma sessão de caixa aberta" in response.json()["detail"]

    def test_create_sale_with_open_session(self, client, auth_headers):
        """Venda com sessão de caixa aberta deve funcionar"""
        _ensure_no_open_session(client, auth_headers)

        # Abrir sessão de caixa
        client.post(
            "/api/cash/session/open",
            json={
                "cashier_id": 1,
                "opening_balance": 10000,
                "notes": "Para venda",
            },
            headers=auth_headers,
        )

        # Criar produto
        client.post(
            "/api/products/",
            json={
                "name": "Produto Venda",
                "barcode": "5601234567996",
                "category": "Testes",
                "cost_price": 100.00,
                "sale_price": 150.00,
                "stock_quantity": 10,
                "vat_rate": 14.00,
            },
            headers=auth_headers,
        )

        sale_data = {
            "customer_id": None,
            "items": [
                {
                    "product_id": 1,
                    "quantity": 2,
                    "unit_price": 150.00,
                }
            ],
            "payments": [
                {
                    "payment_type": "dinheiro",
                    "amount": 342.00,
                }
            ],
            "discount_amount": 0,
            "is_credit": False,
        }

        response = client.post(
            "/api/sales/", json=sale_data, headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert float(data["total_amount"]) == 342.0  # 300 + 14% IVA
        assert data["payment_method"] == "dinheiro"
