-- ===================================================
-- POS System Database Schema for Supabase (PostgreSQL)
-- Application: Modern Grocery POS (Arabic RTL)
-- Currency: Algerian Dinar (د.ج)
-- ===================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ---------------------------------------------------
-- 1. CATEGORIES TABLE (التصنيفات)
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(255) UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------
-- 2. PRODUCTS TABLE (المنتجات)
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    barcode VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    category_id BIGINT REFERENCES public.categories(id) ON DELETE SET NULL,
    stock INT DEFAULT 0 CHECK (stock >= 0),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for high-speed barcode scanning & category lookups
CREATE INDEX IF NOT EXISTS idx_products_barcode ON public.products(barcode);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);

-- ---------------------------------------------------
-- 3. ORDERS TABLE (الفواتير / المعاملات)
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number VARCHAR(50) UNIQUE NOT NULL,
    total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
    item_count INT NOT NULL DEFAULT 0 CHECK (item_count >= 0),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------
-- 4. ORDER ITEMS TABLE (عناصر الفاتورة)
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    product_id BIGINT REFERENCES public.products(id) ON DELETE SET NULL,
    product_name VARCHAR(255) NOT NULL,
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
    quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);

-- ---------------------------------------------------
-- 5. DEFAULT SEED DATA (إدراج التصنيفات الافتراضية)
-- ---------------------------------------------------
INSERT INTO public.categories (name) VALUES
    ('مواد غذائية'),
    ('مشروبات'),
    ('مواد تنظيف'),
    ('ألبان و أجبان'),
    ('معلبات'),
    ('حلويات و سكاكر')
ON CONFLICT (name) DO NOTHING;

-- ---------------------------------------------------
-- 6. SAMPLE PRODUCTS SEED DATA (إدراج منتجات أولية)
-- ---------------------------------------------------
INSERT INTO public.products (barcode, name, price, category_id, stock) VALUES
    ('628100100101', 'حليب صومام 1 لتر', 180.00, (SELECT id FROM public.categories WHERE name = 'ألبان و أجبان' LIMIT 1), 45),
    ('628100200202', 'زيت زيتون الباشا 500 مل', 750.00, (SELECT id FROM public.categories WHERE name = 'مواد غذائية' LIMIT 1), 18),
    ('628100300303', 'أرز شعلان بنجابي 5 كجم', 1250.00, (SELECT id FROM public.categories WHERE name = 'مواد غذائية' LIMIT 1), 12),
    ('628100400404', 'شاي الكبوس 100 كيس', 240.00, (SELECT id FROM public.categories WHERE name = 'مشروبات' LIMIT 1), 30),
    ('628100500505', 'معجون طماطم صومام 400غ', 140.00, (SELECT id FROM public.categories WHERE name = 'معلبات' LIMIT 1), 60),
    ('628100600606', 'مياه حمود بوعلام 1.5 لتر', 65.00, (SELECT id FROM public.categories WHERE name = 'مشروبات' LIMIT 1), 50),
    ('628100700707', 'مسحوق غسيل إيزيس 3 كجم', 520.00, (SELECT id FROM public.categories WHERE name = 'مواد تنظيف' LIMIT 1), 25)
ON CONFLICT (barcode) DO NOTHING;

-- ---------------------------------------------------
-- 7. SUPABASE ROW LEVEL SECURITY (RLS) POLICIES
-- ---------------------------------------------------
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- Allow anonymous & authenticated users to SELECT/INSERT/UPDATE for POS app
CREATE POLICY "Allow public read categories" ON public.categories FOR SELECT USING (true);
CREATE POLICY "Allow public insert categories" ON public.categories FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read products" ON public.products FOR SELECT USING (true);
CREATE POLICY "Allow public insert products" ON public.products FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update products" ON public.products FOR UPDATE USING (true);
CREATE POLICY "Allow public delete products" ON public.products FOR DELETE USING (true);

CREATE POLICY "Allow public read orders" ON public.orders FOR SELECT USING (true);
CREATE POLICY "Allow public insert orders" ON public.orders FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read order_items" ON public.order_items FOR SELECT USING (true);
CREATE POLICY "Allow public insert order_items" ON public.order_items FOR INSERT WITH CHECK (true);
