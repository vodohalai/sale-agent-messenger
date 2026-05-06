import uuid
import time
import hashlib
from typing import Optional
from fastapi import HTTPException, Header

class AuthService:
    def __init__(self):
        self._admins = {
            "admin": {
                "id": "admin_001",
                "username": "admin",
                "password_hash": "03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4",
                "role": "admin"
            }
        }
        self._tokens = {}
    
    def hash_password(self, password: str) -> str:
        return hashlib.sha256(password.encode()).hexdigest()
    
    def verify_password(self, password: str, password_hash: str) -> bool:
        return self.hash_password(password) == password_hash
    
    def login(self, username: str, password: str) -> Optional[dict]:
        admin = self._admins.get(username)
        if not admin:
            return None
        
        if not self.verify_password(password, admin["password_hash"]):
            return None
        
        token = str(uuid.uuid4())
        self._tokens[token] = {
            "user_id": admin["id"],
            "username": admin["username"],
            "role": admin["role"],
            "created_at": time.time()
        }
        
        return {
            "token": token,
            "user": {
                "id": admin["id"],
                "username": admin["username"],
                "role": admin["role"]
            }
        }
    
    def verify_token(self, token: str) -> Optional[dict]:
        return self._tokens.get(token)
    
    def logout(self, token: str) -> bool:
        if token in self._tokens:
            del self._tokens[token]
            return True
        return False

auth_service = AuthService()

async def verify_admin(x_admin_token: Optional[str] = Header(None)) -> dict:
    if not x_admin_token:
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    user = auth_service.verify_token(x_admin_token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    return user
