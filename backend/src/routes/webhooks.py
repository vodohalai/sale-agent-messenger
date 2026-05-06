from fastapi import APIRouter, Request, Query, HTTPException
from .services.facebook_service import FacebookService
from .services.ai_service import AIService
from .services.conversation_service import ConversationService

router = APIRouter()
fb_service = FacebookService()
ai_service = AIService()
conversation_service = ConversationService()

@router.get("/webhook")
async def verify_webhook(
    mode: str = Query(...),
    token: str = Query(...),
    challenge: str = Query(...)
):
    if fb_service.verify_webhook(mode, token, challenge):
        return int(challenge)
    raise HTTPException(status_code=403, detail="Webhook verification failed")

@router.post("/webhook")
async def handle_webhook(request: Request):
    try:
        body = await request.json()
    except:
        return {"status": "ok"}
    
    try:
        entry = body.get("entry", [{}])[0]
        if not entry:
            return {"status": "ok"}
        
        messaging = entry.get("messaging", [{}])[0]
        if not messaging:
            return {"status": "ok"}
        
        sender_id = messaging.get("sender", {}).get("id")
        message_obj = messaging.get("message", {})
        message_text = message_obj.get("text", "")
        
        if not sender_id or not message_text:
            return {"status": "ok"}
        
        user_info = await fb_service.get_user_info(sender_id)
        
        locale = user_info.get("locale", "vi_VN")
        language = "en" if locale.startswith("en") else "vi"
        
        conversation = conversation_service.get_or_create(
            platform="facebook",
            platform_user_id=sender_id
        )
        conversation["language"] = language
        
        conversation_service.add_message(
            conversation_id=conversation["id"],
            role="user",
            content=message_text
        )
        
        history = conversation_service.get_history(conversation["id"])
        
        response_text = await ai_service.generate_response(
            messages=history,
            conversation_context={"language": language}
        )
        
        product_ids = ai_service.extract_products(response_text)
        
        conversation_service.add_message(
            conversation_id=conversation["id"],
            role="assistant",
            content=response_text,
            products_shared=product_ids
        )
        
        if product_ids:
            quick_replies = [
                {"title": "📦 View Products" if language == "en" else "📦 Xem sản phẩm", "payload": "VIEW_PRODUCTS"},
                {"title": "❓ Help" if language == "en" else "❓ Trợ giúp", "payload": "HELP"},
                {"title": "💬 Talk to Human" if language == "en" else "💬 Nói chuyện với người", "payload": "TALK_HUMAN"}
            ]
            await fb_service.send_quick_replies(sender_id, response_text, quick_replies)
        else:
            await fb_service.send_message(sender_id, response_text)
        
        return {"status": "ok"}
    
    except Exception as e:
        print(f"Webhook error: {e}")
        return {"status": "ok"}
