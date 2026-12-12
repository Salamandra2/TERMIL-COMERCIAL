import random
import string

def generate_barcode(prefix: str = "560") -> str:
    """Gera código de barras EAN-13"""
    # Prefixo + 9 dígitos aleatórios
    base = prefix + ''.join(random.choices(string.digits, k=9))
    
    # Calcula dígito verificador
    check_digit = calculate_ean13_check_digit(base)
    
    return base + str(check_digit)

def calculate_ean13_check_digit(code: str) -> int:
    """Calcula dígito verificador EAN-13"""
    if len(code) != 12:
        raise ValueError("Código deve ter 12 dígitos")
    
    total = 0
    for i, digit in enumerate(code):
        num = int(digit)
        if i % 2 == 0:
            total += num * 1
        else:
            total += num * 3
    
    return (10 - (total % 10)) % 10

def is_valid_ean13(code: str) -> bool:
    """Verifica se código EAN-13 é válido"""
    if len(code) != 13:
        return False
    
    if not code.isdigit():
        return False
    
    check_digit = int(code[-1])
    calculated = calculate_ean13_check_digit(code[:-1])
    
    return check_digit == calculated