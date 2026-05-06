import { useEffect, useState } from 'react';
import { MessageSquare, Users, ShoppingCart, TrendingUp, Activity } from 'lucide-react';

interface Stats {
  total_conversations: number;
  total_messages: number;
  products_shared: number;
  active_users: number;
  total_products: number;
}

export function Dashboard() {
  const [stats, setStats] = useState<Stats>({
    total_conversations: 0,
    total_messages: 0,
    products_shared: 0,
    active_users: 0,
    total_products: 0
  });
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    fetchStats();
  }, []);
  
  const fetchStats = async () => {
    try {
      const API_BASE = import.meta.env.VITE_API_URL || '';
      const token = localStorage.getItem('admin_token');
      
      const response = await fetch(`${API_BASE}/api/admin/stats`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    } finally {
      setLoading(false);
    }
  };
  
  const cards = [
    { 
      title: 'Cuộc trò chuyện', 
      value: stats.total_conversations, 
      icon: MessageSquare, 
      color: 'bg-blue-500',
      change: '+12%'
    },
    { 
      title: 'Tin nhắn', 
      value: stats.total_messages, 
      icon: Users, 
      color: 'bg-green-500',
      change: '+8%'
    },
    { 
      title: 'Sản phẩm giới thiệu', 
      value: stats.products_shared, 
      icon: ShoppingCart, 
      color: 'bg-orange-500',
      change: '+15%'
    },
    { 
      title: 'Người dùng active', 
      value: stats.active_users, 
      icon: TrendingUp, 
      color: 'bg-purple-500',
      change: '+5%'
    },
  ];
  
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Tổng quan hoạt động của hệ thống</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Activity size={16} className="text-green-500" />
          Cập nhật realtime
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, i) => (
          <div key={i} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">{card.title}</p>
                <p className="text-3xl font-bold mt-1 text-gray-900">
                  {loading ? '...' : card.value.toLocaleString()}
                </p>
                <p className="text-xs text-green-500 mt-1">{card.change} so với tuần trước</p>
              </div>
              <div className={`${card.color} p-3 rounded-lg text-white`}>
                <card.icon size={24} />
              </div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="font-semibold text-gray-900 mb-4">Hoạt động gần đây</h2>
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-gray-600">Cuộc trò chuyện mới từ Facebook</span>
              <span className="text-gray-400 ml-auto">5 phút trước</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span className="text-gray-600">Sản phẩm được giới thiệu: iPhone 15</span>
              <span className="text-gray-400 ml-auto">12 phút trước</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
              <span className="text-gray-600">Người dùng mới từ Webchat</span>
              <span className="text-gray-400 ml-auto">1 giờ trước</span>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="font-semibold text-gray-900 mb-4">Sản phẩm phổ biến</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-gray-700">iPhone 15 Pro Max</span>
              <span className="text-primary-600 font-medium">24 lượt</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-700">MacBook Pro M3</span>
              <span className="text-primary-600 font-medium">18 lượt</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-700">AirPods Pro 2</span>
              <span className="text-primary-600 font-medium">15 lượt</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
