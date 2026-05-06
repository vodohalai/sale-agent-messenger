# Sales Agent - AI Tư vấn bán hàng Facebook Messenger

## Overview

AI Agent chatbot tư vấn bán hàng đa ngôn ngữ (Tiếng Việt/Tiếng Anh) tích hợp Facebook Messenger, Webchat widget, và Admin Panel. Deploy trên Cloudflare Workers và Cloudflare Pages.

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Facebook      │────▶│  Cloudflare     │◀────│   Frontend      │
│   Messenger     │     │  Workers        │     │   (Pages)      │
└─────────────────┘     │  (Python/API)   │     └─────────────────┘
                        │                 │
                        │  ┌───────────┐  │     ┌─────────────────┐
                        │  │ DeepSeek  │  │     │  Webchat        │
                        │  │ V4 API    │  │     │  Widget         │
                        │  └───────────┘  │     └─────────────────┘
                        │                 │
                        │  ┌───────────┐  │
                        │  │ Cloudflare│  │
                        │  │ D1 (SQLite)│ │
                        │  └───────────┘  │
                        └─────────────────┘
```

## Tech Stack

- **Backend**: Python, FastAPI, Cloudflare Workers
- **Frontend**: React 18, TypeScript, TailwindCSS, Vite
- **AI**: DeepSeek V4 API
- **Database**: Cloudflare D1 (SQLite)
- **Integrations**: Facebook Messenger Webhook

## Features

### Core Features
- [x] AI Chat với DeepSeek V4
- [x] Đa ngôn ngữ (Tiếng Việt/Tiếng Anh)
- [x] Tư vấn sản phẩm thông minh
- [x] Facebook Messenger Integration
- [x] Webchat Widget

### Admin Panel
- [x] Dashboard với statistics
- [x] Quản lý sản phẩm (CRUD)
- [x] Xem lịch sử cuộc trò chuyện
- [x] Gửi Broadcast messages
- [x] Cài đặt hệ thống

## Project Structure

```
/workspace
├── backend/                      # Cloudflare Workers
│   ├── src/
│   │   ├── main.py              # FastAPI app
│   │   ├── routes/              # API routes
│   │   │   ├── webhooks.py      # Facebook webhook
│   │   │   ├── chat.py          # Chat API
│   │   │   ├── admin.py         # Admin API
│   │   │   └── broadcast.py     # Broadcast API
│   │   ├── services/            # Business logic
│   │   │   ├── ai_service.py
│   │   │   ├── facebook_service.py
│   │   │   ├── product_service.py
│   │   │   ├── conversation_service.py
│   │   │   └── auth_service.py
│   │   └── models/
│   │       └── schemas.py       # Pydantic models
│   ├── wrangler.toml
│   ├── requirements.txt
│   └── schema.sql               # Database schema
│
├── frontend/                    # React App
│   ├── src/
│   │   ├── components/
│   │   │   ├── WebChat.tsx      # Chat widget
│   │   │   ├── ChatBubble.tsx
│   │   │   ├── ProductCard.tsx
│   │   │   └── Layout.tsx       # Admin layout
│   │   ├── pages/
│   │   │   ├── Home.tsx
│   │   │   └── Admin/
│   │   │       ├── Login.tsx
│   │   │       ├── Dashboard.tsx
│   │   │       ├── Products.tsx
│   │   │       ├── Conversations.tsx
│   │   │       ├── Broadcast.tsx
│   │   │       └── Settings.tsx
│   │   ├── hooks/
│   │   │   └── useChat.ts
│   │   └── services/
│   │       └── api.ts
│   └── ...
│
└── SPEC.md
```

## API Endpoints

### Public API
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Health check |
| GET | `/api/health` | API health |
| POST | `/api/chat` | Send chat message |
| GET | `/api/products` | List products |
| GET | `/api/products/{id}` | Get product |
| GET | `/api/products/search` | Search products |

### Admin API (requires auth)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/admin/login` | Admin login |
| GET | `/api/admin/stats` | Dashboard stats |
| GET | `/api/admin/products` | List products |
| POST | `/api/admin/products` | Create product |
| PUT | `/api/admin/products/{id}` | Update product |
| DELETE | `/api/admin/products/{id}` | Delete product |
| GET | `/api/admin/conversations` | List conversations |
| POST | `/api/admin/broadcast` | Create broadcast |
| POST | `/api/admin/broadcast/{id}/send` | Send broadcast |

### Webhooks
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/webhook` | Facebook webhook verification |
| POST | `/webhook` | Facebook messages webhook |

## Database Schema

### Tables
- `products` - Sản phẩm
- `conversations` - Cuộc trò chuyện
- `messages` - Tin nhắn
- `broadcasts` - Tin nhắn broadcast
- `admin_users` - Tài khoản admin

## Deployment

### Backend (Cloudflare Workers)
```bash
cd backend

# Create D1 database
wrangler d1 create sales-agent-db

# Update wrangler.toml with database_id

# Apply schema
wrangler d1 execute sales-agent-db --file=schema.sql

# Deploy
wrangler deploy
```

### Frontend (Cloudflare Pages)
```bash
cd frontend

# Install dependencies
npm install

# Build
npm run build

# Deploy
npx wrangler pages deploy dist
```

## Configuration

### Environment Variables (Backend)

| Variable | Description |
|----------|-------------|
| `DEEPSEEK_API_KEY` | DeepSeek API key |
| `FACEBOOK_APP_SECRET` | Facebook App Secret |
| `FACEBOOK_PAGE_ACCESS_TOKEN` | Facebook Page Access Token |

### Environment Variables (Frontend)

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Backend API URL |

## Default Credentials

- **Admin**: admin / admin123

## Facebook Setup

1. Create Facebook App (Business Messaging type)
2. Add Messenger product
3. Setup Webhook:
   - URL: `https://your-domain.workers.dev/webhook/facebook`
   - Verify token: Use your Page Access Token
4. Subscribe to messages event
5. Get Page Access Token

## License

MIT
