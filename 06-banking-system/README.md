# 🏦 Project 06: Banking System

**Mục tiêu:** ACID Transactions, Concurrency Control, Audit Logs

## 🎯 Concepts

### Concurrency Control
- ✅ **Pessimistic Locking:** `SELECT ... FOR UPDATE`
- ✅ **Deadlock Prevention:** Order locks consistently (e.g., sort by ID)
- ✅ **Atomic Updates:** `balance = balance - $1`

### Data Integrity
- ✅ **CHECK Constraints:** `balance >= 0` (Database enforces rules)
- ✅ **Immutable Ledger:** Transactions table never updated/deleted
- ✅ **Audit Trail:** Every movement of money is recorded

## 🚀 Quick Start

```bash
cd 06-banking-system
cp .env.example .env
createdb banking_db
sqlx migrate run
cargo run
```

## 📝 API Endpoints

```bash
# Transfer Funds
POST /transfer
{
  "from_account_id": "uuid...",
  "to_account_id": "uuid...",
  "amount": 100.00
}
```

## 🎓 Exercises
1. Implement **Optimistic Locking** using `version` column
2. Add **Deposit/Withdraw** endpoints
3. Create **Statement** endpoint (list transactions)
