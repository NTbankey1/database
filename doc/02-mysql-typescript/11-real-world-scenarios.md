# 11. Real-World Scenarios - MySQL TypeScript Project

## 📋 Overview

Real-world scenarios với Prisma và TypeScript.

## 🛒 E-commerce Example

### Schema

```prisma
model Product {
  id    Int    @id @default(autoincrement())
  name  String
  price Float
  stock Int
}

model Order {
  id     Int         @id @default(autoincrement())
  items  OrderItem[]
  total  Float
  status String
}
```

### Service Implementation

```typescript
async createOrder(userId: number, items: OrderItemData[]) {
    return await prisma.$transaction(async (tx) => {
        // Create order
        const order = await tx.order.create({ data: { userId, total: 0 } });
        
        // Create items và update inventory
        for (const item of items) {
            await tx.orderItem.create({ data: { ...item, orderId: order.id } });
            await tx.product.update({
                where: { id: item.productId },
                data: { stock: { decrement: item.quantity } }
            });
        }
        
        return order;
    });
}
```

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Architecture patterns
- [12. Best Practices](12-best-practices.md) - Best practices










