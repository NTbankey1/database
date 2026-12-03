# 🦀 Project 03: Blog Engine - Relationships & Joins

**Mục tiêu:** Hiểu relationships, JOIN queries, và N+1 problem

## 🎯 New Concepts

### Database Relationships
- ✅ **One-to-many:** users → posts, posts → comments
- ✅ **Foreign keys** với ON DELETE CASCADE
- ✅ **JOIN queries** để fetch related data
- ✅ **Index foreign keys** cho performance

### N+1 Problem
- ❌ **Bad:** 1 query posts + N queries (1 per post) for author = N+1 queries
- ✅ **Solution 1:** JOIN (1 query total)
- ✅ **Solution 2:** 2 queries với batching (posts, then all comments)

## 📝 Key Examples

### JOIN Query (Solution 1)
```rust
// Get post with author in 1 query
SELECT p.*, u.id as author_id, u.username
FROM posts p
JOIN users u ON p.user_id = u.id
WHERE p.id = $1
```

### Batch Query (Solution 2)
```rust
// Query 1: Get post
// Query 2: Get ALL comments for post
SELECT c.*, u.username
FROM comments c
JOIN users u ON c.user_id = u.id
WHERE c.post_id = $1
```

## 🚀 Quick Start

```bash
cd 03-blog-engine
cp .env.example .env
createdb blog_engine_db
sqlx migrate run
cargo run
```

## 📊 API Endpoints

```bash
# Regular post
GET /posts/:id

# Post with author (1 JOIN query)
GET /posts/:id/with-author

# Post with all comments (2 queries, no N+1)
GET /posts/:id/with-comments
```

## 🎓 Learning Exercises

1. **Add user repository** - Complete CRUD for users
2. **Add comment endpoints** - POST /posts/:id/comments
3. **Implement pagination** - cursor-based for posts list
4. **Add post likes** - many-to-many relationship table
5. **Compare N+1 vs JOIN** - Use EXPLAIN ANALYZE

---

**Location:** `/home/ntbankey/Documents/LEARNING-SYSTEM/05-PROJECTS/02-database/03-blog-engine`

**Progress:** 3/11 projects complete! ✅
