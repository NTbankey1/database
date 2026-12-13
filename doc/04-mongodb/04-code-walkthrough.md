# 04. Code Walkthrough - MongoDB Project

## 📋 Overview

Phân tích code của MongoDB project với Mongoose và TypeScript.

## 📁 Key Files

### User.ts - Mongoose Schema

```typescript
const userSchema = new Schema<IUser>({
    email: {
        type: String,
        required: [true, 'Email là bắt buộc'],
        unique: true,
        match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Email không hợp lệ'],
        index: true
    },
    // ...
});

// Virtual
userSchema.virtual('fullName').get(function() {
    return `${this.firstName} ${this.lastName}`;
});

// Indexes
userSchema.index({ email: 1, isActive: 1 });
userSchema.index({ firstName: 'text', lastName: 'text' });
```

**Mongoose Features**:
- Schema validation
- Virtuals
- Indexes
- Hooks

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Architecture
- [03. Concepts](03-concepts.md) - MongoDB concepts










