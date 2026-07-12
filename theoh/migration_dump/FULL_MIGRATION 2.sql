-- THE OH ! full schema for new Supabase project
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  category_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  calories INTEGER NOT NULL,
  rating DECIMAL(3, 2) DEFAULT 4.8,
  description TEXT,
  image TEXT,
  in_stock BOOLEAN DEFAULT TRUE,
  quantity INTEGER NOT NULL DEFAULT 100,
  protein DECIMAL(10, 2),
  carbohydrates DECIMAL(10, 2),
  fats DECIMAL(10, 2),
  ingredients TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_addons (
  id SERIAL PRIMARY KEY,
  category_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  calories DECIMAL(10, 2),
  grams INTEGER NOT NULL DEFAULT 30,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(100) PRIMARY KEY,
  razorpay_order_id VARCHAR(100) UNIQUE NOT NULL,
  razorpay_payment_id VARCHAR(100) UNIQUE,
  razorpay_signature TEXT,
  customer_name VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(50) NOT NULL,
  receiver_name VARCHAR(255) NOT NULL,
  receiver_phone VARCHAR(50) NOT NULL,
  delivery_address TEXT NOT NULL,
  landmark VARCHAR(255),
  pincode VARCHAR(20) NOT NULL,
  delivery_date_time VARCHAR(100),
  special_instructions TEXT,
  subtotal DECIMAL(10, 2) NOT NULL,
  coin_discount DECIMAL(10, 2) DEFAULT 0.00,
  promo_discount DECIMAL(10, 2) DEFAULT 0.00,
  tax DECIMAL(10, 2) NOT NULL,
  grand_total DECIMAL(10, 2) NOT NULL,
  coins_earned INTEGER DEFAULT 0,
  status VARCHAR(50) DEFAULT 'Culinary Preparation',
  status_class VARCHAR(50) DEFAULT 'preparing',
  order_number INTEGER UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id VARCHAR(100) REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  name VARCHAR(255) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  quantity INTEGER NOT NULL,
  selected_addons JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS coin_wallet (
  phone VARCHAR(50) PRIMARY KEY,
  balance INTEGER DEFAULT 0,
  order_count INTEGER DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS coupons (
  code VARCHAR(100) PRIMARY KEY,
  discount_percent DECIMAL(5, 2) NOT NULL,
  min_order_amount DECIMAL(10, 2) DEFAULT 0.00,
  is_active BOOLEAN DEFAULT TRUE,
  phone_restriction VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS coupon_redemptions (
  id SERIAL PRIMARY KEY,
  customer_phone VARCHAR(50) NOT NULL,
  coupon_code VARCHAR(100) NOT NULL,
  order_id VARCHAR(100),
  redeemed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_order_logs (
  id SERIAL PRIMARY KEY,
  order_id VARCHAR(100) REFERENCES orders(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS settings (
  key VARCHAR(100) PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_details (
  phone VARCHAR(50) PRIMARY KEY,
  customer_name VARCHAR(255) DEFAULT 'User',
  delivery_address TEXT DEFAULT 'Sutton Place Hotel, Suite 1402',
  favorites JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  user_id UUID,
  email TEXT UNIQUE,
  full_name VARCHAR(255),
  auth_provider VARCHAR(50) DEFAULT 'email'
);

CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  location VARCHAR(255) NOT NULL,
  event_date TIMESTAMPTZ NOT NULL,
  description TEXT NOT NULL,
  requires_registration BOOLEAN DEFAULT FALSE,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS event_registrations (
  id SERIAL PRIMARY KEY,
  event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
  user_name VARCHAR(255) NOT NULL,
  user_phone VARCHAR(50) NOT NULL,
  user_email VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS business_updates (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  subtitle VARCHAR(255),
  content TEXT NOT NULL,
  tag VARCHAR(50) DEFAULT 'New Store',
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS upcoming_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  image TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contact_submissions (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(50),
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS (service role bypasses; matches old project posture)
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE coin_wallet ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_order_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE upcoming_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_submissions ENABLE ROW LEVEL SECURITY;

-- Public read policies for menu surfaces
DO $$ BEGIN
  CREATE POLICY "Public read categories" ON categories FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Public read products" ON products FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Public read product_addons" ON product_addons FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Public read settings" ON settings FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Public read upcoming_items" ON upcoming_items FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Public read business_updates" ON business_updates FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Public read events" ON events FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


INSERT INTO categories (id, name, created_at) VALUES
  (28, 'Oats', '2026-06-27T13:03:46.965614+00:00'),
  (29, 'Breads', '2026-06-27T13:03:46.965614+00:00'),
  (32, 'Cookies', '2026-06-29T05:37:44.758215+00:00'),
  (33, 'Ingredients ', '2026-06-29T06:35:51.286666+00:00'),
  (34, 'Bread & Butter', '2026-07-10T11:24:02.756905+00:00'),
  (36, 'Fruits', '2026-07-10T16:13:31.877222+00:00'),
  (37, 'Nuts', '2026-07-10T16:13:31.877222+00:00'),
  (38, 'Seeds', '2026-07-10T16:13:31.877222+00:00')
ON CONFLICT DO NOTHING;

INSERT INTO products (id, category_id, name, price, calories, rating, description, image, in_stock, created_at, protein, carbohydrates, fats, ingredients, quantity) VALUES
  (180, 28, 'All Mix Oats (nuts & fruits)', 299, 480, 4.8, 'Premium oats packed with a healthy mix of dry nuts and delicious fresh seasonal fruits. || size_prices:299,349,399 || size_grams:120,180,210', 'https://xyooeardwkcheydfxwcr.supabase.co/storage/v1/object/public/product-images/products/7c7c265e-4796-41c1-82ba-a96a63fff5a5.jpg', TRUE, '2026-06-27T13:03:47.101471+00:00', 16, 58, 18, 'Rolled oats, Seasonal fresh fruits, Almonds, Walnuts, Cashews, Chia seeds, Almond milk', 100),
  (181, 28, 'Fruit Oats', 299, 380, 4.7, 'Soaked oats topped with fresh apples, bananas, grapes, and berries. || size_prices:299,349,399 || size_grams:120,180,210', '/fruit_oats.png', TRUE, '2026-06-27T13:03:47.101471+00:00', 10, 58, 8, 'Rolled oats, Apple, Banana, Grapes, Mixed berries, Almond milk', 100),
  (182, 28, 'High Protein Oats Chocolate', 249, 420, 4.9, 'Chocolate infused rolled oats boosted with premium whey protein, dark chocolate chips, and banana. || size_prices:249,299,349 || size_grams:120,180,210', '/chocolate_oats.png', TRUE, '2026-06-27T13:03:47.101471+00:00', 28, 48, 12, 'Rolled oats, Whey protein, Dark chocolate chips, Banana, Almond milk, Cocoa', 100),
  (185, 34, 'Brown Bread', 79, 150, 4.6, 'Freshly baked artisanal brown bread loaf, sliced, with butter and banana. || size_prices:79 || size_grams:200', 'https://xyooeardwkcheydfxwcr.supabase.co/storage/v1/object/public/product-images/products/9b5be636-a9e2-4f90-8d3a-a1ef1e83ba46.webp', TRUE, '2026-06-27T13:03:47.101471+00:00', 120, 176, 64, 'Whole wheat flour, Rolled oats, Yeast, Olive oil, Sea salt', 100),
  (186, 34, 'Multi Grain Bread', 89, 180, 4.7, 'Artisan bread packed with wholesome seeds, oats, and grains, with butter and banana. || size_prices:89 || size_grams:200', '/multi_grain_bread.png', TRUE, '2026-06-27T13:03:47.101471+00:00', 150, 220, 80, 'Whole grains, Rolled oats, Seeds mix, Yeast, Olive oil', 100),
  (187, 34, 'Protein Bread', 99, 160, 4.6, 'Artisan baked 100% whole wheat sliced bread loaf, with butter and banana. || size_prices:99 || size_grams:200', '/whole_wheat_bread.png', TRUE, '2026-06-27T13:03:47.101471+00:00', 3, 20, 22, 'Whole wheat flour, Yeast, Olive oil, Sea salt', 100),
  (192, 32, 'Classic Chocolate Chip Cookie', 90, 250, 4.8, 'Freshly baked artisan cookie loaded with premium dark and milk chocolate chips. || size_grams:200', '/chocolate_chip_cookie.png', TRUE, '2026-06-29T05:37:45.025604+00:00', 135, 198, 72, 'Rolled oats, Whole wheat flour, Dark chocolate chips, Butter, Brown sugar, Vanilla', 100),
  (193, 32, 'Cherry oats meal', 80, 220, 4.8, 'Chewy organic rolled oats cookie with raisins and a hint of sweet cinnamon. || size_prices:80 || size_grams:200', '/oatmeal_raisin_cookie.png', TRUE, '2026-06-29T05:37:45.307321+00:00', 120, 176, 64, 'Rolled oats, Raisins, Whole wheat flour, Cinnamon, Butter, Brown sugar', 100),
  (202, 28, 'Dry Fruit Oats', 299, 450, 4.8, 'Hearty oats loaded with premium dry fruits for lasting energy. || size_prices:299,349,399 || size_grams:120,180,210', 'https://xyooeardwkcheydfxwcr.supabase.co/storage/v1/object/public/product-images/products/89a4e982-6931-405a-8379-7a343a23205d.webp', TRUE, '2026-07-09T19:02:14.73401+00:00', 12, 62, 16, 'Rolled oats, Almonds, Cashews, Raisins, Dates, Figs, Almond milk', 100),
  (203, 28, 'The Oats', 199, 320, 4.7, 'Classic creamy rolled oats — simple, wholesome, and filling. || size_prices:199,229,249 || size_grams:120,180,210', 'https://xyooeardwkcheydfxwcr.supabase.co/storage/v1/object/public/product-images/products/4a3adb10-9ea4-4dd1-81c2-5352811a7f4f.jpg', TRUE, '2026-07-10T08:59:01.932621+00:00', 11, 52, 6, 'Premium rolled oats, Water or almond milk, Pinch of salt', 100),
  (205, 28, 'THE MO (Mango Oats)', 349, 380, 4.8, 'Creamy mango oats with ripe Alphonso-style mango and a hint of cardamom. || sub_category:oats signature || size_prices:349,399,449 || size_grams:120,180,210', 'https://xyooeardwkcheydfxwcr.supabase.co/storage/v1/object/public/product-images/products/89a7767e-ffda-4ccd-b754-dcc9191b807e.jpg', TRUE, '2026-07-10T08:59:01.932621+00:00', 13, 58, 8, 'Rolled oats, Fresh mango, Almond milk, Chia seeds, Cardamom, Honey', 100),
  (206, 28, 'THE DO (Dollar Oats)', 349, 420, 4.8, 'Rich dollar oats with dates, nuts, and a caramel-like sweetness. || sub_category:oats signature || size_prices:349,399,449 || size_grams:120,180,210', 'https://xyooeardwkcheydfxwcr.supabase.co/storage/v1/object/public/product-images/products/c661a575-627e-45e3-b721-0d0beab81c5c.jpeg', TRUE, '2026-07-10T08:59:01.932621+00:00', 14, 60, 12, 'Rolled oats, Dates, Almonds, Cashews, Almond milk, Cinnamon, Honey', 100),
  (207, 28, 'THE AO (Apricot Oats)', 399, 430, 4.9, 'Fragrant apricot oats with soft apricots and toasted almonds. || sub_category:oats signature || size_prices:399,449,499 || size_grams:120,180,210', 'https://xyooeardwkcheydfxwcr.supabase.co/storage/v1/object/public/product-images/products/07c89c3f-a151-42a7-962b-2b99c21f76bd.jpg', TRUE, '2026-07-10T08:59:01.932621+00:00', 14, 62, 11, 'Rolled oats, Dried apricots, Fresh apricot, Flaked almonds, Almond milk, Honey', 100),
  (208, 28, 'THE OH ! $', 199, 450, 4.95, 'All mixed rolled oats + muesli + chocolate oats + nuts + seeds + banana topping. || sub_category:oats signature || size_prices:199,249,299 || size_grams:120,180,210', 'https://xyooeardwkcheydfxwcr.supabase.co/storage/v1/object/public/product-images/products/841716bb-729b-4344-a196-35f7e8c8673b.jpg', TRUE, '2026-07-10T09:07:30.972028+00:00', 16, 62, 14, 'Rolled oats, Muesli, Chocolate oats, Mixed nuts, Seeds, Banana', 100)
ON CONFLICT DO NOTHING;

INSERT INTO product_addons (id, category_id, name, price, created_at, calories, grams) VALUES
  (119, 36, 'Apple', 29, '2026-06-27T13:03:47.267663+00:00', 52, 30),
  (120, 36, 'Banana', 19, '2026-06-27T13:03:47.267663+00:00', 89, 30),
  (121, 36, 'Blueberry', 59, '2026-06-27T13:03:47.267663+00:00', 57, 30),
  (122, 36, 'Dragon Fruit', 49, '2026-06-27T13:03:47.267663+00:00', 60, 30),
  (123, 36, 'Grapes', 19, '2026-06-27T13:03:47.267663+00:00', 69, 30),
  (124, 36, 'Mango', 39, '2026-06-27T13:03:47.267663+00:00', 60, 30),
  (125, 36, 'Muskmelon', 39, '2026-06-27T13:03:47.267663+00:00', 34, 30),
  (126, 36, 'Mulberries', 49, '2026-06-27T13:03:47.267663+00:00', 43, 30),
  (127, 36, 'Pomegranate', 39, '2026-06-27T13:03:47.267663+00:00', 83, 30),
  (128, 36, 'Raspberries', 49, '2026-06-27T13:03:47.267663+00:00', 52, 30),
  (129, 36, 'Strawberry', 39, '2026-06-27T13:03:47.267663+00:00', 32, 30),
  (131, 37, 'Almonds', 39, '2026-06-27T13:03:47.267663+00:00', 579, 30),
  (132, 37, 'Black Raisins', 19, '2026-06-27T13:03:47.267663+00:00', 299, 30),
  (133, 37, 'Cashews', 29, '2026-06-27T13:03:47.267663+00:00', 553, 30),
  (134, 37, 'Cranberries', 29, '2026-06-27T13:03:47.267663+00:00', 325, 30),
  (135, 37, 'Dates', 19, '2026-06-27T13:03:47.267663+00:00', 142, 30),
  (136, 37, 'Green Raisins', 19, '2026-06-27T13:03:47.267663+00:00', 299, 30),
  (137, 37, 'Hazel Nuts', 49, '2026-06-27T13:03:47.267663+00:00', 628, 30),
  (138, 37, 'Peanuts', 19, '2026-06-27T13:03:47.267663+00:00', 567, 30),
  (139, 37, 'Walnuts', 49, '2026-06-27T13:03:47.267663+00:00', 654, 30),
  (140, 38, 'Chia Seeds', 19, '2026-06-27T13:03:47.267663+00:00', 486, 30),
  (141, 38, 'Pumpkin Seeds', 19, '2026-06-27T13:03:47.267663+00:00', 559, 30),
  (142, 38, 'Sunflower Seeds', 19, '2026-06-27T13:03:47.267663+00:00', 584, 30),
  (143, 38, 'Watermelon Seeds', 19, '2026-06-27T13:03:47.267663+00:00', 557, 30),
  (144, 29, 'Almond Butter (Creamy/Crunchy)', 60, '2026-06-27T13:03:47.267663+00:00', 614, 30),
  (145, 29, 'Dark Chocolate Peanut Butter', 50, '2026-06-27T13:03:47.267663+00:00', 583, 30),
  (146, 29, 'Peanut Butter', 40, '2026-06-27T13:03:47.267663+00:00', 639, 30)
ON CONFLICT DO NOTHING;

INSERT INTO settings (key, value) VALUES
  ('delivery_base_fee', '89'),
  ('delivery_extra_km_price', '19'),
  ('open_time', '06:00'),
  ('coins_redemption_enabled', 'true'),
  ('gst_percent', '5'),
  ('restaurant_map_embed', 'https://www.google.com/maps/embed?pb=!1m17!1m12!1m3!1d3619.155609450031!2d78.37295999999999!3d17.385372999999998!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m2!1m1!2zMTfCsDIzJzA3LjMiTiA3OMKwMjInMjIuNyJF!5e1!3m2!1sen!2sin!4v1782893765574!5m2!1sen!2sin'),
  ('delivery_time_slots', '[{"label":"6:00 AM - 7:00 AM","startHour":6,"enabled":true},{"label":"7:00 AM - 8:00 AM","startHour":7,"enabled":true},{"label":"8:00 AM - 9:00 AM","startHour":8,"enabled":true},{"label":"9:00 AM - 10:00 AM","startHour":9,"enabled":true},{"label":"10:00 AM - 11:00 AM","startHour":10,"enabled":true},{"label":"11:00 AM - 12:00 PM","startHour":11,"enabled":true},{"label":"12:00 PM - 1:00 PM","startHour":12,"enabled":true},{"label":"1:00 PM - 2:00 PM","startHour":13,"enabled":true},{"label":"2:00 PM - 3:00 PM","startHour":14,"enabled":true},{"label":"3:00 PM - 4:00 PM","startHour":15,"enabled":true},{"label":"4:00 PM - 5:00 PM","startHour":16,"enabled":true},{"label":"5:00 PM - 6:00 PM","startHour":17,"enabled":true},{"label":"6:00 PM - 7:00 PM","startHour":18,"enabled":true},{"label":"7:00 PM - 8:00 PM","startHour":19,"enabled":true},{"label":"8:00 PM - 9:00 PM","startHour":20,"enabled":true},{"label":"9:00 PM - 10:00 PM","startHour":21,"enabled":true}]'),
  ('restaurant_phone', '+91 8247036103'),
  ('hero_audio_url', 'https://cdn.pixabay.com/audio/2022/05/27/audio_1808fbf07a.mp3'),
  ('coins_min_order_amount', '1000'),
  ('restaurant_map_link', 'https://maps.app.goo.gl/iYGBPfd8wGH1RgMf7'),
  ('restaurant_address', 'Hyderabad, Telangana, India'),
  ('restaurant_email', 'theoh2026hyd@gmail.com'),
  ('restaurant_name', 'THE OH ! (oats habit)'),
  ('hero_video_url', 'https://res.cloudinary.com/dcttatiuj/video/upload/v1783494867/Video_Project_7_nwnjee.mp4'),
  ('close_time', '22:00'),
  ('delivery_base_km', '3'),
  ('packing_charge', '19'),
  ('coins_earned_ratio', '1.0'),
  ('order_reward_count_trigger', '6'),
  ('minimum_order', '0'),
  ('reward_coupon_discount', '15.00'),
  ('next_order_number', '25'),
  ('delivery_charge', '00.00')
ON CONFLICT DO NOTHING;

INSERT INTO coupons (code, discount_percent, is_active, phone_restriction, created_at, min_order_amount) VALUES
  ('RESERVE10', 10, TRUE, NULL, '2026-06-27T16:52:26.906694+00:00', 1500),
  ('WELCOME10', 10, TRUE, NULL, '2026-07-01T11:47:38.845035+00:00', 1000)
ON CONFLICT DO NOTHING;

INSERT INTO coin_wallet (phone, balance, order_count, updated_at) VALUES
  ('9876543210', 10, 0, '2026-07-10T06:17:56.607097+00:00'),
  ('6305003695', 10, 0, '2026-07-10T06:51:20.763245+00:00'),
  ('8247036103', 10, 0, '2026-07-10T08:02:36.643545+00:00'),
  ('9704368032', 10, 0, '2026-07-10T12:21:51.963645+00:00')
ON CONFLICT DO NOTHING;

INSERT INTO orders (id, razorpay_order_id, razorpay_payment_id, razorpay_signature, customer_name, customer_phone, receiver_name, receiver_phone, delivery_address, landmark, pincode, special_instructions, subtotal, coin_discount, promo_discount, tax, grand_total, coins_earned, status, status_class, created_at, delivery_date_time, order_number) VALUES
  ('PROFILE-7075226822', 'PROFILE-7075226822', NULL, NULL, 'ugadi harsha vardhan', '7075226822', 'ugadi harsha vardhan', '7075226822', 'Khajaguda, Hyderabad, Serilingampalle mandal, Ranga Reddy, Telangana, 500032, India || Map: https://www.google.com/maps/search/?api=1&query=17.41888544908054,78.34957342933632', NULL, '000000', '[1,3]', 0, 0, 0, 0, 0, 0, 'Profile', 'profile', '2026-07-09T06:38:38.264844+00:00', NULL, NULL),
  ('order_TBK7Am2h7ctrza', 'order_TBK7Am2h7ctrza', 'pay_TBK7lFB6VH0y3I', 'df7837fb9eeba942a05342769ef15d9d1faf4b42490b09b550b41564fe967127', 'ugadi harsha vardhan', '7075226822', 'ugadi harsha vardhan', '7075226822', 'Nanakramguda road, Khajaguda, Hyderabad, Serilingampalle mandal, Ranga Reddy, Telangana, 500032, India || Map: https://www.google.com/maps/search/?api=1&query=17.421510427270768,78.34810853004457', '', '10022', 'Scheduled delivery/pickup: 2026-07-09 | 3:00 PM - 4:00 PM', 199, 0, 0, 0, 199, 4, 'Delivered & Plated', 'delivered', '2026-07-09T07:35:49.312391+00:00', NULL, 23),
  ('order_TBKBtD5aP4y5wx', 'order_TBKBtD5aP4y5wx', 'pay_TBKCAsL12KJMvj', '6481549bc1755ff51061d8055e231fd11ebf92dafa651e3601252c6c482ff1b0', 'ugadi harsha vardhan', '7075226822', 'ugadi harsha vardhan', '7075226822', 'Khajaguda, Hyderabad, Serilingampalle mandal, Ranga Reddy, Telangana, 500032, India || Map: https://www.google.com/maps/search/?api=1&query=17.418863239698066,78.3495351134481', '', '10022', 'Scheduled delivery/pickup: 2026-07-09 | 5:00 PM - 6:00 PM', 199, 0, 0, 0, 199, 4, 'Delivered & Plated', 'delivered', '2026-07-09T07:39:59.545395+00:00', NULL, 24),
  ('PROFILE-9876543210', 'PROFILE-9876543210', NULL, NULL, 'UGADI HARSHA VARDHAN', '9876543210', 'UGADI HARSHA VARDHAN', '9876543210', 'Khajaguda, Hyderabad, Serilingampalle mandal, Ranga Reddy, Telangana, 500032, India || Map: https://www.google.com/maps/search/?api=1&query=17.42016941689743,78.35014688265399', NULL, '000000', '[1,3]', 0, 0, 0, 0, 0, 0, 'Profile', 'profile', '2026-07-09T08:13:37.218855+00:00', NULL, NULL),
  ('PROFILE-6305003695', 'PROFILE-6305003695', NULL, NULL, 'Videsh Thota', '6305003695', 'Videsh Thota', '6305003695', 'Khajaguda, Hyderabad, Serilingampalle mandal, Ranga Reddy, Telangana, 500032, India || Map: https://www.google.com/maps/search/?api=1&query=17.4189459,78.3494071', NULL, '000000', '[1,3]', 0, 0, 0, 0, 0, 0, 'Profile', 'profile', '2026-07-09T08:25:19.119739+00:00', NULL, NULL),
  ('PROFILE-9391783811', 'PROFILE-9391783811', NULL, NULL, 'User', '9391783811', 'User', '9391783811', '', NULL, '000000', '[]', 0, 0, 0, 0, 0, 0, 'Profile', 'profile', '2026-07-09T10:20:42.63898+00:00', NULL, NULL),
  ('PROFILE-9704368032', 'PROFILE-9704368032', NULL, NULL, 'User', '9704368032', 'User', '9704368032', '', NULL, '000000', '[]', 0, 0, 0, 0, 0, 0, 'Profile', 'profile', '2026-07-09T10:32:47.257565+00:00', NULL, NULL),
  ('PROFILE-8247036103', 'PROFILE-8247036103', NULL, NULL, 'The Oh!', '8247036103', 'The Oh!', '8247036103', 'Fair Fields Colony, Narsingi, Ibrahim Bagh, Bairagiguda, Gandipet mandal, Ranga Reddy, Telangana, 500089, India || Map: https://www.google.com/maps/search/?api=1&query=17.3854164,78.3730525', NULL, '000000', '[]', 0, 0, 0, 0, 0, 0, 'Profile', 'profile', '2026-07-09T10:41:51.506148+00:00', NULL, NULL),
  ('PROFILE-8985866746', 'PROFILE-8985866746', NULL, NULL, 'User', '8985866746', 'User', '8985866746', '', NULL, '000000', '[]', 0, 0, 0, 0, 0, 0, 'Profile', 'profile', '2026-07-09T18:40:52.883495+00:00', NULL, NULL),
  ('PROFILE-8179241807', 'PROFILE-8179241807', NULL, NULL, 'Pora puka', '8179241807', 'Pora puka', '8179241807', 'Khajaguda, Hyderabad, Serilingampalle mandal, Ranga Reddy, Telangana, 500032, India || Map: https://www.google.com/maps/search/?api=1&query=17.4188867,78.3494144', NULL, '000000', '[]', 0, 0, 0, 0, 0, 0, 'Profile', 'profile', '2026-07-09T18:42:55.095417+00:00', NULL, NULL),
  ('PROFILE-9876543211', 'PROFILE-9876543211', NULL, NULL, 'User', '9876543211', 'User', '9876543211', '', NULL, '000000', '[]', 0, 0, 0, 0, 0, 0, 'Profile', 'profile', '2026-07-09T18:44:06.426184+00:00', NULL, NULL),
  ('PROFILE-5656656565', 'PROFILE-5656656565', NULL, NULL, 'madhu', '5656656565', 'madhu', '5656656565', '', NULL, '000000', '[]', 0, 0, 0, 0, 0, 0, 'Profile', 'profile', '2026-07-09T18:47:39.722218+00:00', NULL, NULL),
  ('PROFILE-1234567890', 'PROFILE-1234567890', NULL, NULL, 'UGADI HARSHAVARDHAN', '1234567890', 'UGADI HARSHAVARDHAN', '1234567890', 'Khajaguda, Hyderabad, Serilingampalle mandal, Ranga Reddy, Telangana, 500032, India || Map: https://www.google.com/maps/search/?api=1&query=17.418917777327167,78.3496129350373', NULL, '000000', '[]', 0, 0, 0, 0, 0, 0, 'Profile', 'profile', '2026-07-09T18:58:09.516189+00:00', NULL, NULL),
  ('PROFILE-2222222222', 'PROFILE-2222222222', NULL, NULL, 'Praveen', '2222222222', 'Praveen', '2222222222', 'Gandipet, Gandipet mandal, Ranga Reddy, Telangana, 500075, India || Map: https://www.google.com/maps/search/?api=1&query=17.36319950098959,78.30850663344962', NULL, '000000', '[]', 0, 0, 0, 0, 0, 0, 'Profile', 'profile', '2026-07-09T18:58:58.890961+00:00', NULL, NULL),
  ('PROFILE-9999999999', 'PROFILE-9999999999', NULL, NULL, 'madhu', '9999999999', 'madhu', '9999999999', '', NULL, '000000', '[]', 0, 0, 0, 0, 0, 0, 'Profile', 'profile', '2026-07-09T19:01:54.736437+00:00', NULL, NULL)
ON CONFLICT DO NOTHING;

INSERT INTO order_items (id, order_id, product_id, name, price, quantity, selected_addons, created_at) VALUES
  (54, 'order_TBK7Am2h7ctrza', 180, 'All Mix Oats (Fruits & Nuts) (Small)', 199, 1, '[]'::jsonb, '2026-07-09T07:35:49.952982+00:00'),
  (55, 'order_TBKBtD5aP4y5wx', 180, 'All Mix Oats (Fruits & Nuts) (Small)', 199, 1, '[]'::jsonb, '2026-07-09T07:40:00.121512+00:00')
ON CONFLICT DO NOTHING;

INSERT INTO admin_order_logs (id, order_id, message, read, created_at) VALUES
  (47, 'order_TBK7Am2h7ctrza', 'Order 000023 created by ugadi harsha vardhan (₹199.00)', FALSE, '2026-07-09T07:35:50.740012+00:00'),
  (48, 'order_TBK7Am2h7ctrza', 'Order status for order_TBK7Am2h7ctrza updated to ''Delivered & Plated''.', FALSE, '2026-07-09T07:38:19.617905+00:00'),
  (49, 'order_TBK7Am2h7ctrza', 'Order status for order_TBK7Am2h7ctrza updated to ''Pending''.', FALSE, '2026-07-09T07:38:28.660248+00:00'),
  (50, 'order_TBK7Am2h7ctrza', 'Order status for order_TBK7Am2h7ctrza updated to ''Delivered & Plated''.', FALSE, '2026-07-09T07:38:45.558065+00:00'),
  (51, 'order_TBKBtD5aP4y5wx', 'Order 000024 created by ugadi harsha vardhan (₹199.00)', FALSE, '2026-07-09T07:40:01.138025+00:00'),
  (52, 'order_TBKBtD5aP4y5wx', 'Order status for order_TBKBtD5aP4y5wx updated to ''Delivered & Plated''.', FALSE, '2026-07-09T08:21:04.644285+00:00')
ON CONFLICT DO NOTHING;

INSERT INTO user_details (phone, customer_name, delivery_address, favorites, updated_at, user_id, email, full_name, auth_provider) VALUES
  ('9876543210', 'UGADI HARSHA VARDHAN', 'Khajaguda, Hyderabad, Serilingampalle mandal, Ranga Reddy, Telangana, 500032, India || Map: https://www.google.com/maps/search/?api=1&query=17.42016941689743,78.35014688265399', '[]'::jsonb, '2026-07-10T07:18:52.781+00:00', NULL, 'ugadiharshavardhan@gmail.com', 'UGADI HARSHA VARDHAN', 'google'),
  ('6305003695', 'Videsh Thota', 'Khajaguda, Hyderabad, Serilingampalle mandal, Ranga Reddy, Telangana, 500032, India || Map: https://www.google.com/maps/search/?api=1&query=17.4189459,78.3494071', '[]'::jsonb, '2026-07-10T07:41:19.829+00:00', NULL, 'videshthota889@gmail.com', 'Videsh Thota', 'google'),
  ('8247036103', 'The Oh!', 'Fair Fields Colony, Narsingi, Ibrahim Bagh, Bairagiguda, Gandipet mandal, Ranga Reddy, Telangana, 500089, India || Map: https://www.google.com/maps/search/?api=1&query=17.3854164,78.3730525', '[]'::jsonb, '2026-07-10T08:09:59.003+00:00', NULL, 'theoh2026hyd@gmail.com', 'The Oh!', 'google'),
  ('9704368032', 'Sai Nandhu', 'Sutton Place Hotel, Suite 1402', '[]'::jsonb, '2026-07-10T12:22:04.872+00:00', NULL, 'sainandhu2406@gmail.com', 'Sai Nandhu', 'email')
ON CONFLICT DO NOTHING;

INSERT INTO upcoming_items (id, name, description, image, created_at) VALUES
  ('23eb59aa-b6ed-4cb2-a2d7-11d900433018', 'Bread Oats', 'Our newest creation featuring premium culinary matcha, chia seeds, and fresh berries.', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTCywLJQGUrqwIjmVP2ySFxmsVXvy9HZpZE0kAQAecaaA&s=10', '2026-06-29T06:55:10.830161+00:00'),
  ('e747edf4-a0ff-426a-ad16-11814084adbe', 'Multi Grain Bread', 'Artisan bread packed with wholesome seeds, oats, and grains.', 'https://xyooeardwkcheydfxwcr.supabase.co/storage/v1/object/public/product-images/products/30ad3354-196a-4dcc-b05a-f413d5f66877.jpg', '2026-06-29T06:55:11.322663+00:00')
ON CONFLICT DO NOTHING;

INSERT INTO contact_submissions (id, name, email, phone, message, created_at) VALUES
  (5, 'videsh', 'videsh@gmail.com', NULL, 'hii', '2026-07-09T13:54:56.098818+00:00')
ON CONFLICT DO NOTHING;


SELECT setval(pg_get_serial_sequence('categories','id'), COALESCE((SELECT MAX(id) FROM categories), 1));
SELECT setval(pg_get_serial_sequence('products','id'), COALESCE((SELECT MAX(id) FROM products), 1));
SELECT setval(pg_get_serial_sequence('product_addons','id'), COALESCE((SELECT MAX(id) FROM product_addons), 1));
SELECT setval(pg_get_serial_sequence('order_items','id'), COALESCE((SELECT MAX(id) FROM order_items), 1));
SELECT setval(pg_get_serial_sequence('admin_order_logs','id'), COALESCE((SELECT MAX(id) FROM admin_order_logs), 1));
SELECT setval(pg_get_serial_sequence('contact_submissions','id'), COALESCE((SELECT MAX(id) FROM contact_submissions), 1));
