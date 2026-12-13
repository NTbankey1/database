# 11. Real-World Scenarios - MySQL Go Project

## 📋 Overview

Tài liệu này cung cấp real-world scenarios và use cases với code examples chi tiết.

## 🎯 Learning Objectives

Sau khi đọc tài liệu này, bạn sẽ:

- ✅ Hiểu cách apply patterns vào real projects
- ✅ Biết cách design schemas cho different use cases
- ✅ Hiểu performance considerations
- ✅ Có thể implement similar features

## 📚 Prerequisites

- Đã đọc tất cả documents trước
- Understanding of business requirements

## 🛒 Scenario 1: E-commerce Platform

### Requirements

- Products với categories
- Orders với order items
- User authentication
- Inventory management

### Schema Design

```go
type Product struct {
    ID          uint      `gorm:"primaryKey"`
    Name        string    `gorm:"not null"`
    Description string    `gorm:"type:text"`
    Price       float64   `gorm:"not null"`
    Stock       int       `gorm:"default:0"`
    CategoryID  uint      `gorm:"index"`
    Category    Category  `gorm:"foreignKey:CategoryID"`
    CreatedAt   time.Time
}

type Order struct {
    ID        uint        `gorm:"primaryKey"`
    UserID    uint        `gorm:"index"`
    User      User        `gorm:"foreignKey:UserID"`
    Items     []OrderItem `gorm:"foreignKey:OrderID"`
    Total     float64
    Status    string      `gorm:"index"`
    CreatedAt time.Time
}

type OrderItem struct {
    ID        uint    `gorm:"primaryKey"`
    OrderID   uint    `gorm:"index"`
    ProductID uint    `gorm:"index"`
    Product   Product `gorm:"foreignKey:ProductID"`
    Quantity  int
    Price     float64
}
```

### Implementation Example

```go
func (u *orderUsecase) CreateOrder(userID uint, items []OrderItemRequest) (*domain.Order, error) {
    var total float64
    var orderItems []domain.OrderItem
    
    // Validate và calculate total
    for _, item := range items {
        product, err := u.productRepo.GetByID(item.ProductID)
        if err != nil {
            return nil, errors.New("product not found")
        }
        
        if product.Stock < item.Quantity {
            return nil, errors.New("insufficient stock")
        }
        
        orderItems = append(orderItems, domain.OrderItem{
            ProductID: item.ProductID,
            Quantity:  item.Quantity,
            Price:     product.Price,
        })
        
        total += product.Price * float64(item.Quantity)
    }
    
    // Create order với transaction
    var order *domain.Order
    err := u.orderRepo.DB().Transaction(func(tx *gorm.DB) error {
        // Create order
        order = &domain.Order{
            UserID: userID,
            Total:  total,
            Status: "pending",
            Items:  orderItems,
        }
        if err := tx.Create(order).Error; err != nil {
            return err
        }
        
        // Update inventory
        for _, item := range orderItems {
            if err := tx.Model(&domain.Product{}).
                Where("id = ?", item.ProductID).
                Update("stock", gorm.Expr("stock - ?", item.Quantity)).Error; err != nil {
                return err
            }
        }
        
        return nil
    })
    
    return order, err
}
```

## 📝 Scenario 2: Blog Platform

### Requirements

- Posts với tags
- Comments với nested replies
- User profiles
- Search functionality

### Schema Design

```go
type Post struct {
    ID        uint      `gorm:"primaryKey"`
    Title     string    `gorm:"not null;index"`
    Content   string    `gorm:"type:text"`
    AuthorID  uint      `gorm:"index"`
    Author    User      `gorm:"foreignKey:AuthorID"`
    Tags      []Tag     `gorm:"many2many:post_tags;"`
    Comments  []Comment `gorm:"foreignKey:PostID"`
    Published bool      `gorm:"index"`
    CreatedAt time.Time `gorm:"index"`
}

type Comment struct {
    ID        uint      `gorm:"primaryKey"`
    PostID    uint      `gorm:"index"`
    UserID    uint      `gorm:"index"`
    Content   string    `gorm:"type:text"`
    ParentID  *uint     `gorm:"index"` // For nested comments
    Parent    *Comment  `gorm:"foreignKey:ParentID"`
    Replies   []Comment `gorm:"foreignKey:ParentID"`
    CreatedAt time.Time
}
```

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Architecture patterns
- [03. Concepts](03-concepts.md) - Concepts
- [12. Best Practices](12-best-practices.md) - Best practices

## 📚 References

- [GORM Relationships](https://gorm.io/docs/belongs_to.html)
- [Database Design Patterns](https://www.postgresql.org/docs/current/ddl-partitioning.html)










