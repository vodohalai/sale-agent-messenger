from fastapi import APIRouter, Request
from ..models.schemas import ChatRequest, ChatResponse, Product
from ..services.ai_service import AIService
from ..services.conversation_service import ConversationService
from ..services.product_service import ProductService

router = APIRouter()
ai_service = AIService()
conversation_service = ConversationService()
product_service = ProductService()

@router.post("/api/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    conversation = conversation_service.get_or_create(
        platform=request.platform,
        platform_user_id=request.platform_user_id
    )
    
    if request.language:
        conversation["language"] = request.language
    
    conversation_service.add_message(
        conversation_id=conversation["id"],
        role="user",
        content=request.message
    )
    
    history = conversation_service.get_history(conversation["id"])
    
    response_text = await ai_service.generate_response(
        messages=history,
        conversation_context={"language": conversation.get("language", "vi")}
    )
    
    product_ids = ai_service.extract_products(response_text)
    products = []
    if product_ids:
        products = await product_service.get_by_ids(product_ids)
    
    conversation_service.add_message(
        conversation_id=conversation["id"],
        role="assistant",
        content=response_text,
        products_shared=product_ids
    )
    
    return ChatResponse(
        response=response_text,
        conversation_id=conversation["id"],
        products_shared=products
    )

@router.get("/api/products")
async def get_products(category: str = None, language: str = "vi"):
    products = await product_service.get_all(category=category, language=language)
    return {"products": products}

@router.get("/api/products/{product_id}")
async def get_product(product_id: str, language: str = "vi"):
    product = await product_service.get_by_id(product_id)
    if not product:
        return {"error": "Product not found"}
    return {"product": product}

@router.get("/api/products/search")
async def search_products(q: str, language: str = "vi"):
    products = await product_service.search(query=q, language=language)
    return {"products": products}

@router.get("/api/categories")
async def get_categories():
    categories = product_service.get_categories()
    return {"categories": categories}
