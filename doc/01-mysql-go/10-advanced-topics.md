# 10. Advanced Topics - MySQL Go Project

## 📋 Overview

Tài liệu này cover các advanced topics trong MySQL Go project, bao gồm custom GORM scopes, complex queries, và advanced patterns.

## 🎯 Learning Objectives

Sau khi đọc tài liệu này, bạn sẽ:

- ✅ Hiểu advanced GORM features
- ✅ Biết cách viết complex queries
- ✅ Hiểu custom types và hooks
- ✅ Biết cách optimize advanced scenarios

## 📚 Prerequisites

- Đã đọc tất cả documents trước
- Advanced Go knowledge
- Deep understanding of GORM

## 🔧 Custom GORM Scopes

### Reusable Query Scopes

```go
// Scope for active users
func ActiveUsers(db *gorm.DB) *gorm.DB {
    return db.Where("is_active = ?", true)
}

// Scope for recent users
func RecentUsers(days int) func(db *gorm.DB) *gorm.DB {
    return func(db *gorm.DB) *gorm.DB {
        return db.Where("created_at > ?", time.Now().AddDate(0, 0, -days))
    }
}

// Usage
users, err := db.Scopes(ActiveUsers, RecentUsers(30)).Find(&users).Error
```

**Benefits**:
- Reusable query logic
- Cleaner code
- Easy to test

## 🔍 Complex Queries

### Window Functions

```go
// Get users with row numbers
var users []User
db.Raw(`
    SELECT 
        *,
        ROW_NUMBER() OVER (ORDER BY created_at DESC) as row_num
    FROM users
`).Scan(&users)
```

### CTEs (Common Table Expressions)

```go
// Complex query với CTE
var results []UserStats
db.Raw(`
    WITH user_stats AS (
        SELECT 
            u.id,
            u.email,
            COUNT(p.id) as post_count
        FROM users u
        LEFT JOIN posts p ON u.id = p.author_id
        GROUP BY u.id
    )
    SELECT * FROM user_stats
    WHERE post_count > 10
    ORDER BY post_count DESC
`).Scan(&results)
```

## 🎨 Custom Types

### Custom Scanner và Valuer

```go
import "database/sql/driver"

type JSONB map[string]interface{}

func (j JSONB) Value() (driver.Value, error) {
    return json.Marshal(j)
}

func (j *JSONB) Scan(value interface{}) error {
    if value == nil {
        *j = nil
        return nil
    }
    bytes, ok := value.([]byte)
    if !ok {
        return errors.New("failed to unmarshal JSONB")
    }
    return json.Unmarshal(bytes, j)
}

// Usage
type User struct {
    Metadata JSONB `gorm:"type:json"`
}
```

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - Basic concepts
- [05. Performance](05-performance.md) - Performance optimization
- [12. Best Practices](12-best-practices.md) - Best practices

## 📚 References

- [GORM Advanced](https://gorm.io/docs/advanced_query.html)
- [MySQL Window Functions](https://dev.mysql.com/doc/refman/8.0/en/window-functions.html)










