import uuid
import time
from typing import List, Optional, Dict

class ConversationService:
    def __init__(self):
        self._conversations: Dict[str, dict] = {}
        self._messages: Dict[str, List[dict]] = {}
    
    def get_or_create(self, platform: str, platform_user_id: str, db=None) -> dict:
        conv_id = f"{platform}_{platform_user_id}"
        
        if conv_id not in self._conversations:
            self._conversations[conv_id] = {
                "id": conv_id,
                "platform": platform,
                "platform_user_id": platform_user_id,
                "language": "vi",
                "status": "active",
                "created_at": time.strftime("%Y-%m-%d %H:%M:%S"),
                "updated_at": time.strftime("%Y-%m-%d %H:%M:%S")
            }
            self._messages[conv_id] = []
        
        return self._conversations[conv_id]
    
    def add_message(
        self,
        conversation_id: str,
        role: str,
        content: str,
        products_shared: Optional[List[str]] = None
    ) -> dict:
        if conversation_id not in self._messages:
            self._messages[conversation_id] = []
        
        message = {
            "id": str(uuid.uuid4()),
            "conversation_id": conversation_id,
            "role": role,
            "content": content,
            "products_shared": products_shared or [],
            "created_at": time.strftime("%Y-%m-%d %H:%M:%S")
        }
        
        self._messages[conversation_id].append(message)
        
        if conversation_id in self._conversations:
            self._conversations[conversation_id]["updated_at"] = time.strftime("%Y-%m-%d %H:%M:%S")
        
        return message
    
    def get_history(self, conversation_id: str, limit: int = 10) -> List[dict]:
        if conversation_id not in self._messages:
            return []
        
        messages = self._messages[conversation_id][-limit:]
        return [
            {"role": msg["role"], "content": msg["content"]}
            for msg in messages
        ]
    
    def get_all_conversations(self, platform: Optional[str] = None) -> List[dict]:
        convs = list(self._conversations.values())
        if platform:
            convs = [c for c in convs if c["platform"] == platform]
        return sorted(convs, key=lambda x: x["updated_at"], reverse=True)
    
    def get_conversation_messages(self, conversation_id: str) -> List[dict]:
        return self._messages.get(conversation_id, [])
    
    def get_stats(self) -> dict:
        total_conversations = len(self._conversations)
        total_messages = sum(len(msgs) for msgs in self._messages.values())
        products_shared = sum(
            len(msg.get("products_shared", []))
            for msgs in self._messages.values()
            for msg in msgs
        )
        active_users = len(set(
            c["platform_user_id"]
            for c in self._conversations.values()
            if c["status"] == "active"
        ))
        
        return {
            "total_conversations": total_conversations,
            "total_messages": total_messages,
            "products_shared": products_shared,
            "active_users": active_users
        }
