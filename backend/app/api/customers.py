from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.models.customer import Customer as CustomerModel
from app.schemas.customer import CustomerCreate, Customer

router = APIRouter()

@router.post("/", response_model=Customer)
def create_customer(customer: CustomerCreate, db: Session = Depends(get_db)):
    db_customer = CustomerModel(**customer.dict())
    db.add(db_customer)
    db.commit()
    db.refresh(db_customer)
    return db_customer

@router.get("/", response_model=List[Customer])
def get_customers(search: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(CustomerModel).filter(CustomerModel.is_active == True)
    if search:
        query = query.filter(CustomerModel.name.ilike(f"%{search}%"))
    return query.limit(100).all()

@router.get("/{customer_id}", response_model=Customer)
def get_customer(customer_id: int, db: Session = Depends(get_db)):
    customer = db.query(CustomerModel).filter(CustomerModel.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    return customer
