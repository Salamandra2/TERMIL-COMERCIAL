import pytest


def _ensure_no_open_session(client, auth_headers):
    """Fecha qualquer sessão de caixa aberta antes do teste"""
    # Tentar fechar sessão existente
    resp = client.get("/api/cash/session/open", headers=auth_headers)
    if resp.status_code == 200:
        session_id = resp.json()["id"]
        client.post(f"/api/cash/session/close/{session_id}", headers=auth_headers)


class TestCashSession:
    """Testes de sessão de caixa"""

    def test_open_session(self, client, auth_headers):
        """Abrir sessão de caixa deve funcionar"""
        _ensure_no_open_session(client, auth_headers)

        response = client.post(
            "/api/cash/session/open",
            json={
                "cashier_id": 1,
                "opening_balance": 10000,
                "notes": "Abertura de teste",
            },
            headers=auth_headers,
        )
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "open"
        assert float(data["opening_balance"]) == 10000.0

    def test_open_session_when_already_open(self, client, auth_headers):
        """Não deve permitir abrir segunda sessão enquanto uma está aberta"""
        _ensure_no_open_session(client, auth_headers)

        # Abrir primeira sessão
        client.post(
            "/api/cash/session/open",
            json={
                "cashier_id": 1,
                "opening_balance": 10000,
                "notes": "Primeira",
            },
            headers=auth_headers,
        )
        # Tentar abrir segunda
        response = client.post(
            "/api/cash/session/open",
            json={
                "cashier_id": 1,
                "opening_balance": 5000,
                "notes": "Segunda",
            },
            headers=auth_headers,
        )
        assert response.status_code == 400
        assert "Já existe uma sessão aberta" in response.json()["detail"]

    def test_get_open_session(self, client, auth_headers):
        """GET /api/cash/session/open deve retornar a sessão aberta"""
        _ensure_no_open_session(client, auth_headers)

        client.post(
            "/api/cash/session/open",
            json={
                "cashier_id": 1,
                "opening_balance": 10000,
                "notes": "Teste",
            },
            headers=auth_headers,
        )
        response = client.get("/api/cash/session/open", headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["status"] == "open"

    def test_close_session(self, client, auth_headers):
        """Fechar sessão de caixa deve funcionar"""
        _ensure_no_open_session(client, auth_headers)

        # Abrir sessão
        open_resp = client.post(
            "/api/cash/session/open",
            json={
                "cashier_id": 1,
                "opening_balance": 10000,
                "notes": "Para fechar",
            },
            headers=auth_headers,
        )
        assert open_resp.status_code == 200
        session_id = open_resp.json()["id"]

        # Fechar sessão
        response = client.post(
            f"/api/cash/session/close/{session_id}",
            headers=auth_headers,
        )
        assert response.status_code == 200


class TestCashMovement:
    """Testes de movimentações de caixa"""

    def test_create_movement_entry(self, client, auth_headers):
        """Criar movimento de entrada (suprimento)"""
        _ensure_no_open_session(client, auth_headers)

        # Abrir sessão
        open_resp = client.post(
            "/api/cash/session/open",
            json={
                "cashier_id": 1,
                "opening_balance": 10000,
                "notes": "Para movimento",
            },
            headers=auth_headers,
        )
        assert open_resp.status_code == 200
        session_id = open_resp.json()["id"]

        # Criar movimento de entrada
        response = client.post(
            "/api/cash/movements",
            json={
                "cash_session_id": session_id,
                "movement_type": "entrada",
                "amount": 5000,
                "reason": "Suprimento de caixa",
            },
            headers=auth_headers,
        )
        assert response.status_code == 200
        data = response.json()
        assert data["movement_type"] == "entrada"
        assert float(data["amount"]) == 5000.0

    def test_create_movement_exit(self, client, auth_headers):
        """Criar movimento de saída (sangria)"""
        _ensure_no_open_session(client, auth_headers)

        # Abrir sessão
        open_resp = client.post(
            "/api/cash/session/open",
            json={
                "cashier_id": 1,
                "opening_balance": 10000,
                "notes": "Para movimento",
            },
            headers=auth_headers,
        )
        assert open_resp.status_code == 200
        session_id = open_resp.json()["id"]

        # Criar movimento de saída
        response = client.post(
            "/api/cash/movements",
            json={
                "cash_session_id": session_id,
                "movement_type": "saida",
                "amount": 2000,
                "reason": "Sangria de caixa",
            },
            headers=auth_headers,
        )
        assert response.status_code == 200
        data = response.json()
        assert data["movement_type"] == "saida"
        assert float(data["amount"]) == 2000.0

    def test_list_movements(self, client, auth_headers):
        """Listar movimentações da sessão aberta"""
        _ensure_no_open_session(client, auth_headers)

        # Abrir sessão
        open_resp = client.post(
            "/api/cash/session/open",
            json={
                "cashier_id": 1,
                "opening_balance": 10000,
                "notes": "Listar",
            },
            headers=auth_headers,
        )
        assert open_resp.status_code == 200
        session_id = open_resp.json()["id"]

        # Criar um movimento
        client.post(
            "/api/cash/movements",
            json={
                "cash_session_id": session_id,
                "movement_type": "entrada",
                "amount": 1000,
                "reason": "Teste listagem",
            },
            headers=auth_headers,
        )

        # Listar
        response = client.get("/api/cash/movements", headers=auth_headers)
        assert response.status_code == 200
        assert isinstance(response.json(), list)
        assert len(response.json()) >= 1

    def test_sale_without_open_session(self, client, auth_headers):
        """Venda sem sessão de caixa aberta deve retornar 400"""
        _ensure_no_open_session(client, auth_headers)

        # Primeiro criar um produto para a venda
        client.post(
            "/api/products/",
            json={
                "name": "Produto Teste Venda",
                "barcode": "5601234567998",
                "category": "Testes",
                "cost_price": 100.00,
                "sale_price": 150.00,
                "stock_quantity": 10,
                "vat_rate": 14.00,
            },
            headers=auth_headers,
        )

        response = client.post(
            "/api/sales/",
            json={
                "customer_id": None,
                "items": [
                    {
                        "product_id": 1,
                        "quantity": 1,
                        "unit_price": 1550,
                    }
                ],
                "payments": [
                    {
                        "payment_type": "dinheiro",
                        "amount": 1550,
                    }
                ],
                "discount_amount": 0,
                "is_credit": False,
            },
            headers=auth_headers,
        )
        assert response.status_code == 400
        assert "Nenhuma sessão de caixa aberta" in response.json()["detail"]
