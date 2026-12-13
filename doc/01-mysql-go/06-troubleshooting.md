# 06. Troubleshooting - MySQL Go Project

## 📋 Overview

Tài liệu này cung cấp troubleshooting guide cho các vấn đề thường gặp trong MySQL Go project, bao gồm symptoms, root causes, và solutions.

## 🎯 Learning Objectives

Sau khi đọc tài liệu này, bạn sẽ:

- ✅ Biết cách identify common issues
- ✅ Hiểu root causes của các problems
- ✅ Biết cách debug và fix issues
- ✅ Biết cách prevent issues

## 📚 Prerequisites

- Đã đọc các documents trước
- Kiến thức về Go và MySQL
- Experience với debugging

## 🔍 Common Issues

### 1. Connection Pool Exhaustion

**Symptoms**:
- Requests timeout
- "too many connections" error
- Slow response times
- High wait count in connection pool stats

**Root Causes**:
- MaxOpenConns quá thấp
- Connections không được release properly
- Long-running queries holding connections
- Connection leaks

**Solutions**:

```go
// Increase MaxOpenConns
sqlDB.SetMaxOpenConns(50)  // Increase from 25

// Check for connection leaks
stats := sqlDB.Stats()
if stats.WaitCount > 0 {
    logrus.Warnf("Connection pool exhausted: WaitCount=%d", stats.WaitCount)
}

// Ensure connections are released
defer rows.Close()  // Always close rows
defer tx.Rollback()  // Always handle transactions
```

**Prevention**:
- Monitor connection pool stats
- Set appropriate MaxOpenConns
- Always close database resources
- Use connection timeouts

### 2. N+1 Query Problem

**Symptoms**:
- Slow response times
- Many database queries for single request
- High database load

**Root Causes**:
- Loading related data in loops
- Not using Preload
- Missing JOIN queries

**Solutions**:

```go
// ❌ Bad: N+1 queries
posts, _ := postRepo.GetAll(0, 10)
for _, post := range posts {
    author, _ := userRepo.GetByID(post.AuthorID)  // N queries
}

// ✅ Good: Use Preload
posts, err := postRepo.GetAllWithAuthors(0, 10)
// GORM Preload loads all authors in single query
```

**Detection**:
- Enable GORM logging
- Count queries in logs
- Profile database queries

**Prevention**:
- Always use Preload for related data
- Review code for loops with database calls
- Use query analyzers

### 3. Transaction Deadlocks

**Symptoms**:
- "Deadlock found" errors
- Transactions fail randomly
- High retry rates

**Root Causes**:
- Multiple transactions accessing same rows
- Different lock order
- Long-running transactions

**Solutions**:

```go
// Retry on deadlock
func (r *postRepository) TransferPosts(fromUserID, toUserID uint) error {
    maxRetries := 3
    for i := 0; i < maxRetries; i++ {
        err := r.db.Transaction(func(tx *gorm.DB) error {
            // Transaction logic
            return tx.Model(&domain.Post{}).
                Where("author_id = ?", fromUserID).
                Update("author_id", toUserID).Error
        })
        
        if err == nil {
            return nil
        }
        
        // Check if deadlock error
        if strings.Contains(err.Error(), "Deadlock") && i < maxRetries-1 {
            time.Sleep(time.Millisecond * 100 * time.Duration(i+1))
            continue
        }
        
        return err
    }
    return errors.New("max retries exceeded")
}
```

**Prevention**:
- Keep transactions short
- Access tables in consistent order
- Use appropriate isolation levels
- Avoid long-running transactions

### 4. Migration Failures

**Symptoms**:
- "table already exists" errors
- "column already exists" errors
- Foreign key constraint errors

**Root Causes**:
- Migration order issues
- Manual schema changes
- Foreign key constraints

**Solutions**:

```go
// Ensure correct migration order
func Migrate() error {
    // Parent tables first
    if err := DB.AutoMigrate(&domain.User{}); err != nil {
        return err
    }
    // Child tables after
    if err := DB.AutoMigrate(&domain.Post{}); err != nil {
        return err
    }
    return nil
}

// Handle existing tables
func Migrate() error {
    // Check if tables exist
    if !DB.Migrator().HasTable(&domain.User{}) {
        if err := DB.AutoMigrate(&domain.User{}); err != nil {
            return err
        }
    }
    return nil
}
```

**Prevention**:
- Always migrate parent tables first
- Use migration tools for production
- Test migrations in staging first

### 5. GORM Query Errors

**Symptoms**:
- "record not found" errors
- Type conversion errors
- Invalid SQL generated

**Root Causes**:
- Missing records
- Type mismatches
- Incorrect GORM usage

**Solutions**:

```go
// Handle "record not found"
func (r *userRepository) GetByID(id uint) (*domain.User, error) {
    var user domain.User
    err := r.db.First(&user, id).Error
    if errors.Is(err, gorm.ErrRecordNotFound) {
        return nil, ErrUserNotFound
    }
    if err != nil {
        return nil, err
    }
    return &user, nil
}

// Check for errors before using result
user, err := userRepo.GetByID(userID)
if err != nil {
    // Handle error appropriately
    return err
}
// Use user safely
```

**Prevention**:
- Always check errors
- Use appropriate GORM methods
- Validate input before queries

## 🐛 Debugging Techniques

### 1. Enable GORM Logging

```go
// database/database.go
if cfg.Server.GinMode == "debug" {
    gormLogger = logger.Default.LogMode(logger.Info)
} else {
    gormLogger = logger.Default.LogMode(logger.Warn)  // Log errors and warnings
}
```

### 2. Query Logging

```go
// Log all queries
db := DB.Session(&gorm.Session{
    Logger: logger.Default.LogMode(logger.Info),
})
```

### 3. Connection Pool Monitoring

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

### 4. Error Logging

```go
if err != nil {
    logrus.WithError(err).
        WithField("user_id", userID).
        WithField("operation", "GetByID").
        Error("Failed to get user")
    return nil, err
}
```

## 🔧 Tools

### 1. MySQL Slow Query Log

```sql
-- Enable slow query log
SET GLOBAL slow_query_log = 'ON';
SET GLOBAL long_query_time = 1;

-- View slow queries
SELECT * FROM mysql.slow_log ORDER BY start_time DESC LIMIT 10;
```

### 2. Go Profiling

```go
import _ "net/http/pprof"

go func() {
    log.Println(http.ListenAndServe("localhost:6060", nil))
}()
```

### 3. Database Monitoring

- MySQL Workbench
- phpMyAdmin
- Prometheus + Grafana
- Custom monitoring scripts

## 📋 Troubleshooting Checklist

- [ ] Check connection pool stats
- [ ] Enable GORM logging
- [ ] Check for N+1 queries
- [ ] Review slow query log
- [ ] Check error logs
- [ ] Verify indexes exist
- [ ] Check transaction deadlocks
- [ ] Monitor memory usage
- [ ] Check CPU usage
- [ ] Review application logs

## 🔗 Related Documents

- [02. Dataflow](02-dataflow.md) - Luồng dữ liệu
- [05. Performance](05-performance.md) - Performance optimization
- [07. Security](07-security.md) - Security issues
- [08. Testing](08-testing.md) - Testing strategies

## 📚 References

- [MySQL Troubleshooting](https://dev.mysql.com/doc/refman/8.0/en/troubleshooting.html)
- [GORM Error Handling](https://gorm.io/docs/error_handling.html)
- [Go Error Handling](https://go.dev/blog/error-handling-and-go)










