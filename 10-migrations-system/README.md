# 🔄 Project 10: Migrations System

**Mục tiêu:** Schema Evolution, Versioning, CLI Tool

## 🎯 Concepts

### Database Migrations
- ✅ **Versioning:** Timestamp-based IDs (e.g., `20240101000001`)
- ✅ **Idempotency:** Migrations run only once (tracked in `_sqlx_migrations`)
- ✅ **Locking:** Prevents concurrent runs in distributed systems

### Programmatic Control
- ✅ **Embedded Migrations:** Compile SQL into binary (`sqlx::migrate!`)
- ✅ **CLI Integration:** Custom tool to manage DB state

## 🚀 Quick Start

```bash
cd 10-migrations-system
cp .env.example .env
createdb migrations_db

# Run Migrations
cargo run -- run

# Check Status
cargo run -- status
```

## 🎓 Exercises
1. Implement **Revert** logic (requires `down.sql` files)
2. Add **Seed** command to populate initial data
3. Create **Dry Run** mode (print SQL without executing)
