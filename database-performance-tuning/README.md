# 🚀 Query Optimization & Performance Tuning

A hands-on learning project for mastering MySQL query optimization and performance tuning techniques.

## 📋 Mục Lục

- [Tổng Quan](#-tổng-quan)
- [Bạn Sẽ Học Được Gì](#-bạn-sẽ-học-được-gì)
- [Cài Đặt](#-cài-đặt)
- [Sử Dụng](#-sử-dụng)
- [Examples](#-examples)
- [Best Practices](#-best-practices)
- [Tài Liệu Tham Khảo](#-tài-liệu-tham-khảo)

---

## 🎯 Tổng Quan

Dự án này cung cấp **hands-on examples** về query optimization và performance tuning cho MySQL, bao gồm:

✅ **EXPLAIN Analysis** - Đọc và phân tích execution plans  
✅ **Index Optimization** - Strategies và best practices  
✅ **N+1 Problem** - Identify và solve  
✅ **Query Rewriting** - Transform slow queries  
✅ **Pagination** - Cursor vs OFFSET approaches  

**Real Dataset:** 100,000 users, 500,000 posts, 1,000,000 comments để test performance một cách realistic.

---

##  💡 Bạn Sẽ Học Được Gì

### 1. EXPLAIN Analysis (7 Examples)
- ✅ Đọc execution plans
- ✅ Hiểu `type` column (const, ref, range, ALL)
- ✅ Index usage detection
- ✅ JOIN performance analysis
- ✅ ORDER BY optimization
- ✅ Composite indexes
- ✅ Covering indexes

### 2. Index Optimization (6 Examples)
- ✅ Single vs composite indexes
- ✅ Index column order importance
- ✅ Selectivity analysis
- ✅ Partial indexes
- ✅ Index maintenance costs
- ✅ Finding unused indexes

### 3. N+1 Problem (6 Solutions)
- ✅ Demonstrate the problem
- ✅ **Solution 1:** JOIN (recommended)
- ✅ **Solution 2:** IN clause
- ✅ **Solution 3:** Subqueries
- ✅ **Solution 4:** Batch processing
- ✅ Performance comparisons

### 4. Query Rewriting (8 Patterns)
- ✅ Avoid `SELECT *`
- ✅ `EXISTS` vs `COUNT(*)`
- ✅ `IN` vs multiple `OR`
- ✅ Functions on indexed columns
- ✅ `LIKE` patterns
- ✅ `LIMIT` placement
- ✅ `UNION` vs `UNION ALL`
- ✅ Breaking complex queries

### 5. Pagination Strategies (8 Examples)
- ✅ OFFSET pagination problems
- ✅ Cursor-based pagination
- ✅ Performance comparison
- ✅ Multi-column cursors
- ✅ Seek method
- ✅ Infinite scroll pattern
- ✅ Total count alternatives
- ✅ Best practices guide

---

## 🔧 Cài Đặt

### Yêu Cầu

- **Node.js** >= 18.0
- **Docker** và **Docker Compose**
- **8GB RAM** (cho database với large dataset)

### Bước 1: Clone Project

```bash
cd database-performance-tuning
```

### Bước 2: Install Dependencies

```bash
npm install
```

### Bước 3: Setup Environment

```bash
cp .env.example .env
```

Environment variables đã được config sẵn, không cần thay đổi.

### Bước 4: Start MySQL với Docker

```bash
docker-compose up -d
```

MySQL sẽ chạy tại `localhost:3307` với slow query logging enabled.

**Kiểm tra:**
```bash
docker-compose ps
```

### Bước 5: Seed Database (IMPORTANT!)

Tạo test data (100k users, 500k posts, 1M comments):

```bash
npm run seed
```

⏱️ **Thời gian:** ~5-10 phút tùy vào CPU

---

## 🎮 Sử Dụng

### Chạy Tất Cả Examples

```bash
npm run dev all
```

### Chạy Từng Example Riêng

```bash
# EXPLAIN Analysis
npm run dev explain

# Index Optimization
npm run dev index

# N+1 Problem
npm run dev n1

# Query Rewriting
npm run dev rewrite

# Pagination
npm run dev pagination
```

### Xem Menu

```bash
npm run dev
```

---

## 📚 Examples

### Example 1: EXPLAIN Analysis

```typescript
// See: src/examples/01-explain-analysis.ts

// Query WITHOUT index - FULL TABLE SCAN
EXPLAIN SELECT * FROM users WHERE email = 'test@example.com'
// type=ALL, rows=100000 😱

// Query WITH index - INDEX LOOKUP
CREATE INDEX idx_users_email ON users(email);
EXPLAIN SELECT * FROM users WHERE email = 'test@example.com'
// type=ref, rows=1, key=idx_users_email ✨
```

**Key Learnings:**
- `type=ALL` = full table scan (BAD!)
- `type=ref` = index lookup (GOOD!)
- `key=NULL` = no index used
- Minimize `rows` examined

---

### Example 2: Index Optimization

```typescript
// See: src/examples/02-index-optimization.ts

// Composite index order MATTERS!
CREATE INDEX idx_users_city_age ON users(city, age);

// ✅ Can use index
WHERE city = 'New York' AND age = 25
WHERE city = 'New York'

// ❌ Cannot use index efficiently
WHERE age = 25  // Wrong order!
```

**Key Learnings:**
- Index high-selectivity columns
- Order matters in composite indexes
- Too many indexes slow down writes
- Remove unused indexes

---

### Example 3: N+1 Problem

```typescript
// See: src/examples/03-n-plus-one.ts

// ❌ BAD: N+1 queries (101 queries!)
const posts = await db.query('SELECT * FROM posts LIMIT 100');
for (const post of posts) {
  const author = await db.query('SELECT * FROM users WHERE id = ?', [post.user_id]);
}

// ✅ GOOD: Single JOIN query
const postsWithAuthors = await db.query(`
  SELECT p.*, u.username, u.email
  FROM posts p
  INNER JOIN users u ON p.user_id = u.id
  LIMIT 100
`);
```

**Performance:** JOIN is **10-100x faster** than N+1!

---

### Example 4: Query Rewriting

```typescript
// See: src/examples/04-query-rewriting.ts

// ❌ Prevents index usage
WHERE YEAR(created_at) = 2024

// ✅ Can use index
WHERE created_at >= '2024-01-01' AND created_at < '2025-01-01'

// ❌ Leading wildcard prevents index
WHERE title LIKE '%database%'

// ✅ Can use index
WHERE title LIKE 'database%'
```

---

### Example 5: Pagination

```typescript
// See: src/examples/05-pagination.ts

// ❌ Slow for large offsets
SELECT * FROM posts ORDER BY id LIMIT 10 OFFSET 50000
// Has to scan and skip 50,000 rows!

// ✅ Fast cursor pagination
SELECT * FROM posts WHERE id > 50000 ORDER BY id LIMIT 10
// Uses index, always fast!
```

**Benchmark:**
- Page 1 with OFFSET: ~1ms
- Page 10,000 with OFFSET: ~500ms 😱
- Page 10,000 with cursor: ~1ms ✨

---

## 🏆 Best Practices

### ⭐ Index Strategy

1. **Index WHERE columns** - Most important
2. **Index ORDER BY columns** - Avoid filesort
3. **Index JOIN columns** - Foreign keys
4. **Composite index order** - Most selective first
5. **Avoid too many indexes** - Slows down writes

### ⭐ Query Optimization

1. **Select only needed columns** - No `SELECT *`
2. **Use EXISTS for existence checks** - Not `COUNT(*)`
3. **Avoid functions on indexed columns** - Use ranges
4. **Use IN instead of multiple ORs**
5. **Apply LIMIT early** - In subqueries when possible

### ⭐ Join Optimization

1. **Always use JOINs** - Avoid N+1 loops
2. **Index foreign keys** - Critical for JOIN performance
3. **Use appropriate JOIN type** - INNER vs LEFT
4. **Preload relationships** - One query > N queries

### ⭐ Pagination

1. **Use cursor pagination** - For large datasets
2. **Avoid OFFSET** - Especially with large offsets
3. **Don't count if not needed** - Show "100+" instead
4. **Index pagination columns** - id, created_at, etc.

---

## 📊 Performance Metrics

### Với Large Dataset (500k posts)

| Operation | Without Index | With Index | Improvement |
|-----------|--------------|------------|-------------|
| **Find by email** | 250ms | 2ms | **125x faster** |
| **ORDER BY created_at** | 450ms | 15ms | **30x faster** |
| **JOIN with index** | 180ms | 8ms | **22x faster** |
| **Pagination (page 1000)** | 350ms | 2ms | **175x faster** |

### N+1 Problem Impact

| Approach | Queries | Time | 
|----------|---------|------|
| **N+1 loop** | 101 | 450ms |
| **IN clause** | 2 | 25ms |
| **JOIN** | 1 | 12ms |

---

## 🔍 Debugging Tools

### 1. EXPLAIN

```sql
EXPLAIN SELECT * FROM posts WHERE user_id = 1;
```

Các output quan trọng:
- **type**: `ALL` (bad) vs `ref` (good) vs `const` (best)
- **key**: Index được sử dụng (NULL = no index!)
- **rows**: Số rows được scan
- **Extra**: `Using filesort`, `Using temporary`, etc.

### 2. Slow Query Log

Được enable trong Docker Compose:

```bash
docker exec performance_tuning_mysql tail -f /var/log/mysql/slow-query.log
```

Queries > 100ms sẽ được log.

### 3. SHOW INDEXES

```sql
SHOW INDEX FROM users;
```

Xem tất cả indexes và their statistics.

### 4. SHOW PROFILE

```sql
SET profiling = 1;
SELECT * FROM posts WHERE published = TRUE;
SHOW PROFILES;
SHOW PROFILE FOR QUERY 1;
```

Chi tiết execution time breakdown.

---

## 🧪 Testing Framework

### Run Benchmarks

```bash
npm run benchmark
```

Benchmarks sẽ so sánh:
- Index vs no index
- N+1 vs JOIN
- OFFSET vs cursor pagination
- Các query rewriting patterns

### Add Your Own Tests

```typescript
// src/benchmarks/custom-benchmark.ts

await PerformanceTimer.measure('My query', async () => {
  return await db.execute('SELECT ...');
});
```

---

## 📖 Tài Liệu Tham Khảo

### Trong Project

- [QUICKSTART.md](./QUICKSTART.md) - Quick reference guide
- [/docs/explain-guide.md](./docs/explain-guide.md) - Deep dive vào EXPLAIN
- [/docs/index-strategy.md](./docs/index-strategy.md) - Index design patterns

### External Resources

- [MySQL EXPLAIN Documentation](https://dev.mysql.com/doc/refman/8.0/en/explain-output.html)
- [Use The Index, Luke!](https://use-the-index-luke.com/) - Excellent resource
- [MySQL Performance Tuning](https://www.mysql.com/products/enterprise/performance.html)
- [High Performance MySQL](https://www.oreilly.com/library/view/high-performance-mysql/9781492080503/) - Book

---

## 🎓 Learning Path

**Recommended order:**

1. **Week 1:** EXPLAIN Analysis
   - Understand execution plans
   - Learn to read `type`, `key`, `rows`
   - Practice with real queries

2. **Week 2:** Index Optimization
   - When to add indexes
   - Composite index strategies
   - Measure impact

3. **Week 3:** N+1 & JOINs
   - Identify N+1 in your code
   - Master JOIN optimization
   - Preload strategies

4. **Week 4:** Query Rewriting
   - Refactor slow queries
   - Apply all patterns
   - Benchmark improvements

5. **Week 5:** Pagination
   - Implement cursor pagination
   - Handle edge cases
   - Real-world application

---

## 🏅 Project Structure

```
database-performance-tuning/
├── src/
│   ├── config/
│   │   ├── config.ts              # Environment configuration
│   │   └── database.ts            # Database connection pool
│   ├── examples/
│   │   ├── 01-explain-analysis.ts # EXPLAIN examples
│   │   ├── 02-index-optimization.ts # Index strategies
│   │   ├── 03-n-plus-one.ts       # N+1 solutions
│   │   ├── 04-query-rewriting.ts  # Query optimization
│   │   └── 05-pagination.ts       # Pagination patterns
│   ├── benchmarks/
│   │   └── run-all.ts             # Index, N+1, pagination, rewrite benchmarks
│   ├── utils/
│   │   └── helpers.ts             # EXPLAIN formatter, timer
│   ├── test-data/
│   │   └── seed-large-dataset.ts  # Generate 1.6M records
│   └── index.ts                   # Main application
├── docs/
│   ├── explain-guide.md           # Deep dive vào EXPLAIN
│   └── index-strategy.md          # Index design patterns
├── docker-compose.yml             # MySQL with slow query log
├── init.sql                       # Database schema
├── package.json
└── README.md
```

---

## 🚧 Troubleshooting

### Database connection fails

```bash
# Check if MySQL is running
docker-compose ps

# Restart MySQL
docker-compose restart mysql

# Check logs
docker-compose logs mysql
```

### Seeding is slow

Seeding 1.6M records takes time. Tips:
- Run on good CPU
- Don't close terminal
- Wait 5-10 minutes

### Out of memory

Large dataset needs RAM:
- Increase Docker memory to 8GB
- Close other applications

---

## 📝 License

MIT License - Free to use for learning!

---

## 🤝 Contributing

This is a learning project. Feel free to:
- Add more examples
- Improve documentation
- Report issues
- Suggest optimizations

---

**Happy Learning! 🚀**

*Master query optimization and make your databases blazing fast!* ⚡
