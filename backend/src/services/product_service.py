import uuid
import time
from typing import List, Optional, Dict
from ..models.schemas import Product, ProductCreate

class ProductService:
    def __init__(self):
        self._products: Dict[str, dict] = {}
        self._initialize_sample_products()
    
    def _initialize_sample_products(self):
        sample_products = [
            {
                "id": "prod_001",
                "name_vi": "iPhone 15 Pro Max",
                "name_en": "iPhone 15 Pro Max",
                "description_vi": "Điện thoại flagship mới nhất của Apple với chip A17 Pro",
                "description_en": "Latest Apple flagship phone with A17 Pro chip",
                "price": 34990000,
                "currency": "VND",
                "category": "Electronics",
                "image_url": "https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-finish-select-202309-6-1inch_GEO_VN?wid=940&hei=1112&fmt=png-alpha",
                "stock": 50
            },
            {
                "id": "prod_002",
                "name_vi": "MacBook Pro M3",
                "name_en": "MacBook Pro M3",
                "description_vi": "Laptop chuyên nghiệp với chip M3, pin 22 giờ",
                "description_en": "Professional laptop with M3 chip, 22-hour battery",
                "price": 49990000,
                "currency": "VND",
                "category": "Electronics",
                "image_url": "https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/mbp14-spacegray-select-202310?wid=940&hei=1112&fmt=png-alpha",
                "stock": 30
            },
            {
                "id": "prod_003",
                "name_vi": "Tai nghe AirPods Pro 2",
                "name_en": "AirPods Pro 2",
                "description_vi": "Tai nghe không dây với chống ồn chủ động",
                "description_en": "Wireless earbuds with active noise cancellation",
                "price": 6990000,
                "currency": "VND",
                "category": "Accessories",
                "image_url": "https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/MQD83?wid=940&hei=1112&fmt=png-alpha",
                "stock": 100
            },
            {
                "id": "prod_004",
                "name_vi": "Apple Watch Series 9",
                "name_en": "Apple Watch Series 9",
                "description_vi": "Đồng hồ thông minh với tính năng theo dõi sức khỏe",
                "description_en": "Smartwatch with health monitoring features",
                "price": 11990000,
                "currency": "VND",
                "category": "Wearables",
                "image_url": "https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/FGW33?wid=940&hei=1112&fmt=png-alpha",
                "stock": 75
            },
            {
                "id": "prod_005",
                "name_vi": "iPad Pro 12.9 inch",
                "name_en": "iPad Pro 12.9 inch",
                "description_vi": "Tablet cao cấp với màn hình Liquid Retina XDR",
                "description_en": "Premium tablet with Liquid Retina XDR display",
                "price": 28990000,
                "currency": "VND",
                "category": "Electronics",
                "image_url": "https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/ipad-pro-13-select-cell-spacegray-202210?wid=940&hei=1112&fmt=png-alpha",
                "stock": 40
            }
        ]
        
        for product in sample_products:
            self._products[product["id"]] = product
    
    async def get_all(self, category: Optional[str] = None, language: str = "vi") -> List[dict]:
        products = list(self._products.values())
        
        if category:
            products = [p for p in products if p.get("category") == category]
        
        return products
    
    async def get_by_id(self, product_id: str) -> Optional[dict]:
        return self._products.get(product_id)
    
    async def get_by_ids(self, product_ids: List[str]) -> List[dict]:
        return [self._products[pid] for pid in product_ids if pid in self._products]
    
    async def search(self, query: str, language: str = "vi") -> List[dict]:
        query_lower = query.lower()
        name_field = "name_vi" if language == "vi" else "name_en"
        
        results = []
        for product in self._products.values():
            name = product.get(name_field, "").lower()
            desc = product.get(f"description_{language}", "").lower()
            category = product.get("category", "").lower()
            
            if query_lower in name or query_lower in desc or query_lower in category:
                results.append(product)
        
        return results
    
    async def create(self, product_data: dict) -> dict:
        product_id = f"prod_{uuid.uuid4().hex[:8]}"
        product = {
            "id": product_id,
            **product_data,
            "created_at": time.strftime("%Y-%m-%d %H:%M:%S"),
            "updated_at": time.strftime("%Y-%m-%d %H:%M:%S")
        }
        self._products[product_id] = product
        return product
    
    async def update(self, product_id: str, data: dict) -> Optional[dict]:
        if product_id not in self._products:
            return None
        
        product = self._products[product_id]
        product.update(data)
        product["updated_at"] = time.strftime("%Y-%m-%d %H:%M:%S")
        
        return product
    
    async def delete(self, product_id: str) -> bool:
        if product_id in self._products:
            del self._products[product_id]
            return True
        return False
    
    def get_categories(self) -> List[str]:
        categories = set()
        for product in self._products.values():
            if product.get("category"):
                categories.add(product["category"])
        return sorted(list(categories))
