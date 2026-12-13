# ⚡ Quick Start Guide

Fast track to running the query optimization examples!

## 🚀 5-Minute Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Start MySQL

```bash
cp .env.example .env
docker-compose up -d
```

Wait ~10 seconds for MySQL to be ready.

### 3. Seed Database

```bash
npm run seed
```

⏱️ Takes ~5-10 minutes. This creates:
- 100,000 users
- 500,000 posts  
- 1,000,000 comments

### 4. Run Examples

```bash
# Run all examples
npm run dev all

# Or run individually
npm run dev explain      # EXPLAIN analysis
npm run dev index        # Index optimization
npm run dev n1           # N+1 problem
npm run dev rewrite      # Query rewriting
npm run dev pagination   # Pagination strategies
```

---

## 📚 What Each Example Teaches

### EXPLAIN Analysis (`npm run dev explain`)
- ✅ Reading execution plans
- ✅ Understanding query performance  
- ✅ Identifying full table scans
- ✅ Index usage detection
- ✅ JOIN optimization

### Index Optimization (`npm run dev index`)
- ✅ When to add indexes
- ✅ Composite index strategies
- ✅ Index selectivity
- ✅ Maintenance costs
- ✅ Finding unused indexes

### N+1 Problem (`npm run dev n1`)
- ✅ Identifying N+1 queries
- ✅ Solving with JOINs
- ✅ Alternative solutions (IN clause, batching)
- ✅ Performance comparisons

### Query Rewriting (`npm run dev rewrite`)
- ✅ SELECT optimization
- ✅ EXISTS vs COUNT
- ✅ Avoiding functions on indexed columns
- ✅ LIKE pattern optimization
- ✅ UNION vs UNION ALL

### Pagination (`npm run dev pagination`)
- ✅ OFFSET problems
- ✅ Cursor-based pagination
- ✅ Performance comparison
- ✅ Infinite scroll patterns

---

## 🎯 Learning Path

**Day 1:** EXPLAIN Analysis
```bash
npm run dev explain
```
Master reading execution plans and understanding `type`, `key`, `rows`.

**Day 2:** Index Optimization  
```bash
npm run dev index
```
Learn when and how to create effective indexes.

**Day 3:** N+1 Problem
```bash
npm run dev n1
```
Understand the most common performance killer and solutions.

**Day 4:** Query Rewriting
```bash
npm run dev rewrite
```
Practice transforming slow queries into fast ones.

**Day 5:** Pagination
```bash
npm run dev pagination
```
Implement efficient pagination for large datasets.

---

## 💡 Quick Tips

### See Slow Queries

```bash
docker exec performance_tuning_mysql tail -f /var/log/mysql/slow-query.log
```

Queries > 100ms are logged.

### Reset Database

```bash
npm run seed
```

This will clear and re-seed all data.

### Check Data

```bash
docker exec -it performance_tuning_mysql mysql -u dbuser -pdbpassword performance_db

mysql> SELECT COUNT(*) FROM users;
mysql> SELECT COUNT(*) FROM posts;
mysql> SELECT COUNT(*) FROM comments;
```

---

## 🐛 Common Issues

### "Error: connect ECONNREFUSED"

MySQL not ready yet. Wait 10 seconds and try again.

```bash
docker-compose ps  # Check if running
docker-compose logs mysql  # Check logs
```

### "Database is empty"

You need to seed first:

```bash
npm run seed
```

### Port 3307 already in use

Change port in `.env` and `docker-compose.yml`:

```env
DB_PORT=3308
```

```yaml
ports:
  - "3308:3306"
```

---

## 📊 Expected Output

### EXPLAIN Example

```
┌────┬─────────────┬───────┬──────┬──────────────────┬──────┬────────────────┐
│ id │ select_type │ table │ type │ key              │ rows │ Extra          │
├────┼─────────────┼───────┼──────┼──────────────────┼──────┼────────────────┤
│ 1  │ SIMPLE      │ users │ ref  │ idx_users_email  │ 1    │ Using index    │
└────┴─────────────┴───────┴──────┴──────────────────┴──────┴────────────────┘

📊 Analysis:
✅ Using index: idx_users_email
```

### Performance Comparison

```
📈 Performance Comparison:
Without index: 245.32ms
With index: 1.89ms
✨ 129.7x faster with optimization!
```

---

## 🎓 Next Steps

1. **Read the full README.md** for detailed explanations
2. **Experiment** with the queries in each example
3. **Try modifying** queries and see the impact
4. **Run EXPLAIN** on your own queries
5. **Apply learnings** to your real projects

---

**Ready to become a query optimization expert? Let's go! 🚀**
