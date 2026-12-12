from pydantic import BaseModel
from typing import List, Optional, Dict
from decimal import Decimal
from datetime import date, datetime

class TopProduct(BaseModel):
    product_id: int
    product_name: str
    quantity_sold: Decimal
    total_revenue: Decimal
    total_cost: Optional[Decimal]
    profit: Optional[Decimal]
    profit_margin: Optional[Decimal]

class SalesSummary(BaseModel):
    date: date
    total_sales: int
    total_revenue: Decimal
    total_vat: Decimal
    average_ticket: Decimal
    payment_methods: Dict[str, Decimal]
    credit_sales: Decimal
    cash_sales: Decimal

class DailyReport(BaseModel):
    date: date
    total_sales: int
    total_revenue: Decimal
    total_vat: Decimal
    cash_sales: Decimal
    tpa_sales: Decimal
    express_sales: Decimal
    multicaixa_sales: Decimal
    credit_sales: Decimal
    top_products: List[TopProduct]
    profit_margin_estimate: Decimal
    expenses: Optional[Decimal] = Decimal('0')
    net_profit: Optional[Decimal]

class MonthlyReport(BaseModel):
    month: str
    year: int
    total_sales: int
    total_revenue: Decimal
    total_vat: Decimal
    daily_average: Decimal
    top_products: List[TopProduct]
    payment_methods: Dict[str, Decimal]
    profit_margin: Decimal
    growth_percentage: Optional[Decimal]