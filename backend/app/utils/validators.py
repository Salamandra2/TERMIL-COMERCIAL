import re
from typing import Optional

def validate_barcode(barcode: str) -> bool:
    """Valida código de barras EAN-13"""
    if not barcode:
        return False
    
    # Remove espaços
    barcode = barcode.strip()
    
    # Verifica se tem 8 ou 13 dígitos
    if len(barcode) not in [8, 13]:
        return False
    
    # Verifica se são apenas números
    if not barcode.isdigit():
        return False
    
    return True

def validate_bi(bi_number: str) -> bool:
    """Valida número de BI angolano"""
    if not bi_number:
        return False
    
    bi_number = bi_number.strip().upper()
    
    # Formato: 2 letras + 6 dígitos + 2 letras + 2 dígitos
    # Exemplo: LA012345LA01
    pattern = r'^[A-Z]{2}\d{6}[A-Z]{2}\d{2}$'
    
    if re.match(pattern, bi_number):
        return True
    
    # Formato alternativo: 9 dígitos + 2 letras
    # Exemplo: 012345678LA
    pattern2 = r'^\d{9}[A-Z]{2}$'
    
    return bool(re.match(pattern2, bi_number))

def validate_phone(phone: str) -> bool:
    """Valida número de telefone angolano"""
    if not phone:
        return True  # Telefone é opcional
    
    phone = phone.strip()
    
    # Remove caracteres especiais
    phone = re.sub(r'[+\s\-()]', '', phone)
    
    # Começa com 9 e tem 9 dígitos
    if phone.startswith('9') and len(phone) == 9:
        return True
    
    # Começa com 244 e tem 12 dígitos (código internacional)
    if phone.startswith('244') and len(phone) == 12:
        return True
    
    return False

def validate_email(email: str) -> bool:
    """Valida email"""
    if not email:
        return True  # Email é opcional
    
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))