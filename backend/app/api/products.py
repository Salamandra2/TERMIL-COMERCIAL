from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.models.product import Product as ProductModel
from app.schemas.product import ProductCreate, Product
from decimal import Decimal

router = APIRouter()

@router.post("/", response_model=Product)
def create_product(product: ProductCreate, db: Session = Depends(get_db)):
    db_product = ProductModel(**product.dict())
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product

@router.get("/", response_model=List[Product])
def get_products(search: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(ProductModel).filter(ProductModel.is_active == True)
    if search:
        query = query.filter(ProductModel.name.ilike(f"%{search}%"))
    return query.limit(100).all()

@router.get("/barcode/{barcode}", response_model=Product)
def get_product_by_barcode(barcode: str, db: Session = Depends(get_db)):
    product = db.query(ProductModel).filter(ProductModel.barcode == barcode).first()
    if not product:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
    return product