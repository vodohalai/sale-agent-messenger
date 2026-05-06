const API_BASE = import.meta.env.VITE_API_URL || '';

interface ChatResponse {
  response: string;
  conversation_id: string;
  products_shared?: any[];
}

function getUserId(): string {
  let userId = localStorage.getItem('webchat_user_id');
  if (!userId) {
    userId = 'web_' + Math.random().toString(36).substring(2);
    localStorage.setItem('webchat_user_id', userId);
  }
  return userId;
}

export const api = {
  chat: async (message: string, conversationId?: string): Promise<ChatResponse> => {
    const language = navigator.language.startsWith('en') ? 'en' : 'vi';
    
    const response = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        platform: 'webchat',
        platform_user_id: getUserId(),
        conversation_id: conversationId,
        language
      })
    });
    
    if (!response.ok) {
      throw new Error('Chat request failed');
    }
    
    return response.json();
  },
  
  getProducts: async () => {
    const response = await fetch(`${API_BASE}/api/products`);
    return response.json();
  }
};

export { getUserId };
