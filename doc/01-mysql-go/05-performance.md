# 05. Performance - MySQL Go Project

## 📋 Overview

Tài liệu này phân tích performance của MySQL Go project, bao gồm benchmarks, profiling, query optimization, và các strategies để improve performance.

## 🎯 Learning Objectives

Sau khi đọc tài liệu này, bạn sẽ:

- ✅ Hiểu cách measure và analyze performance
- ✅ Biết cách optimize database queries
- ✅ Hiểu connection pooling và tuning
- ✅ Biết cách detect và fix N+1 problems
- ✅ Hiểu caching strategies

## 📚 Prerequisites

- Đã đọc [01. Architecture](01-architecture.md)
- Đã đọc [02. Dataflow](02-dataflow.md)
- Đã đọc [03. Concepts](03-concepts.md)
- Kiến thức về database performance

## 📊 Performance Metrics

### Key Metrics to Monitor

1. **Response Time**: Thời gian từ request đến response
2. **Throughput**: Số requests per second
3. **Database Query Time**: Thời gian execute queries
4. **Connection Pool Utilization**: Số connections đang sử dụng
5. **Memory Usage**: Memory consumption
6. **CPU Usage**: CPU utilization

## 🔍 Query Analysis

### EXPLAIN Queries

Sử dụng EXPLAIN để analyze query execution plan:

```sql
EXPLAIN SELECT * FROM users WHERE email = 'user@example.com';
```

**Key Columns**:
- `type`: Access type (ref = index lookup, ALL = full table scan)
- `key`: Index được sử dụng
- `rows`: Số rows được scan
- `Extra`: Additional information

### GORM Query Logging

Enable GORM logging để xem generated SQL:

```go
// database/database.go
if cfg.Server.GinMode == "debug" {
    gormLogger = logger.Default.LogMode(logger.Info)
}
```

### Slow Query Analysis

Monitor slow queries trong MySQL:

```sql
-- Enable slow query log
SET GLOBAL slow_query_log = 'ON';
SET GLOBAL long_query_time = 1;  -- Log queries > 1 second
```

## ⚡ Query Optimization

### 1. Use Indexes

**Before** (Full Table Scan):
```go
// No index on email
db.Where("email = ?", email).First(&user)
// MySQL scans all rows
```

**After** (Index Lookup):
```go
// Index on email
Email string `gorm:"uniqueIndex:idx_user_email"`
db.Where("email = ?", email).First(&user)
// MySQL uses index for fast lookup
```

**Performance Impact**: 
- Without index: O(n) - scans all rows
- With index: O(log n) - index lookup

### 2. Avoid N+1 Problem

**❌ Bad** (N+1 queries):
```go
posts, _ := postRepo.GetAll(0, 10)  // 1 query
for _, post := range posts {
    author, _ := userRepo.GetByID(post.AuthorID)  // N queries
}
// Total: 1 + N queries
```

**✅ Good** (2 queries):
```go
posts, err := postRepo.GetAllWithAuthors(0, 10)
// GORM Preload loads all authors in single query
// Total: 2 queries (1 for posts, 1 for authors)
```

**Performance Impact**:
- N+1: 1 + 10 = 11 queries (for 10 posts)
- With Preload: 2 queries
- **Improvement**: ~5x faster

### 3. Select Specific Fields

**❌ Bad** (Load all fields):
```go
db.Preload("Author").Find(&posts)
// Loads all Author fields including password, etc.
```

**✅ Good** (Select specific fields):
```go
db.Preload("Author", func(db *gorm.DB) *gorm.DB {
    return db.Select("id, username, first_name, last_name")
}).Find(&posts)
// Only loads needed fields
```

**Performance Impact**: 
- Reduces data transfer
- Faster serialization
- Lower memory usage

### 4. Pagination

Luôn sử dụng pagination cho large datasets:

```go
func (r *userRepository) GetAll(offset, limit int) ([]domain.User, error) {
    var users []domain.User
    err := r.db.Offset(offset).Limit(limit).Order("created_at DESC").Find(&users).Error
    return users, err
}
```

**Benefits**:
- Reduces memory usage
- Faster response time
- Better user experience

**Example**:
- Without pagination: Load 10,000 users = slow
- With pagination (limit 10): Load 10 users = fast

### 5. Batch Operations

**❌ Bad** (Multiple queries):
```go
for _, userID := range userIDs {
    db.Model(&User{}).Where("id = ?", userID).Update("is_active", true)
}
// N queries
```

**✅ Good** (Single query):
```go
db.Model(&User{}).Where("id IN ?", userIDs).Update("is_active", true)
// 1 query
```

**Performance Impact**:
- N queries → 1 query
- Significant improvement for large batches

## 🔌 Connection Pool Tuning

### Current Configuration

```go
sqlDB.SetMaxOpenConns(25)        // Maximum open connections
sqlDB.SetMaxIdleConns(5)         // Maximum idle connections
sqlDB.SetConnMaxLifetime(5 * time.Minute)  // Connection lifetime
```

### Tuning Guidelines

**MaxOpenConns**:
- Too low: Connection exhaustion, requests wait
- Too high: Database overload, resource waste
- **Recommendation**: `(max_connections / number_of_app_instances)`

**MaxIdleConns**:
- Too low: Frequent connection creation (expensive)
- Too high: Unnecessary memory usage
- **Recommendation**: `MaxOpenConns / 2` to `MaxOpenConns`

**ConnMaxLifetime**:
- Too low: Frequent reconnection
- Too high: Stale connections
- **Recommendation**: `5 minutes` to `30 minutes`

### Monitoring Connection Pool

```go
stats := sqlDB.Stats()
logrus.WithFields(logrus.Fields{
    "open_connections": stats.OpenConnections,
    "in_use":           stats.InUse,
    "idle":             stats.Idle,
    "wait_count":       stats.WaitCount,
    "wait_duration":    stats.WaitDuration,
}).Info("Connection pool stats")
```

**Key Metrics**:
- `WaitCount > 0`: Pool exhausted, increase MaxOpenConns
- `Idle > MaxIdleConns`: Connections not being reused
- `WaitDuration`: Time waiting for connections

## 📈 Profiling

### Go Profiling với pprof

Enable profiling:

```go
import _ "net/http/pprof"

go func() {
    log.Println(http.ListenAndServe("localhost:6060", nil))
}()
```

**Profiling Endpoints**:
- `http://localhost:6060/debug/pprof/` - Index
- `http://localhost:6060/debug/pprof/profile` - CPU profile
- `http://localhost:6060/debug/pprof/heap` - Memory profile

### Analyze Profile

```bash
go tool pprof http://localhost:6060/debug/pprof/profile
```

**Common Issues Found**:
- Memory leaks
- CPU bottlenecks
- Goroutine leaks
- Database connection leaks

## 🚀 Caching Strategies

### When to Cache

1. **Frequently accessed data**: User profiles, settings
2. **Expensive queries**: Aggregations, complex JOINs
3. **Static/semi-static data**: Categories, configurations

### Cache-Aside Pattern

```go
// Check cache first
user, err := cache.Get(userID)
if err == nil {
    return user, nil
}

// Cache miss - fetch from database
user, err := userRepo.GetByID(userID)
if err != nil {
    return nil, err
}

// Store in cache
cache.Set(userID, user, 5*time.Minute)
return user, nil
```

### Cache Invalidation

```go
// Update user
userRepo.Update(user)

// Invalidate cache
cache.Delete(userID)
```

## 📊 Benchmarks

### Example Benchmark Results

**Create User**:
- Without index: ~50ms
- With index: ~5ms
- **Improvement**: 10x faster

**Get User with Posts**:
- N+1 queries: ~200ms (10 posts)
- With Preload: ~20ms
- **Improvement**: 10x faster

**Get All Users**:
- Without pagination: ~500ms (1000 users)
- With pagination (limit 10): ~5ms
- **Improvement**: 100x faster

**Batch Update**:
- Individual updates: ~1000ms (100 users)
- Batch update: ~10ms
- **Improvement**: 100x faster

## 🔍 Performance Checklist

- [ ] Indexes trên frequently queried columns
- [ ] Avoid N+1 problems với Preload
- [ ] Use pagination cho large datasets
- [ ] Select specific fields thay vì SELECT *
- [ ] Batch operations thay vì loops
- [ ] Connection pool properly configured
- [ ] Monitor slow queries
- [ ] Use caching cho expensive operations
- [ ] Profile application regularly
- [ ] Optimize based on actual usage patterns

## 🔗 Related Documents

- [02. Dataflow](02-dataflow.md) - Luồng dữ liệu
- [03. Concepts](03-concepts.md) - Concepts chi tiết
- [06. Troubleshooting](06-troubleshooting.md) - Performance issues
- [10. Advanced Topics](10-advanced-topics.md) - Advanced optimization

## 📚 References

- [MySQL Performance Tuning](https://dev.mysql.com/doc/refman/8.0/en/optimization.html)
- [Go Profiling](https://golang.org/pkg/net/http/pprof/)
- [GORM Performance](https://gorm.io/docs/performance.html)










