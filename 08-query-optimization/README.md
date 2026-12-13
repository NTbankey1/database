# 🔍 Project 08: Query Optimization

**Mục tiêu:** Performance Tuning, Full-Text Search, EXPLAIN ANALYZE

## 🎯 Concepts

### Full-Text Search
- ✅ **tsvector:** Optimized data type for text search
- ✅ **GIN Index:** Generalized Inverted Index (fast for text/arrays)
- ✅ **Ranking:** `ts_rank` to sort by relevance

### Query Analysis
- ✅ **EXPLAIN ANALYZE:** See execution plan and actual timing
- ✅ **Index Scan vs Seq Scan:** Verify index usage

## 🚀 Quick Start

```bash
cd 08-query-optimization
cp .env.example .env
createdb query_opt_db
sqlx migrate run
cargo run
```

## 📝 API Endpoints

```bash
# Seed Data (Run this first to add 1000 docs)
POST /seed

# Search
GET /search?query=rust
# Returns results + execution time
```

## 🎓 Exercises
1. Run `EXPLAIN ANALYZE` on the search query in `psql`
2. Drop the GIN index and compare search speed
3. Implement **Fuzzy Search** using `pg_trgm` extension
