-- Products table
CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name_vi TEXT NOT NULL,
    name_en TEXT NOT NULL,
    description_vi TEXT,
    description_en TEXT,
    price REAL NOT NULL,
    currency TEXT DEFAULT 'VND',
    category TEXT,
    image_url TEXT,
    stock INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Conversations table
CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY,
    platform TEXT NOT NULL,
    page_id TEXT,
    platform_user_id TEXT NOT NULL,
    language TEXT DEFAULT 'vi',
    status TEXT DEFAULT 'active',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Messages table
CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    products_shared TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (conversation_id) REFERENCES conversations(id)
);

-- Broadcasts table
CREATE TABLE IF NOT EXISTS broadcasts (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    target_platform TEXT,
    sent_count INTEGER DEFAULT 0,
    status TEXT DEFAULT 'pending',
    scheduled_at TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Admin users table
CREATE TABLE IF NOT EXISTS admin_users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT DEFAULT 'admin',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Facebook pages table
CREATE TABLE IF NOT EXISTS fb_pages (
    page_id TEXT PRIMARY KEY,
    page_name TEXT,
    access_token TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Admin sessions table
CREATE TABLE IF NOT EXISTS admin_sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES admin_users(id)
);

-- Insert sample products
INSERT INTO products (id, name_vi, name_en, description_vi, description_en, price, category, image_url, stock) VALUES
('prod_001', 'iPhone 15 Pro Max', 'iPhone 15 Pro Max', 'Điện thoại flagship mới nhất của Apple với chip A17 Pro', 'Latest Apple flagship phone with A17 Pro chip', 34990000, 'Electronics', 'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-finish-select-202309-6-1inch_GEO_VN?wid=940&hei=1112&fmt=png-alpha', 50),
('prod_002', 'MacBook Pro M3', 'MacBook Pro M3', 'Laptop chuyên nghiệp với chip M3, pin 22 giờ', 'Professional laptop with M3 chip, 22-hour battery', 49990000, 'Electronics', 'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/mbp14-spacegray-select-202310?wid=940&hei=1112&fmt=png-alpha', 30),
('prod_003', 'Tai nghe AirPods Pro 2', 'AirPods Pro 2', 'Tai nghe không dây với chống ồn chủ động', 'Wireless earbuds with active noise cancellation', 6990000, 'Accessories', 'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/MQD83?wid=940&hei=1112&fmt=png-alpha', 100),
('prod_004', 'Apple Watch Series 9', 'Apple Watch Series 9', 'Đồng hồ thông minh với tính năng theo dõi sức khỏe', 'Smartwatch with health monitoring features', 11990000, 'Wearables', 'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/FGW33?wid=940&hei=1112&fmt=png-alpha', 75),
('prod_005', 'iPad Pro 12.9 inch', 'iPad Pro 12.9 inch', 'Tablet cao cấp với màn hình Liquid Retina XDR', 'Premium tablet with Liquid Retina XDR display', 28990000, 'Electronics', 'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/ipad-pro-13-select-cell-spacegray-202210?wid=940&hei=1112&fmt=png-alpha', 40);

-- Insert admin user (password: admin123)
INSERT INTO admin_users (id, username, password_hash, role) VALUES
('admin_001', 'admin', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'admin');
