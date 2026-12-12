from decimal import Decimal
import re

def format_aoa(value: Decimal) -> str:
    """Formata valor em AOA"""
    if value is None:
        return "Kz 0,00"
    
    if isinstance(value, (int, float)):
        value = Decimal(str(value))
    
    # Para valores grandes, usar abreviação
    if value >= Decimal('1000000'):
        return f"Kz {(value / Decimal('1000000')).quantize(Decimal('0.1'))}M"
    if value >= Decimal('1000'):
        return f"Kz {(value / Decimal('1000')).quantize(Decimal('0.1'))}k"
    
    return f"Kz {value:.2f}".replace('.', ',')

def parse_aoa(text: str) -> Decimal:
    """Converte string para Decimal em AOA"""
    if not text:
        return Decimal('0')
    
    # Remove "Kz", espaços, substitui vírgula por ponto
    cleaned = re.sub(r'[Kz\s]', '', text)
    cleaned = cleaned.replace(',', '.')
    
    # Remove caracteres não numéricos (exceto ponto)
    cleaned = re.sub(r'[^\d.]', '', cleaned)
    
    try:
        return Decimal(cleaned)
    except:
        return Decimal('0')