import re

def extract_urls(text: str) -> list:
    url_pattern = r'https?://[^\s<>"{}|\\^`\[\]]+'
    return re.findall(url_pattern, text)

def validate_product_id(product_id: str) -> bool:
    return bool(re.match(r'^prod_[a-zA-Z0-9]+$', product_id))

def format_price(price: float, currency: str = "VND") -> str:
    if currency == "VND":
        return f"{price:,.0f} đ"
    return f"{price:,.2f} {currency}"

def generate_conversation_id(platform: str, user_id: str) -> str:
    return f"{platform}_{user_id}"

def parse_language_from_locale(locale: str) -> str:
    if locale and locale.lower().startswith("en"):
        return "en"
    return "vi"
