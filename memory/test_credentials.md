# Credenciais de Teste - POS Termil Comercial (Angola)

## Admin (Gestor)
- email: admin@termilcomercial.ao
- password: admin123
- role: admin

## Operador de Caixa
- email: caixa@termilcomercial.ao
- password: caixa123
- role: cashier

## Endpoints de Auth
- POST /api/auth/login
- POST /api/auth/logout
- GET  /api/auth/me

Auth via httpOnly cookies (access_token/refresh_token) e também Bearer token retornado no login.
Dados demo são semeados no startup (produtos e clientes angolanos).