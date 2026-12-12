from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from typing import List
from app.core.database import get_db
from app.core.security import get_current_user
from app.models import Product, SaleItem, SalePayment
from app.models.cash import CashSession
from app.models.customer import Customer
from app.models.sale import Sale as SaleModel
from app.schemas.sale import SaleCreate, Sale
from decimal import Decimal
import random
import string
from datetime import datetime

router = APIRouter()


def generate_invoice():
    date_str = datetime.now().strftime("%Y%m%d")
    random_chars = ''.join(random.choices(string.digits, k=4))
    return f"FA-{date_str}-{random_chars}"


@router.post("/", response_model=Sale)
def create_sale(
    sale: SaleCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    # Verificar se existe sessão de caixa aberta (item 9 - Semana 2)
    open_session = db.query(CashSession).filter(CashSession.status == "open").first()
    if not open_session:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Nenhuma sessão de caixa aberta. Abra o caixa antes de realizar vendas.",
        )

    subtotal = Decimal('0')
    vat_amount = Decimal('0')

    # Processar itens
    for item in sale.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Produto {item.product_id} não encontrado")

        if product.stock_quantity < item.quantity:
            raise HTTPException(status_code=400, detail=f"Estoque insuficiente para {product.name}")

        item_total = item.unit_price * item.quantity
        subtotal += item_total

        # Calcular IVA
        if not product.vat_exempt:
            vat_amount += item_total * (product.vat_rate / Decimal('100'))

        # Atualizar estoque
        product.stock_quantity -= item.quantity

    total = subtotal + vat_amount - sale.discount_amount

    # Determinar método de pagamento
    payment_types = [p.payment_type for p in sale.payments if p.amount > 0]
    payment_method = "mixed" if len(set(payment_types)) > 1 else (payment_types[0] if payment_types else "cash")

    # Buscar nome do cliente se fornecido
    customer_name = None
    if sale.customer_id:
        customer = db.query(Customer).filter(Customer.id == sale.customer_id).first()
        if customer:
            customer_name = customer.name

    # Determinar tipo de venda
    sale_type = "fiado" if sale.is_credit else "venda"

    # Criar venda vinculada à sessão de caixa aberta
    db_sale = SaleModel(
        customer_id=sale.customer_id,
        customer_name=customer_name,
        cashier_id=open_session.cashier_id,
        subtotal=subtotal,
        vat_amount=vat_amount,
        discount_amount=sale.discount_amount,
        total_amount=total,
        payment_method=payment_method,
        is_credit=sale.is_credit,
        credit_paid=Decimal('0'),
        sale_type=sale_type,
        invoice_number=generate_invoice(),
        status="completed",
        notes=sale.notes,
    )
    db.add(db_sale)
    db.flush()

    # Criar itens
    for item in sale.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        item_vat = 0
        if not product.vat_exempt:
            item_vat = item.unit_price * item.quantity * (product.vat_rate / Decimal('100'))

        sale_item = SaleItem(
            sale_id=db_sale.id,
            product_id=item.product_id,
            product_name=product.name,
            quantity=item.quantity,
            unit_price=item.unit_price,
            vat_rate=product.vat_rate if not product.vat_exempt else 0,
            vat_amount=item_vat,
            total_price=item.unit_price * item.quantity,
        )
        db.add(sale_item)

    # Criar pagamentos
    for payment in sale.payments:
        if payment.amount > 0:
            sale_payment = SalePayment(
                sale_id=db_sale.id,
                payment_type=payment.payment_type,
                amount=payment.amount,
                reference=payment.reference,
            )
            db.add(sale_payment)

    db.commit()

    # Carregar relacionamentos para serialização do schema Sale
    db_sale = (
        db.query(SaleModel)
        .options(joinedload(SaleModel.items), joinedload(SaleModel.payments))
        .filter(SaleModel.id == db_sale.id)
        .first()
    )

    return db_sale


@router.get("/today")
def get_today_sales(db: Session = Depends(get_db)):
    today = datetime.now().date()
    sales = db.query(SaleModel).filter(SaleModel.sale_date >= today).all()
    total = sum(s.total_amount for s in sales)
    return {"total_sales": len(sales), "total_revenue": total}
