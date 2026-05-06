import { useState, useEffect } from 'react';
import { Send, Trash2, Facebook, Globe, CheckCircle } from 'lucide-react';

interface Broadcast {
  id: string;
  title: string;
  message: string;
  target_platform: string;
  sent_count: number;
  status: string;
  scheduled_at?: string;
  created_at: string;
}

export function Broadcast() {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [platform, setPlatform] = useState('all');
  const [schedule, setSchedule] = useState('');
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    fetchBroadcasts();
  }, []);
  
  const fetchBroadcasts = async () => {
    try {
      const API_BASE = import.meta.env.VITE_API_URL || '';
      const token = localStorage.getItem('admin_token');
      
      const response = await fetch(`${API_BASE}/api/admin/broadcasts`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setBroadcasts(data.broadcasts || []);
      }
    } catch (err) {
      console.error('Failed to fetch broadcasts:', err);
    } finally {
      setLoading(false);
    }
  };
  
  const handleSendNow = async () => {
    if (!title.trim() || !message.trim()) {
      alert('Vui lòng nhập tiêu đề và nội dung');
      return;
    }
    
    setSending(true);
    
    try {
      const API_BASE = import.meta.env.VITE_API_URL || '';
      const token = localStorage.getItem('admin_token');
      
      const createResponse = await fetch(`${API_BASE}/api/admin/broadcast`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title,
          message,
          target_platform: platform,
          scheduled_at: schedule || null
        })
      });
      
      if (createResponse.ok) {
        const data = await createResponse.json();
        const broadcastId = data.broadcast?.id;
        
        if (broadcastId && !schedule) {
          await fetch(`${API_BASE}/api/admin/broadcast/${broadcastId}/send`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
        }
        
        fetchBroadcasts();
        resetForm();
        alert('Gửi broadcast thành công!');
      }
    } catch (err) {
      console.error('Failed to send broadcast:', err);
      alert('Gửi thất bại. Vui lòng thử lại.');
    } finally {
      setSending(false);
    }
  };
  
  const handleDelete = async (broadcastId: string) => {
    if (!confirm('Bạn có chắc muốn xóa broadcast này?')) return;
    
    try {
      const API_BASE = import.meta.env.VITE_API_URL || '';
      const token = localStorage.getItem('admin_token');
      
      await fetch(`${API_BASE}/api/admin/broadcast/${broadcastId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      fetchBroadcasts();
    } catch (err) {
      console.error('Failed to delete broadcast:', err);
    }
  };
  
  const resetForm = () => {
    setTitle('');
    setMessage('');
    setPlatform('all');
    setSchedule('');
  };
  
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('vi-VN');
  };
  
  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'facebook':
        return <Facebook size={14} className="text-blue-600" />;
      case 'webchat':
        return <Globe size={14} className="text-green-600" />;
      default:
        return null;
    }
  };
  
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Gửi Broadcast</h1>
        <p className="text-gray-500 text-sm mt-1">Gửi tin nhắn đến nhiều khách hàng cùng lúc</p>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Tạo tin nhắn mới</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Tiêu đề</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nhập tiêu đề tin nhắn..."
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Nội dung tin nhắn</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Nhập nội dung tin nhắn..."
                rows={5}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none resize-none"
              />
              <p className="text-xs text-gray-400 mt-1">{message.length} ký tự</p>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Nền tảng</label>
              <div className="flex gap-2">
                {[
                  { value: 'all', label: 'Tất cả', color: 'bg-gray-500' },
                  { value: 'facebook', label: 'Facebook', color: 'bg-blue-500' },
                  { value: 'webchat', label: 'Webchat', color: 'bg-green-500' }
                ].map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setPlatform(opt.value)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      platform === opt.value 
                        ? `${opt.color} text-white` 
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Hẹn giờ (tùy chọn)</label>
              <input
                type="datetime-local"
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
            
            <div className="flex gap-3 pt-4">
              <button
                onClick={handleSendNow}
                disabled={sending}
                className="flex-1 flex items-center justify-center gap-2 bg-primary-500 hover:bg-primary-600 disabled:bg-gray-300 text-white py-2 rounded-lg font-medium transition-colors"
              >
                <Send size={18} />
                {sending ? 'Đang gửi...' : schedule ? 'Hẹn giờ' : 'Gửi ngay'}
              </button>
              <button
                onClick={resetForm}
                className="px-6 py-2 border rounded-lg hover:bg-gray-50"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b">
            <h2 className="font-semibold text-gray-900">Lịch sử gửi</h2>
          </div>
          
          <div className="divide-y max-h-[500px] overflow-y-auto">
            {loading ? (
              <div className="p-4 text-center text-gray-500">Đang tải...</div>
            ) : broadcasts.length === 0 ? (
              <div className="p-8 text-center text-gray-400">
                Chưa có tin nhắn nào được gửi
              </div>
            ) : (
              broadcasts.map((bc) => (
                <div key={bc.id} className="p-4 hover:bg-gray-50">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium text-gray-900">{bc.title}</h3>
                        {bc.status === 'sent' && (
                          <CheckCircle size={14} className="text-green-500" />
                        )}
                      </div>
                      <p className="text-sm text-gray-500 mt-1 line-clamp-2">{bc.message}</p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                        <span className="flex items-center gap-1">
                          {getPlatformIcon(bc.target_platform)}
                          {bc.target_platform}
                        </span>
                        <span>•</span>
                        <span>{bc.sent_count} người nhận</span>
                        <span>•</span>
                        <span>{formatDate(bc.created_at)}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDelete(bc.id)}
                      className="p-2 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
