import { useEffect, useState } from 'react';
import { Bot, Key, Facebook, Bell, Shield, Plus, Trash2, Copy } from 'lucide-react';

export function Settings() {
  const [activeTab, setActiveTab] = useState('general');
  const [pages, setPages] = useState<{ page_id: string; page_name?: string; created_at: string; updated_at: string }[]>([]);
  const [pageId, setPageId] = useState('');
  const [pageName, setPageName] = useState('');
  const [pageToken, setPageToken] = useState('');
  const [loadingPages, setLoadingPages] = useState(false);
  const [savingPage, setSavingPage] = useState(false);
  const [error, setError] = useState('');
  
  const tabs = [
    { id: 'general', label: 'General', icon: Bot },
    { id: 'api', label: 'API Keys', icon: Key },
    { id: 'facebook', label: 'Facebook', icon: Facebook },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield }
  ];

  useEffect(() => {
    if (activeTab === 'facebook') {
      fetchPages();
    }
  }, [activeTab]);

  const fetchPages = async () => {
    setLoadingPages(true);
    setError('');
    try {
      const API_BASE = import.meta.env.VITE_API_URL || '';
      const token = localStorage.getItem('admin_token');
      const res = await fetch(`${API_BASE}/api/admin/facebook/pages`, {
        headers: {
          'Authorization': `Bearer ${token || ''}`
        }
      });
      if (!res.ok) {
        setError('Không thể tải danh sách fanpage');
        return;
      }
      const data = await res.json();
      setPages(data.pages || []);
    } catch (e) {
      setError('Không thể tải danh sách fanpage');
    } finally {
      setLoadingPages(false);
    }
  };

  const addOrUpdatePage = async () => {
    if (!pageId.trim() || !pageToken.trim()) {
      setError('Vui lòng nhập Page ID và Page Access Token');
      return;
    }
    setSavingPage(true);
    setError('');
    try {
      const API_BASE = import.meta.env.VITE_API_URL || '';
      const token = localStorage.getItem('admin_token');
      const res = await fetch(`${API_BASE}/api/admin/facebook/pages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token || ''}`
        },
        body: JSON.stringify({
          page_id: pageId.trim(),
          page_name: pageName.trim() || null,
          access_token: pageToken.trim()
        })
      });
      if (!res.ok) {
        setError('Lưu fanpage thất bại');
        return;
      }
      setPageId('');
      setPageName('');
      setPageToken('');
      await fetchPages();
    } catch (e) {
      setError('Lưu fanpage thất bại');
    } finally {
      setSavingPage(false);
    }
  };

  const deletePage = async (id: string) => {
    if (!confirm('Xóa fanpage này? Bot sẽ không còn trả lời trên page này.')) return;
    setError('');
    try {
      const API_BASE = import.meta.env.VITE_API_URL || '';
      const token = localStorage.getItem('admin_token');
      const res = await fetch(`${API_BASE}/api/admin/facebook/pages/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token || ''}`
        }
      });
      if (!res.ok) {
        setError('Xóa fanpage thất bại');
        return;
      }
      await fetchPages();
    } catch (e) {
      setError('Xóa fanpage thất bại');
    }
  };

  const webhookUrl = `${window.location.origin}/webhook/facebook`;

  const copyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
    } catch {
      return;
    }
  };
  
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Cài đặt</h1>
        <p className="text-gray-500 text-sm mt-1">Quản lý cấu hình hệ thống</p>
      </div>
      
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex">
          <div className="w-64 border-r border-gray-200 p-4">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeTab === tab.id 
                    ? 'bg-primary-50 text-primary-600' 
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <tab.icon size={18} />
                {tab.label}
              </button>
            ))}
          </div>
          
          <div className="flex-1 p-6">
            {activeTab === 'general' && (
              <div>
                <h2 className="text-lg font-semibold mb-4">General Settings</h2>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Shop Name
                    </label>
                    <input
                      type="text"
                      defaultValue="My Shop"
                      className="w-full px-4 py-2 border rounded-lg"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Default Language
                    </label>
                    <select className="w-full px-4 py-2 border rounded-lg">
                      <option value="vi">Tiếng Việt</option>
                      <option value="en">English</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Currency
                    </label>
                    <select className="w-full px-4 py-2 border rounded-lg">
                      <option value="VND">VND - Vietnamese Dong</option>
                      <option value="USD">USD - US Dollar</option>
                    </select>
                  </div>
                  
                  <button className="bg-primary-500 text-white px-6 py-2 rounded-lg hover:bg-primary-600">
                    Save Changes
                  </button>
                </div>
              </div>
            )}
            
            {activeTab === 'api' && (
              <div>
                <h2 className="text-lg font-semibold mb-4">API Keys</h2>
                
                <div className="space-y-4">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      DeepSeek API Key
                    </label>
                    <input
                      type="password"
                      placeholder="Enter your DeepSeek API key"
                      className="w-full px-4 py-2 border rounded-lg"
                    />
                    <p className="text-xs text-gray-500 mt-2">
                      Get your API key from deepseek.com
                    </p>
                  </div>
                  
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      API Endpoint
                    </label>
                    <input
                      type="text"
                      defaultValue="https://api.deepseek.com/v1/chat/completions"
                      className="w-full px-4 py-2 border rounded-lg"
                    />
                  </div>
                  
                  <button className="bg-primary-500 text-white px-6 py-2 rounded-lg hover:bg-primary-600">
                    Save API Key
                  </button>
                </div>
              </div>
            )}
            
            {activeTab === 'facebook' && (
              <div>
                <h2 className="text-lg font-semibold mb-4">Facebook Integration</h2>
                
                <div className="space-y-4">
                  {error && (
                    <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
                      {error}
                    </div>
                  )}

                  <div className="p-4 bg-blue-50 rounded-lg flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-medium text-blue-900 mb-2">Webhook URL</h3>
                      <code className="text-sm text-blue-700 bg-blue-100 px-2 py-1 rounded break-all">
                        {webhookUrl}
                      </code>
                      <p className="text-xs text-blue-600 mt-2">
                        Dán URL này vào Facebook App Webhook. Verify token bạn đã chọn khi cấu hình webhook.
                      </p>
                    </div>
                    <button
                      onClick={copyWebhook}
                      className="p-2 bg-blue-100 hover:bg-blue-200 rounded-lg text-blue-700"
                      title="Copy"
                    >
                      <Copy size={18} />
                    </button>
                  </div>

                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h3 className="font-medium text-gray-900 mb-4">Thêm / cập nhật fanpage</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Page ID *</label>
                        <input
                          type="text"
                          value={pageId}
                          onChange={(e) => setPageId(e.target.value)}
                          className="w-full px-4 py-2 border rounded-lg"
                          placeholder="1234567890"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Tên page (tuỳ chọn)</label>
                        <input
                          type="text"
                          value={pageName}
                          onChange={(e) => setPageName(e.target.value)}
                          className="w-full px-4 py-2 border rounded-lg"
                          placeholder="Page A"
                        />
                      </div>
                    </div>
                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Page Access Token *</label>
                      <input
                        type="password"
                        value={pageToken}
                        onChange={(e) => setPageToken(e.target.value)}
                        className="w-full px-4 py-2 border rounded-lg"
                        placeholder="EAAG..."
                      />
                      <p className="text-xs text-gray-500 mt-2">
                        Token được lưu để bot gửi tin nhắn trả lời cho đúng fanpage.
                      </p>
                    </div>
                    <button
                      onClick={addOrUpdatePage}
                      disabled={savingPage}
                      className="mt-4 flex items-center gap-2 bg-primary-500 text-white px-6 py-2 rounded-lg hover:bg-primary-600 disabled:bg-gray-300"
                    >
                      <Plus size={18} />
                      {savingPage ? 'Đang lưu...' : 'Lưu fanpage'}
                    </button>
                  </div>

                  <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                    <div className="p-4 border-b">
                      <h3 className="font-medium text-gray-900">Danh sách fanpage</h3>
                      <p className="text-xs text-gray-500 mt-1">Bot sẽ chỉ trả lời trên các page có trong danh sách này</p>
                    </div>
                    {loadingPages ? (
                      <div className="p-4 text-gray-500 text-sm">Đang tải...</div>
                    ) : pages.length === 0 ? (
                      <div className="p-4 text-gray-500 text-sm">Chưa có fanpage nào</div>
                    ) : (
                      <div className="divide-y">
                        {pages.map((p) => (
                          <div key={p.page_id} className="p-4 flex items-center justify-between gap-4">
                            <div className="min-w-0">
                              <p className="font-medium text-gray-900 truncate">
                                {p.page_name || 'Facebook Page'}
                              </p>
                              <p className="text-xs text-gray-500 break-all">{p.page_id}</p>
                            </div>
                            <button
                              onClick={() => deletePage(p.page_id)}
                              className="p-2 hover:bg-red-50 text-gray-500 hover:text-red-600 rounded-lg"
                              title="Delete"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
            
            {activeTab === 'notifications' && (
              <div>
                <h2 className="text-lg font-semibold mb-4">Notifications</h2>
                
                <div className="space-y-4">
                  <label className="flex items-center gap-3">
                    <input type="checkbox" defaultChecked className="w-5 h-5 text-primary-500" />
                    <span className="text-gray-700">Email notifications for new messages</span>
                  </label>
                  
                  <label className="flex items-center gap-3">
                    <input type="checkbox" defaultChecked className="w-5 h-5 text-primary-500" />
                    <span className="text-gray-700">Notify when AI cannot answer</span>
                  </label>
                  
                  <label className="flex items-center gap-3">
                    <input type="checkbox" className="w-5 h-5 text-primary-500" />
                    <span className="text-gray-700">Daily summary report</span>
                  </label>
                  
                  <button className="bg-primary-500 text-white px-6 py-2 rounded-lg hover:bg-primary-600">
                    Save Preferences
                  </button>
                </div>
              </div>
            )}
            
            {activeTab === 'security' && (
              <div>
                <h2 className="text-lg font-semibold mb-4">Security</h2>
                
                <div className="space-y-4">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Change Password
                    </label>
                    <input
                      type="password"
                      placeholder="Current password"
                      className="w-full px-4 py-2 border rounded-lg mb-2"
                    />
                    <input
                      type="password"
                      placeholder="New password"
                      className="w-full px-4 py-2 border rounded-lg mb-2"
                    />
                    <input
                      type="password"
                      placeholder="Confirm new password"
                      className="w-full px-4 py-2 border rounded-lg"
                    />
                  </div>
                  
                  <button className="bg-primary-500 text-white px-6 py-2 rounded-lg hover:bg-primary-600">
                    Update Password
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
