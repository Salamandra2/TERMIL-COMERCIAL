"""Initial migration

Revision ID: 001
Revises: 
Create Date: 2024-01-01

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '001'
down_revision = None
branch_labels = None
depends_on = None

def upgrade():
    # Criar tabela de usuários
    op.create_table(
        'users',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('username', sa.String(length=50), nullable=False),
        sa.Column('email', sa.String(length=100), nullable=True),
        sa.Column('full_name', sa.String(length=200), nullable=False),
        sa.Column('hashed_password', sa.String(length=200), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=True),
        sa.Column('is_admin', sa.Boolean(), nullable=True),
        sa.Column('role', sa.String(length=50), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_users_id'), 'users', ['id'], unique=False)
    op.create_index(op.f('ix_users_username'), 'users', ['username'], unique=True)

    # Criar tabela de produtos
    op.create_table(
        'products',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=200), nullable=False),
        sa.Column('barcode', sa.String(length=50), nullable=True),
        sa.Column('category', sa.String(length=100), nullable=True),
        sa.Column('cost_price', sa.DECIMAL(precision=12, scale=2), nullable=False),
        sa.Column('sale_price', sa.DECIMAL(precision=12, scale=2), nullable=False),
        sa.Column('stock_quantity', sa.DECIMAL(precision=10, scale=3), nullable=True),
        sa.Column('min_stock', sa.DECIMAL(precision=10, scale=3), nullable=True),
        sa.Column('is_by_weight', sa.Boolean(), nullable=True),
        sa.Column('vat_rate', sa.DECIMAL(precision=5, scale=2), nullable=True),
        sa.Column('vat_exempt', sa.Boolean(), nullable=True),
        sa.Column('expiry_date', sa.Date(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_products_barcode'), 'products', ['barcode'], unique=True)
    op.create_index(op.f('ix_products_id'), 'products', ['id'], unique=False)

    # Criar tabela de clientes
    op.create_table(
        'customers',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=200), nullable=False),
        sa.Column('phone', sa.String(length=20), nullable=True),
        sa.Column('bi_number', sa.String(length=20), nullable=True),
        sa.Column('nif', sa.String(length=20), nullable=True),
        sa.Column('credit_limit', sa.DECIMAL(precision=12, scale=2), nullable=True),
        sa.Column('total_debt', sa.DECIMAL(precision=12, scale=2), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_customers_bi_number'), 'customers', ['bi_number'], unique=True)
    op.create_index(op.f('ix_customers_id'), 'customers', ['id'], unique=False)

    # Criar tabela de vendas
    op.create_table(
        'sales',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('customer_id', sa.Integer(), nullable=True),
        sa.Column('sale_date', sa.DateTime(), nullable=True),
        sa.Column('subtotal', sa.DECIMAL(precision=12, scale=2), nullable=False),
        sa.Column('vat_amount', sa.DECIMAL(precision=12, scale=2), nullable=True),
        sa.Column('discount_amount', sa.DECIMAL(precision=12, scale=2), nullable=True),
        sa.Column('total_amount', sa.DECIMAL(precision=12, scale=2), nullable=False),
        sa.Column('payment_method', sa.String(length=50), nullable=False),
        sa.Column('is_credit', sa.Boolean(), nullable=True),
        sa.Column('credit_paid', sa.DECIMAL(precision=12, scale=2), nullable=True),
        sa.Column('sale_type', sa.String(length=20), nullable=True),
        sa.Column('invoice_number', sa.String(length=50), nullable=True),
        sa.Column('cashier_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.String(length=20), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['customer_id'], ['customers.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_sales_id'), 'sales', ['id'], unique=False)
    op.create_index(op.f('ix_sales_invoice_number'), 'sales', ['invoice_number'], unique=True)

    # Criar tabela de itens de venda
    op.create_table(
        'sale_items',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('sale_id', sa.Integer(), nullable=True),
        sa.Column('product_id', sa.Integer(), nullable=True),
        sa.Column('quantity', sa.DECIMAL(precision=10, scale=3), nullable=False),
        sa.Column('unit_price', sa.DECIMAL(precision=12, scale=2), nullable=False),
        sa.Column('vat_rate', sa.DECIMAL(precision=5, scale=2), nullable=True),
        sa.Column('vat_amount', sa.DECIMAL(precision=12, scale=2), nullable=True),
        sa.Column('total_price', sa.DECIMAL(precision=12, scale=2), nullable=False),
        sa.Column('is_by_weight', sa.Boolean(), nullable=True),
        sa.Column('weight_kg', sa.DECIMAL(precision=10, scale=3), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['product_id'], ['products.id'], ),
        sa.ForeignKeyConstraint(['sale_id'], ['sales.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_sale_items_id'), 'sale_items', ['id'], unique=False)

    # Criar tabela de pagamentos
    op.create_table(
        'sale_payments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('sale_id', sa.Integer(), nullable=True),
        sa.Column('payment_type', sa.String(length=30), nullable=False),
        sa.Column('amount', sa.DECIMAL(precision=12, scale=2), nullable=False),
        sa.Column('reference', sa.String(length=100), nullable=True),
        sa.Column('change_given', sa.DECIMAL(precision=12, scale=2), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['sale_id'], ['sales.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_sale_payments_id'), 'sale_payments', ['id'], unique=False)

def downgrade():
    op.drop_table('sale_payments')
    op.drop_table('sale_items')
    op.drop_table('sales')
    op.drop_table('customers')
    op.drop_table('products')
    op.drop_table('users')