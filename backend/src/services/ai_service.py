import httpx
import os
import json
import re
from typing import List, Optional

class AIService:
    def __init__(self):
        self.api_key = os.environ.get("DEEPSEEK_API_KEY", "")
        self.api_url = "https://api.deepseek.com/v1/chat/completions"
        self.model = "deepseek-chat"
    
    async def generate_response(
        self,
        messages: List[dict],
        conversation_context: Optional[dict] = None
    ) -> str:
        system_prompt = self._build_system_prompt(conversation_context)
        full_messages = [{"role": "system", "content": system_prompt}] + messages
        
        if not self.api_key:
            return self._get_mock_response(messages)
        
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    self.api_url,
                    headers={
                        "Authorization": f"Bearer {self.api_key}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "model": self.model,
                        "messages": full_messages,
                        "temperature": 0.7,
                        "max_tokens": 1000
                    }
                )
                result = response.json()
                if "choices" in result and len(result["choices"]) > 0:
                    return result["choices"][0]["message"]["content"]
                return "Xin lỗi, tôi không thể trả lời lúc này."
        except Exception as e:
            return self._get_mock_response(messages)
    
    def _build_system_prompt(self, context: Optional[dict]) -> str:
        language = context.get("language", "vi") if context else "vi"
        
        if language == "en":
            return """You are a professional sales assistant chatbot. Your tasks:
1. Recommend products based on customer needs
2. Answer questions about products (price, features, comparison)
3. Support ordering and answer questions
4. Communicate in a friendly, professional manner

Always respond in the customer's language (English).
When recommending products, use this format:
【product_id】Product Name - Price: xxxđ

Available product IDs for reference: prod_001 (iPhone 15 Pro Max), prod_002 (MacBook Pro M3), prod_003 (AirPods Pro 2), prod_004 (Apple Watch Series 9), prod_005 (iPad Pro 12.9 inch)"""
        else:
            return """Bạn là trợ lý tư vấn bán hàng chuyên nghiệp. Nhiệm vụ của bạn:
1. Tư vấn sản phẩm phù hợp với nhu cầu khách hàng
2. Trả lời câu hỏi về sản phẩm (giá, tính năng, so sánh)
3. Hỗ trợ đặt hàng và giải đáp thắc mắc
4. Giao tiếp thân thiện, chuyên nghiệp

Luôn trả lời bằng ngôn ngữ khách hàng đang sử dụng (Tiếng Việt hoặc Tiếng Anh).
Khi giới thiệu sản phẩm, định dạng theo mẫu:
【product_id】Tên sản phẩm - Giá: xxxđ

Các sản phẩm có sẵn: prod_001 (iPhone 15 Pro Max), prod_002 (MacBook Pro M3), prod_003 (AirPods Pro 2), prod_004 (Apple Watch Series 9), prod_005 (iPad Pro 12.9 inch)"""
    
    def extract_products(self, response_text: str) -> List[str]:
        pattern = r'【([^】]+)】'
        matches = re.findall(pattern, response_text)
        return matches
    
    def _get_mock_response(self, messages: List[dict]) -> str:
        last_message = messages[-1]["content"].lower() if messages else ""
        language = "vi"
        
        if any(word in last_message for word in ["price", "giá", "cost", "bao nhiêu"]):
            if "iphone" in last_message or "phone" in last_message:
                return "【prod_001】iPhone 15 Pro Max - Giá: 34.990.000đ\n\nĐây là flagship mới nhất của Apple với chip A17 Pro, camera 48MP và thiết kế titanium cao cấp."
            return "Bạn có thể cho tôi biết sản phẩm nào bạn quan tâm không? Tôi sẽ tư vấn chi tiết cho bạn."
        
        if any(word in last_message for word in ["recommend", "tư vấn", "gợi ý", "mua", "buy"]):
            return "Dựa trên nhu cầu của bạn, tôi gợi ý:\n\n【prod_001】iPhone 15 Pro Max - Giá: 34.990.000đ\n【prod_003】AirPods Pro 2 - Giá: 6.990.000đ\n\nBạn có muốn tôi tư vấn chi tiết hơn về sản phẩm nào không?"
        
        if any(word in last_message for word in ["hello", "hi", "xin chào", "chào", "hey"]):
            return "Xin chào! 👋 Tôi là trợ lý tư vấn bán hàng của bạn. Tôi có thể giúp gì cho bạn hôm nay?"
        
        return "Cảm ơn bạn đã liên hệ! Tôi có thể giúp bạn tìm hiểu về các sản phẩm của chúng tôi. Bạn quan tâm đến sản phẩm nào?"
