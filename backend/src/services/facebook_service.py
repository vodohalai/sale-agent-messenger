import httpx
import os
import hashlib
import hmac

class FacebookService:
    def __init__(self):
        self.app_secret = os.environ.get("FACEBOOK_APP_SECRET", "")
        self.page_token = os.environ.get("FACEBOOK_PAGE_ACCESS_TOKEN", "")
        self.api_url = "https://graph.facebook.com/v18.0"
    
    def verify_webhook(self, mode: str, token: str, challenge: str) -> bool:
        return mode == "subscribe" and token == self.page_token
    
    def verify_signature(self, payload: str, signature: str) -> bool:
        if not self.app_secret:
            return True
        
        expected_signature = hmac.new(
            self.app_secret.encode(),
            payload.encode(),
            hashlib.sha256
        ).hexdigest()
        
        return hmac.compare_digest(f"sha256={expected_signature}", signature)
    
    async def send_message(self, recipient_id: str, message: str) -> dict:
        if not self.page_token:
            return {"success": False, "error": "No page token"}
        
        payload = {
            "recipient": {"id": recipient_id},
            "message": {"text": message}
        }
        
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.api_url}/me/messages",
                    params={"access_token": self.page_token},
                    json=payload,
                    timeout=10.0
                )
                return response.json()
        except Exception as e:
            return {"success": False, "error": str(e)}
    
    async def send_product_template(
        self,
        recipient_id: str,
        product: dict,
        language: str = "vi"
    ) -> dict:
        name_field = "name_vi" if language == "vi" else "name_en"
        desc_field = "description_vi" if language == "vi" else "description_en"
        
        product_name = product.get(name_field, product.get("name", ""))
        product_desc = product.get(desc_field, product.get("description", ""))
        product_price = f"{product.get('price', 0):,.0f} {product.get('currency', 'VND')}"
        
        elements = [{
            "title": product_name[:80],
            "subtitle": f"{product_desc[:80] if product_desc else 'No description'}\n💰 Price: {product_price}",
            "image_url": product.get("image_url", ""),
            "buttons": [{
                "type": "web_url",
                "url": f"https://example.com/product/{product['id']}",
                "title": "View Details" if language == "en" else "Xem chi tiết"
            }]
        }]
        
        payload = {
            "recipient": {"id": recipient_id},
            "message": {
                "attachment": {
                    "type": "template",
                    "payload": {
                        "template_type": "generic",
                        "elements": elements
                    }
                }
            }
        }
        
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.api_url}/me/messages",
                    params={"access_token": self.page_token},
                    json=payload,
                    timeout=10.0
                )
                return response.json()
        except Exception as e:
            return {"success": False, "error": str(e)}
    
    async def send_quick_replies(
        self,
        recipient_id: str,
        message: str,
        quick_replies: list
    ) -> dict:
        payload = {
            "recipient": {"id": recipient_id},
            "message": {
                "text": message,
                "quick_replies": [
                    {"content_type": "text", "title": r["title"], "payload": r["payload"]}
                    for r in quick_replies[:13]
                ]
            }
        }
        
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.api_url}/me/messages",
                    params={"access_token": self.page_token},
                    json=payload,
                    timeout=10.0
                )
                return response.json()
        except Exception as e:
            return {"success": False, "error": str(e)}
    
    async def get_user_info(self, user_id: str) -> dict:
        if not self.page_token:
            return {"first_name": "User"}
        
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{self.api_url}/{user_id}",
                    params={
                        "access_token": self.page_token,
                        "fields": "first_name,last_name,profile_pic,locale,timezone,gender"
                    },
                    timeout=10.0
                )
                return response.json()
        except Exception as e:
            return {"first_name": "User"}
