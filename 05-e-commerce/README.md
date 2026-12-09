# 🛒 Project 05: E-commerce

**Mục tiêu:** Complex Business Logic, Transactions, Money Handling

## 🎯 Concepts

### ACID Transactions
- ✅ **Atomicity:** All or nothing (Order + Items + Stock Update)
- ✅ **Consistency:** Stock cannot go negative (CHECK constraints or logic)
- ✅ **Isolation:** `FOR UPDATE` locking to prevent race conditions
- ✅ **Durability:** Committed data is saved

### Data Types
- ✅ **Decimal:** `rust_decimal` for precise money math (never use float!)
- ✅ **JSONB:** Flexible product attributes (color, size, specs)
- ✅ **Enum:** Order status

## 🚀 Quick Start

```bash
cd 05-e-commerce
cp .env.example .env
createdb ecommerce_db
sqlx migrate run
cargo run
```

## 📝 API Endpoints

```bash
# Create Order
POST /orders
{
  "customer_email": "customer@test.com",
  "items": [
    { "product_id": "uuid...", "quantity": 2 }
  ]
}
```

## 🎓 Exercises
1. Add **Payment Integration** (simulate stripe)
2. Add **Inventory Management** endpoints
3. Implement **Order Cancellation** (restore stock)
