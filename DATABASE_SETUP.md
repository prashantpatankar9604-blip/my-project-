# 🗄️ Database Setup Guide for GaneshNursery

## Database Options for Your Plant E-commerce Site

### 1. **Recommended Database Solutions**

This project now uses MySQL (XAMPP) as the primary local database. Supabase instructions have been removed.

Recommended local setup:

- Use XAMPP with MySQL (MariaDB) listening on the port you configure (the project defaults to 3307 for XAMPP).
- The server will auto-create the database and tables from database/schema_mysql.sql on first run.

Quick local steps:
1. Start XAMPP and ensure MySQL is running.
2. Copy .env.example to .env and configure DB_* values as needed.
3. Run `npm install` and `npm run dev` to start the app. The migration script `node ./database/migrate-to-mysql.js` can be run to populate sample data.

Schema and migration:
- Use `database/schema_mysql.sql` for the canonical MySQL schema.
- Use `database/migrate-to-mysql.js` to seed sample plants and users.

Support:
- For SMTP/OTP configuration, update `.env` with GMAIL_USER/GMAIL_APP_PASSWORD or SMTP_HOST/SMTP_USER etc.

Note: All references to Supabase have been removed from setup instructions; this repository is configured to run locally using MySQL/XAMPP.

## 📊 Database Schema Design

### Users Table
```sql
CREATE TABLE users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255),
  name VARCHAR(255),
  phone VARCHAR(20),
  is_active BOOLEAN DEFAULT true,
  is_admin BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
```

### User Addresses Table
```sql
CREATE TABLE user_addresses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  address_type VARCHAR(50) DEFAULT 'shipping', -- 'shipping', 'billing'
  street_address TEXT NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  postal_code VARCHAR(20) NOT NULL,
  country VARCHAR(100) DEFAULT 'India',
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
```

### Payment Methods Table
```sql
CREATE TABLE payment_methods (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  payment_type VARCHAR(50) NOT NULL, -- 'card', 'upi', 'bank_transfer'
  card_last_four VARCHAR(4), -- Last 4 digits only (NEVER store full card numbers)
  card_brand VARCHAR(50), -- 'visa', 'mastercard', etc.
  upi_id VARCHAR(255),
  bank_name VARCHAR(255),
  account_holder_name VARCHAR(255),
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
```

### Orders Table
```sql
CREATE TABLE orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_number VARCHAR(50) UNIQUE NOT NULL,
  user_id UUID REFERENCES users(id),
  customer_name VARCHAR(255) NOT NULL,
  customer_email VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(20),
  shipping_address JSONB NOT NULL,
  billing_address JSONB,
  subtotal DECIMAL(10,2) NOT NULL,
  shipping_cost DECIMAL(10,2) DEFAULT 0,
  tax_amount DECIMAL(10,2) DEFAULT 0,
  total_amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'processing', 'shipped', 'delivered', 'cancelled'
  payment_status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'completed', 'failed', 'refunded'
  payment_method VARCHAR(50),
  payment_details JSONB, -- Store encrypted payment reference (NOT card details)
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
```

### Order Items Table
```sql
CREATE TABLE order_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  plant_id VARCHAR(255) NOT NULL,
  plant_name VARCHAR(255) NOT NULL,
  plant_image_url TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL,
  total_price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
```

### Plants Table (Enhanced)
```sql
CREATE TABLE plants (
  id VARCHAR(255) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  original_price DECIMAL(10,2),
  category VARCHAR(100) NOT NULL,
  images TEXT[] DEFAULT '{}',
  stock_quantity INTEGER DEFAULT 0,
  features TEXT[] DEFAULT '{}',
  care_level VARCHAR(50) DEFAULT 'Medium',
  sunlight_requirement VARCHAR(50) DEFAULT 'Medium',
  watering_frequency VARCHAR(50) DEFAULT 'Medium',
  pet_friendly BOOLEAN DEFAULT false,
  low_maintenance BOOLEAN DEFAULT false,
  rating DECIMAL(3,2) DEFAULT 0,
  review_count INTEGER DEFAULT 0,
  featured BOOLEAN DEFAULT false,
  trending BOOLEAN DEFAULT false,
  is_new BOOLEAN DEFAULT false,
  in_stock BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
```

### Shopping Cart Table
```sql
CREATE TABLE shopping_cart (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  plant_id VARCHAR(255) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, plant_id)
);
```

---

## 🔒 Security Best Practices

### ⚠️ NEVER Store These in Database:
- ❌ Full credit card numbers
- ❌ CVV codes
- ❌ Plain text passwords
- ❌ Bank account numbers

### ✅ DO Store These Securely:
- ✅ Hashed passwords (using bcrypt)
- ✅ Last 4 digits of cards only
- ✅ Payment gateway transaction IDs
- ✅ Encrypted UPI IDs (if needed)

### Password Security
```javascript
// Hash password before storing
const bcrypt = require('bcryptjs');
const hashPassword = async (password) => {
  return await bcrypt.hash(password, 12);
};

// Verify password
const verifyPassword = async (password, hash) => {
  return await bcrypt.compare(password, hash);
};
```

---

## 🏗️ Implementation Steps (MySQL / XAMPP)

### 1. Use MySQL with server/lib/db.js
- The project uses a MySQL connection pool in server/lib/db.js. It will auto-create the `greenheaven` database and apply `database/schema_mysql.sql` on first run.

### 2. Update Server Routes to use MySQL (already applied)
- Routes in server/ now use getPool() from server/lib/db.js and prepared statements (mysql2). Example pattern:

```javascript
const pool = await getPool();
const [rows] = await pool.query('SELECT * FROM plants WHERE featured = 1');
```

### 3. Migrate Existing Data
- Run `node ./database/migrate-to-mysql.js` to seed sample plants and users (including a rare Western Ghats plant).

---

## 📱 Integrations and Management
- For local development use XAMPP (phpMyAdmin) to inspect the MySQL database.
- For cloud hosting later, consider managed MySQL providers or use tools like Prisma for an ORM layer.

---


## 🔄 Migration Timeline

1. **Week 1**: Set up database and basic tables
2. **Week 2**: Migrate user authentication 
3. **Week 3**: Move order and payment data
4. **Week 4**: Full testing and optimization

---

## 💡 Additional Features to Consider

- **Order Tracking**: Add tracking numbers and delivery updates
- **Inventory Management**: Real-time stock updates
- **Analytics**: Track user behavior and sales
- **Reviews System**: Customer reviews and ratings
- **Wishlist**: Save plants for later
- **Notifications**: Email/SMS order confirmations

---

## 🆘 Need Help?

1. **Database Design Tools**: [dbdiagram.io](https://dbdiagram.io)
2. **Security Guide**: Follow OWASP guidelines for e-commerce security

If you need assistance connecting to XAMPP or configuring SMTP for OTP, I can provide step-by-step guidance.
