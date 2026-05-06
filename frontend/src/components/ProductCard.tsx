interface ProductCardProps {
  product: {
    id: string;
    name_vi?: string;
    name_en?: string;
    name?: string;
    price: number;
    currency?: string;
    image_url?: string;
  };
  language?: string;
}

export function ProductCard({ product, language = 'vi' }: ProductCardProps) {
  const nameField = language === 'en' ? 'name_en' : 'name_vi';
  const displayName = product[nameField] || product.name || 'Product';
  const displayPrice = new Intl.NumberFormat('vi-VN').format(product.price);
  const currency = product.currency || 'VND';
  
  return (
    <div className="bg-white rounded-lg shadow p-2 flex gap-2 border border-gray-200 hover:border-primary-300 transition-colors">
      {product.image_url && (
        <img 
          src={product.image_url} 
          alt={displayName}
          className="w-16 h-16 object-cover rounded"
          loading="lazy"
        />
      )}
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm text-gray-900 truncate">{displayName}</p>
        <p className="text-primary-600 font-semibold text-sm">
          {displayPrice} {currency}
        </p>
        <button className="text-xs bg-primary-500 hover:bg-primary-600 text-white px-3 py-1 rounded mt-1 transition-colors">
          Mua ngay
        </button>
      </div>
    </div>
  );
}
