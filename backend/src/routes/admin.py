from fastapi import APIRouter, Depends, HTTPException
from typing import Optional
from ..services.auth_service import verify_admin, auth_service
from ..services.product_service import ProductService
from ..services.conversation_service import ConversationService
from ..models.schemas import ProductCreate, ProductUpdate, LoginRequest

router = APIRouter()
product_service = ProductService()
conversation_service = ConversationService()

@router.post("/api/admin/login")
async def login(request: LoginRequest):
    result = auth_service.login(request.username, request.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result

@router.post("/api/admin/logout")
async def logout(authorized: dict = Depends(verify_admin)):
    token = authorized.get("_token")
    if token:
        auth_service.logout(token)
    return {"status": "ok"}

@router.get("/api/admin/stats")
async def get_stats(authorized: dict = Depends(verify_admin)):
    stats = conversation_service.get_stats()
    products = await product_service.get_all()
    stats["total_products"] = len(products)
    return stats

@router.get("/api/admin/products")
async def list_products(
    category: Optional[str] = None,
    page: int = 1,
    limit: int = 20,
    authorized: dict = Depends(verify_admin)
):
    products = await product_service.get_all(category=category)
    total = len(products)
    start = (page - 1) * limit
    end = start + limit
    return {
        "products": products[start:end],
        "total": total,
        "page": page,
        "limit": limit
    }

@router.get("/api/admin/products/{product_id}")
async def get_product(
    product_id: str,
    authorized: dict = Depends(verify_admin)
):
    product = await product_service.get_by_id(product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"product": product}

@router.post("/api/admin/products")
async def create_product(
    product: ProductCreate,
    authorized: dict = Depends(verify_admin)
):
    new_product = await product_service.create(product.model_dump())
    return {"product": new_product}

@router.put("/api/admin/products/{product_id}")
async def update_product(
    product_id: str,
    product: ProductUpdate,
    authorized: dict = Depends(verify_admin)
):
    updated = await product_service.update(product_id, product.model_dump(exclude_unset=True))
    if not updated:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"product": updated}

@router.delete("/api/admin/products/{product_id}")
async def delete_product(
    product_id: str,
    authorized: dict = Depends(verify_admin)
):
    deleted = await product_service.delete(product_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"status": "ok"}

@router.get("/api/admin/categories")
async def list_categories(authorized: dict = Depends(verify_admin)):
    categories = product_service.get_categories()
    return {"categories": categories}

@router.get("/api/admin/conversations")
async def list_conversations(
    platform: Optional[str] = None,
    page: int = 1,
    limit: int = 20,
    authorized: dict = Depends(verify_admin)
):
    conversations = conversation_service.get_all_conversations(platform=platform)
    total = len(conversations)
    start = (page - 1) * limit
    end = start + limit
    return {
        "conversations": conversations[start:end],
        "total": total,
        "page": page,
        "limit": limit
    }

@router.get("/api/admin/conversations/{conversation_id}")
async def get_conversation(
    conversation_id: str,
    authorized: dict = Depends(verify_admin)
):
    messages = conversation_service.get_conversation_messages(conversation_id)
    return {"messages": messages}
