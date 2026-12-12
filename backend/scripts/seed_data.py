import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import SessionLocal, engine, Base
from app.models.user import User
from app.models.product import Product
from app.models.customer import Customer
from app.models.settings import CompanySettings
from app.models.token import TokenBlacklist
from app.core.security import get_password_hash
from decimal import Decimal

def seed_database():
    print("🌱 Iniciando seed do banco de dados...")
    
    # Criar tabelas
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    
    try:
        # Verificar se já existem dados
        if db.query(User).count() > 0:
            print("⚠️  Banco já possui dados. Pulando seed.")
            return
        
        # Criar usuário admin
        print("📝 Criando usuário admin...")
        admin = User(
            username="admin",
            email="admin@termilcomercial.ao",
            full_name="Administrador",
            hashed_password=get_password_hash("admin123"),
            is_admin=True,
            role="admin"
        )
        db.add(admin)
        
        # Criar usuário caixa
        cashier = User(
            username="caixa1",
            email="caixa@termilcomercial.ao",
            full_name="Caixa Principal",
            hashed_password=get_password_hash("caixa123"),
            is_admin=False,
            role="cashier"
        )
        db.add(cashier)
        
        # Criar configurações da empresa
        print("🏢 Criando configurações da empresa...")
        company = CompanySettings(
            id=1,
            company_name="TERMIL COMERCIAL",
            address="Rua Direita do Cazenga, Luanda",
            nif="5417098765",
            phone="+244 923 000 000",
            logo=None,
            footer="Documento processado por programa validado — Regime Geral de IVA (14%)",
            thank_you="Obrigado pela sua preferência!",
        )
        db.add(company)
        
        # Criar clientes
        print("👤 Criando clientes...")
        customers = [
            Customer(
                name="João Manuel",
                phone="923456789",
                bi_number="LA012345LA01",
                credit_limit=Decimal('50000')
            ),
            Customer(
                name="Maria Santos",
                phone="945678912",
                bi_number="LA012346LA02",
                credit_limit=Decimal('30000')
            ),
            Customer(
                name="Carlos Ferreira",
                phone="967891234",
                bi_number="LA012347LA03",
                credit_limit=Decimal('25000')
            )
        ]
        for customer in customers:
            db.add(customer)
        
        # Criar produtos
        print("📦 Criando produtos...")
        products = [
            Product(
                name="Arroz Branco 5kg",
                barcode="5601234567890",
                category="Alimentos",
                cost_price=Decimal('1250'),
                sale_price=Decimal('1550'),
                stock_quantity=Decimal('50'),
                min_stock=Decimal('10'),
                vat_rate=Decimal('14')
            ),
            Product(
                name="Feijão Preto 1kg",
                barcode="5601234567891",
                category="Alimentos",
                cost_price=Decimal('350'),
                sale_price=Decimal('450'),
                stock_quantity=Decimal('30'),
                min_stock=Decimal('5'),
                vat_rate=Decimal('14')
            ),
            Product(
                name="Açúcar 1kg",
                barcode="5601234567892",
                category="Alimentos",
                cost_price=Decimal('280'),
                sale_price=Decimal('380'),
                stock_quantity=Decimal('40'),
                min_stock=Decimal('8'),
                vat_rate=Decimal('14')
            ),
            Product(
                name="Óleo de Cozinha 1L",
                barcode="5601234567893",
                category="Alimentos",
                cost_price=Decimal('450'),
                sale_price=Decimal('580'),
                stock_quantity=Decimal('25'),
                min_stock=Decimal('5'),
                vat_rate=Decimal('14')
            ),
            Product(
                name="Sabão em Barra 5kg",
                barcode="5601234567894",
                category="Limpeza",
                cost_price=Decimal('1800'),
                sale_price=Decimal('2200'),
                stock_quantity=Decimal('15'),
                min_stock=Decimal('3'),
                vat_rate=Decimal('14')
            ),
            Product(
                name="Coca-Cola 1.5L",
                barcode="5601234567895",
                category="Bebidas",
                cost_price=Decimal('280'),
                sale_price=Decimal('380'),
                stock_quantity=Decimal('60'),
                min_stock=Decimal('12'),
                vat_rate=Decimal('14')
            ),
            Product(
                name="Água Mineral 1.5L",
                barcode="5601234567896",
                category="Bebidas",
                cost_price=Decimal('120'),
                sale_price=Decimal('180'),
                stock_quantity=Decimal('80'),
                min_stock=Decimal('15'),
                vat_rate=Decimal('14')
            ),
            Product(
                name="Detergente Líquido 1L",
                barcode="5601234567897",
                category="Limpeza",
                cost_price=Decimal('280'),
                sale_price=Decimal('380'),
                stock_quantity=Decimal('30'),
                min_stock=Decimal('6'),
                vat_rate=Decimal('14')
            ),
            Product(
                name="Manteiga 250g",
                barcode="5601234567898",
                category="Alimentos",
                cost_price=Decimal('350'),
                sale_price=Decimal('450'),
                stock_quantity=Decimal('12'),
                min_stock=Decimal('3'),
                vat_rate=Decimal('14')
            )
        ]
        for product in products:
            db.add(product)
        
        db.commit()
        print("✅ Seed concluído com sucesso!")
        print(f"   - {db.query(User).count()} usuários")
        print(f"   - {db.query(Customer).count()} clientes")
        print(f"   - {db.query(Product).count()} produtos")
        
    except Exception as e:
        print(f"❌ Erro durante o seed: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()