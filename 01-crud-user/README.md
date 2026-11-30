# 🦀 Project 01: CRUD User - Foundation

**Mục tiêu học:** Hiểu sâu về foundation của Rust + PostgreSQL backend development.

---

## 📚 Learning Objectives

Sau khi hoàn thành project này, bạn sẽ hiểu sâu về:

### 🏗️ Architecture
- Layered architecture pattern (Routes → Services → Repositories)
- Dependency injection với Arc
- Separation of concerns
- Error handling architecture

### 🗄️ Database
- PostgreSQL schema design (UUID, indexes, constraints)
- Connection pooling
- SQL queries with type safety (sqlx)
- Migrations
- ACID properties

### 🦀 Rust
- Ownership & borrowing in backend context
- Arc<T> for shared state
- Async/await internals
- Result<T, E> error handling
- Traits & generics
- Type-driven development

---

## 📂 Project Structure

```
01-crud-user/
├── Cargo.toml                      # Dependencies
├── .env.example                    # Environment variables template
├── README.md                       # This file
├── ARCHITECTURE-REASONING.md       # Deep dive: Architecture patterns
├── DATABASE-REASONING.md           # Deep dive: Database design
├── RUST-REASONING.md               # Deep dive: Rust concepts
├── migrations/
│   └── 001_create_users.sql       # Database schema
└── src/
    ├── main.rs                    # Application entry point
    ├── config.rs                  # Configuration management
    ├── db/
    │   ├── mod.rs
    │   └── connection.rs          # Connection pool setup
    ├── models/
    │   ├── mod.rs
    │   └── user.rs                # User domain model & DTOs
    ├── repositories/
    │   ├── mod.rs
    │   └── user_repository.rs     # Data access layer
    ├── services/
    │   ├── mod.rs
    │   └── user_service.rs        # Business logic layer
    ├── routes/
    │   ├── mod.rs
    │   └── user_routes.rs         # HTTP handlers
    └── utils/
        ├── mod.rs
        └── error.rs               # Error types & handling
```

---

## 🚀 Quick Start

### Prerequisites

1. **Rust** (latest stable)
```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

2. **PostgreSQL** (14+)
```bash
# macOS
brew install postgresql@14
brew services start postgresql@14

# Ubuntu/Debian
sudo apt-get install postgresql-14
sudo systemctl start postgresql

# Docker (recommended for learning)
docker run --name postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:14
```

3. **sqlx-cli** (for migrations)
```bash
cargo install sqlx-cli --no-default-features --features postgres
```

### Setup

1. **Clone & navigate**
```bash
cd 01-crud-user
```

2. **Create .env file**
```bash
cp .env.example .env
```

3. **Edit .env** - update database credentials:
```
DATABASE_URL=postgres://username:password@localhost:5432/crud_user_db
SERVER_HOST=127.0.0.1
SERVER_PORT=3000
RUST_LOG=info,crud_user=debug,sqlx=warn
```

4. **Create database**
```bash
# Option 1: Using psql
createdb crud_user_db

# Option 2: Using SQL
psql -U postgres
CREATE DATABASE crud_user_db;
\q

# Option 3: Using sqlx-cli
sqlx database create
```

5. **Run migrations**
```bash
sqlx migrate run
```

6. **Build project**
```bash
cargo build
```

### Run

```bash
cargo run
```

Server starts on `http://127.0.0.1:3000`

---

## 📝 API Endpoints

### Create User
```bash
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123",
    "full_name": "John Doe"
  }'
```

Response (201 Created):
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "email": "user@example.com",
  "full_name": "John Doe",
  "created_at": "2024-01-15T10:30:00Z"
}
```

### Get User by ID
```bash
curl http://localhost:3000/users/550e8400-e29b-41d4-a716-446655440000
```

### List All Users
```bash
curl http://localhost:3000/users
```

### Update User
```bash
curl -X PUT http://localhost:3000/users/550e8400-e29b-41d4-a716-446655440000 \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newemail@example.com",
    "full_name": "Jane Doe"
  }'
```

### Delete User
```bash
curl -X DELETE http://localhost:3000/users/550e8400-e29b-41d4-a716-446655440000
```

---

## 🎯 Learning Path

**Recommended order:**

1. **Read Architecture Reasoning** (`ARCHITECTURE-REASONING.md`)
   - Hiểu tại sao tách layers
   - Dependency injection pattern
   - Error handling flow

2. **Read Database Reasoning** (`DATABASE-REASONING.md`)
   - Schema design rationale
   - Index strategies
   - Connection pooling
   - Transactions

3. **Read Rust Reasoning** (`RUST-REASONING.md`)
   - Ownership & borrowing
   - Arc<T> deep dive
   - Async/await internals
   - Type system patterns

4. **Study code từ bottom-up:**
   - `models/user.rs` - Domain models
   - `repositories/user_repository.rs` - Database layer
   - `services/user_service.rs` - Business logic
   - `routes/user_routes.rs` - HTTP layer
   - `main.rs` - Application setup

5. **Experiment:**
   - Modify schema (add fields)
   - Add validation rules
   - Implement pagination
   - Add caching layer

---

## 🔍 Deep Dive Exercises

### Exercise 1: Understanding Ownership
**Goal:** See ownership & borrowing in action

1. In `user_service.rs`, try removing `Arc` from repository:
```rust
// Change this:
repository: Arc<UserRepository>

// To this:
repository: UserRepository
```

2. Compile và xem error messages
3. Understand why Arc is needed

### Exercise 2: Database Optimization
**Goal:** Learn query optimization

1. Run EXPLAIN ANALYZE:
```sql
EXPLAIN ANALYZE
SELECT * FROM users WHERE email = 'user@example.com';
```

2. Remove unique index:
```sql
DROP INDEX users_email_key;
```

3. Run EXPLAIN again - compare performance

4. Restore index:
```sql
CREATE UNIQUE INDEX users_email_key ON users(email);
```

### Exercise 3: Error Handling
**Goal:** Trace error flow through layers

1. Cause a duplicate email error:
```bash
# Create same user twice
curl -X POST http://localhost:3000/users -d '{"email":"test@test.com","password":"pass123","full_name":"Test"}'
curl -X POST http://localhost:3000/users -d '{"email":"test@test.com","password":"pass123","full_name":"Test"}'
```

2. Trace error flow:
   - Repository detects unique violation
   - Converts to AppError::Conflict
   - Service propagates error
   - Handler converts to HTTP 409
   - Client receives JSON error

### Exercise 4: Add Pagination
**Goal:** Implement cursor-based pagination

1. Add to `user_repository.rs`:
```rust
pub async fn list_paginated(
    &self,
    limit: i64,
    cursor: Option<DateTime<Utc>>,
) -> Result<Vec<User>, AppError> {
    // Implement cursor-based pagination
    // WHERE created_at < cursor
    // ORDER BY created_at DESC
    // LIMIT limit
}
```

2. Update service và routes

3. Test with `?limit=10&cursor=2024-01-15T10:00:00Z`

### Exercise 5: Add Soft Delete
**Goal:** Implement soft delete pattern

1. Add migration:
```sql
ALTER TABLE users ADD COLUMN deleted_at TIMESTAMPTZ;
CREATE INDEX idx_users_deleted_at ON users(deleted_at);
```

2. Update delete method:
```rust
pub async fn delete(&self, id: Uuid) -> Result<(), AppError> {
    sqlx::query!(
        "UPDATE users SET deleted_at = NOW() WHERE id = $1",
        id
    )
    .execute(&self.pool)
    .await?;
    Ok(())
}
```

3. Update all queries to filter `WHERE deleted_at IS NULL`

---

## 🧪 Testing

```bash
# Run all tests
cargo test

# Run with database (requires TEST_DATABASE_URL)
cargo test -- --ignored

# Run with logs
RUST_LOG=debug cargo test
```

---

## 🐛 Debugging Tips

### View SQL Queries
```bash
RUST_LOG=sqlx=debug cargo run
```

### Database Connection Issues
```bash
# Test connection
psql $DATABASE_URL

# Check running instances
ps aux | grep postgres

# Docker postgres logs
docker logs postgres
```

### Port Already in Use
```bash
# Find process using port 3000
lsof -i :3000

# Kill process
kill -9 <PID>

# Or change port in .env
SERVER_PORT=3001
```

---

## 📖 Key Concepts Explained

### Layered Architecture
```
Request → Routes (HTTP) → Services (Business Logic) → Repositories (Data Access) → Database
        ← Response    ← Result         ← Result              ← Rows
```

**Why?**
- Separation of concerns
- Testable (each layer independently)
- Maintainable (changes isolated)
- Reusable (services usable from CLI, jobs, etc.)

### Arc<T> (Atomic Reference Counted)
```rust
let pool = Arc::new(PgPool::connect(...).await?);

let repo1 = UserRepository::new(pool.clone());  // Clone Arc (cheap)
let repo2 = ProductRepository::new(pool.clone());  // Share same pool

// Both repos use SAME pool instance
```

**Why Arc?**
- Share ownership across async tasks/threads
- `Arc::clone()` cheap (just increment counter)
- Thread-safe (atomic operations)

### Type-Safe SQL (sqlx)
```rust
let user = sqlx::query_as!(
    User,
    "SELECT id, email FROM users WHERE id = $1",
    id
)
.fetch_one(&pool)
.await?;
```

**Compile-time checks:**
- Table exists?
- Columns exist?
- Types match?
- SQL syntax correct?

---

## 🚀 Next Steps

After mastering this project:

1. **Project 02: Todo App** - State management, filtering, enums
2. **Project 03: Blog Engine** - Relationships, joins, N+1 problem
3. **Project 04: Login + JWT** - Authentication, security
4. **Advanced topics:**
   - Transactions (ACID)
   - Query optimization
   - Caching
   - Real-time (LISTEN/NOTIFY)

---

## 📚 Additional Resources

- [ARCHITECTURE-REASONING.md](./ARCHITECTURE-REASONING.md) - Deep dive vào kiến trúc
- [DATABASE-REASONING.md](./DATABASE-REASONING.md) - Deep dive vào database
- [RUST-REASONING.md](./RUST-REASONING.md) - Deep dive vào Rust concepts

---

## ❓ FAQ

**Q: Vì sao dùng UUID thay vì auto-increment ID?**  
A: Security (không đoán được), distributed systems (không conflict), idempotency

**Q: Connection pool size nên bao nhiêu?**  
A: Depends on: số instances, PostgreSQL max_connections. Formula: (max_connections - reserved) / instances

**Q: Tại sao cần Arc wrapper cho repository?**  
A: Share repository across async tasks (Axum handlers run concurrently)

**Q: Vì sao ở validate cả application lẫn database?**  
A: Defense in depth - application cho UX tốt, database là last line of defense

---

**Happy learning! 🎉**

Nếu có questions, đọc reasoning documents hoặc experiment với code!
