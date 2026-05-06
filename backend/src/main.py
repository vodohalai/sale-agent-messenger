from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routes import webhooks, chat, admin, broadcast

app = FastAPI(title="Sales Agent Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(webhooks.router)
app.include_router(chat.router)
app.include_router(admin.router)
app.include_router(broadcast.router)

@app.get("/")
async def root():
    return {"status": "ok", "service": "sales-agent", "version": "1.0.0"}

@app.get("/api/health")
async def health():
    return {"status": "healthy"}
