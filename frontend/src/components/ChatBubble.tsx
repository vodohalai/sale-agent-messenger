import { ProductCard } from './ProductCard';

interface ChatBubbleProps {
  message: {
    role: 'user' | 'assistant';
    content: string;
    products?: any[];
  };
}

export function ChatBubble({ message }: ChatBubbleProps) {
  const isUser = message.role === 'user';
  const language = navigator.language.startsWith('en') ? 'en' : 'vi';
  
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] px-4 py-3 rounded-2xl ${
          isUser 
            ? 'bg-primary-500 text-white rounded-br-md' 
            : 'bg-gray-100 text-gray-800 rounded-bl-md'
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{message.content}</p>
        {message.products && message.products.length > 0 && (
          <div className="mt-3 space-y-2">
            {message.products.map((product) => (
              <ProductCard key={product.id} product={product} language={language} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
