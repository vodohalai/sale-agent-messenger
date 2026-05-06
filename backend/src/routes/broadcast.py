from fastapi import APIRouter, Depends, HTTPException
import uuid
import time
from typing import Optional, Dict, List
from ..services.auth_service import verify_admin
from ..services.facebook_service import FacebookService
from ..services.conversation_service import ConversationService

router = APIRouter()
fb_service = FacebookService()
conversation_service = ConversationService()

class BroadcastStore:
    def __init__(self):
        self._broadcasts: Dict[str, dict] = {}
    
    def create(self, data: dict) -> dict:
        broadcast_id = str(uuid.uuid4())
        broadcast = {
            "id": broadcast_id,
            **data,
            "sent_count": 0,
            "status": "pending",
            "created_at": time.strftime("%Y-%m-%d %H:%M:%S")
        }
        self._broadcasts[broadcast_id] = broadcast
        return broadcast
    
    def get(self, broadcast_id: str) -> Optional[dict]:
        return self._broadcasts.get(broadcast_id)
    
    def get_all(self) -> List[dict]:
        return sorted(
            list(self._broadcasts.values()),
            key=lambda x: x["created_at"],
            reverse=True
        )
    
    def update(self, broadcast_id: str, data: dict) -> Optional[dict]:
        if broadcast_id not in self._broadcasts:
            return None
        self._broadcasts[broadcast_id].update(data)
        return self._broadcasts[broadcast_id]
    
    def delete(self, broadcast_id: str) -> bool:
        if broadcast_id in self._broadcasts:
            del self._broadcasts[broadcast_id]
            return True
        return False

broadcast_store = BroadcastStore()

@router.get("/api/admin/broadcasts")
async def list_broadcasts(authorized: dict = Depends(verify_admin)):
    broadcasts = broadcast_store.get_all()
    return {"broadcasts": broadcasts}

@router.post("/api/admin/broadcast")
async def create_broadcast(
    title: str,
    message: str,
    target_platform: str = "all",
    scheduled_at: Optional[str] = None,
    authorized: dict = Depends(verify_admin)
):
    broadcast = broadcast_store.create({
        "title": title,
        "message": message,
        "target_platform": target_platform,
        "scheduled_at": scheduled_at
    })
    return {"broadcast": broadcast}

@router.post("/api/admin/broadcast/{broadcast_id}/send")
async def send_broadcast(
    broadcast_id: str,
    authorized: dict = Depends(verify_admin)
):
    broadcast = broadcast_store.get(broadcast_id)
    if not broadcast:
        raise HTTPException(status_code=404, detail="Broadcast not found")
    
    target_platform = broadcast.get("target_platform", "all")
    message = broadcast["message"]
    
    sent_count = 0
    
    if target_platform in ["all", "facebook"]:
        conversations = conversation_service.get_all_conversations(platform="facebook")
        for conv in conversations:
            try:
                await fb_service.send_message(conv["platform_user_id"], message)
                sent_count += 1
            except:
                pass
    
    if target_platform in ["all", "webchat"]:
        conversations = conversation_service.get_all_conversations(platform="webchat")
        sent_count += len(conversations)
    
    broadcast_store.update(broadcast_id, {
        "status": "sent",
        "sent_count": sent_count
    })
    
    return {"status": "ok", "sent_count": sent_count}

@router.delete("/api/admin/broadcast/{broadcast_id}")
async def delete_broadcast(
    broadcast_id: str,
    authorized: dict = Depends(verify_admin)
):
    deleted = broadcast_store.delete(broadcast_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Broadcast not found")
    return {"status": "ok"}
