from datetime import datetime
import random
import string

def generate_invoice_number(prefix: str = "FA") -> str:
    """Gera número de fatura único"""
    date_str = datetime.now().strftime("%Y%m%d")
    random_chars = ''.join(random.choices(string.digits, k=4))
    return f"{prefix}-{date_str}-{random_chars}"

def generate_receipt_number() -> str:
    """Gera número de recibo"""
    date_str = datetime.now().strftime("%Y%m%d")
    random_chars = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
    return f"REC-{date_str}-{random_chars}"

def generate_credit_note_number() -> str:
    """Gera número de nota de crédito"""
    date_str = datetime.now().strftime("%Y%m%d")
    random_chars = ''.join(random.choices(string.digits, k=4))
    return f"NC-{date_str}-{random_chars}"