# 📱 Project 07: Social Feed

**Mục tiêu:** Performance, Pagination, Indexing

## 🎯 Concepts

### Cursor-based Pagination
- ❌ **OFFSET Pagination:** `OFFSET 1000000` is slow (scans 1M rows)
- ✅ **Cursor Pagination:** `WHERE (created_at, id) < (last_time, last_id)`
- ✅ **Performance:** Constant time O(1) regardless of page depth

### Indexing Strategy
- ✅ **Composite Index:** `(created_at DESC, id DESC)` matches query sort order
- ✅ **Covering Index:** (Advanced) Include payload in index to avoid heap lookup

## 🚀 Quick Start

```bash
cd 07-social-feed
cp .env.example .env
createdb social_feed_db
sqlx migrate run
cargo run
```

## 📝 API Endpoints

```bash
# Get First Page
GET /feed?limit=10

# Get Next Page (use cursor from previous response)
GET /feed?limit=10&cursor=MjAyNC0wMS0wMVQxMjowMDowMFosMTIzNDU2...
```

## 🎓 Exercises
1. Implement **Feed Filtering** (only posts from followed users)
2. Add **Caching** (Redis) for hot feeds
3. Compare **EXPLAIN ANALYZE** for OFFSET vs Cursor
