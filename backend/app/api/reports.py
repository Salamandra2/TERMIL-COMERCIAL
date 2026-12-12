from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models import Sale, SaleItem, Product
from datetime import datetime, timedelta

router = APIRouter()

@router.get("/daily/{date}")
def get_daily_report(date: str, db: Session = Depends(get_db)):
    try:
        report_date = datetime.strptime(date, "%Y-%m-%d").date()
    except:
        raise HTTPException(status_code=400, detail="Data inválida")
    
    sales = db.query(Sale).filter(Sale.sale_date >= report_date).all()
    
    total_revenue = sum(s.total_amount for s in sales)
    total_vat = sum(s.vat_amount for s in sales)
    
    return {
        "date": date,
        "total_sales": len(sales),
        "total_revenue": total_revenue,
        "total_vat": total_vat,
        "average_ticket": total_revenue / len(sales) if len(sales) > 0 else 0
    }

@router.get("/top-products")
def get_top_products(days: int = 30, db: Session = Depends(get_db)):
    start_date = datetime.now() - timedelta(days=days)
    
    results = db.query(
        Product.name,
        Product.id,
        db.func.sum(SaleItem.quantity).label("total_sold"),
        db.func.sum(SaleItem.total_price).label("total_revenue")
    ).join(SaleItem, SaleItem.product_id == Product.id)\
     .join(Sale, Sale.id == SaleItem.sale_id)\
     .filter(Sale.sale_date >= start_date)\
     .group_by(Product.id)\
     .order_by(db.func.sum(SaleItem.quantity).desc())\
     .limit(10).all()
    
    return [
        {
            "product_id": r.id,
            "product_name": r.name,
            "quantity_sold": r.total_sold,
            "total_revenue": r.total_revenue
        }
        for r in results
    ]