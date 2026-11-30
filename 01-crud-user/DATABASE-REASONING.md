# 🗄️ Database Reasoning - CRUD User Project

> **Dự án:** 01-crud-user  
> **Mục tiêu:** Hiểu sâu về database design, indexing, và optimization với PostgreSQL

---

## 📚 Table of Contents

1. [Schema Design](#1-schema-design)
2. [Data Types Deep Dive](#2-data-types-deep-dive)
3. [Indexes Strategy](#3-indexes-strategy)
4. [Constraints & Validation](#4-constraints--validation)
5. [Query Optimization](#5-query-optimization)
6. [Connection Pooling](#6-connection-pooling)
7. [Transactions](#7-transactions)
8. [Migrations](#8-migrations)
9. [N+1 Query Problem](#9-n1-query-problem)
10. [Performance Considerations](#10-performance-considerations)

---

## 1. Schema Design

### 1.1. Users Table Schema

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 1.2. Tại Sao Thiết Kế Như Vậy?

#### **1.2.1. Primary Key: UUID vs SERIAL**

**Option 1: UUID (chúng ta chọn)**
```sql
id UUID PRIMARY KEY DEFAULT gen_random_uuid()
```

**Option 2: SERIAL / BIGSERIAL**
```sql
id BIGSERIAL PRIMARY KEY
```

| Aspect | UUID | SERIAL |
|--------|------|--------|
| **Type** | 128-bit (36 chars) | 64-bit integer |
| **Size** | 16 bytes | 8 bytes |
| **Uniqueness** | Globally unique | Unique per table |
| **Performance** | Slightly slower inserts | Faster inserts |
| **Index size** | Larger | Smaller |
| **Distributed systems** | ✅ Perfect | ❌ Conflicts possible |
| **URL friendly** | ✅ Non-guessable | ❌ Predictable |
| **Security** | ✅ Hide total users | ❌ Reveal total users |

**Vì sao chọn UUID?**

1. **Security:** SERIAL predictable
```
https://api.com/users/1      ← Có thể đoán được
https://api.com/users/2      ← Biết tổng số users
https://api.com/users/1000   ← Có 1000 users

https://api.com/users/550e8400-e29b-41d4-a716-446655440000  ← Không đoán được
```

2. **Distributed Systems:** SERIAL conflict khi merge databases
```sql
-- Database 1
INSERT INTO users (id, email) VALUES (1, 'user1@a.com');
INSERT INTO users (id, email) VALUES (2, 'user2@a.com');

-- Database 2
INSERT INTO users (id, email) VALUES (1, 'user1@b.com');  ← CONFLICT!
INSERT INTO users (id, email) VALUES (2, 'user2@b.com');  ← CONFLICT!

-- Với UUID: Không bao giờ conflict
```

3. **Client-side Generation:** Có thể tạo UUID ở client
```rust
// Client tạo UUID trước khi gửi request
let id = Uuid::new_v4();
let user = CreateUserDto { id, email, ... };

// Request có thể idempotent
POST /users { "id": "550e8400-...", "email": "..." }
POST /users { "id": "550e8400-...", "email": "..." }  ← Same ID = same user
```

**Trade-off:**
- ✅ Security, distribution, idempotency
- ❌ 2x size, slightly slower
- **Decision:** UUID worth it for most projects

#### **1.2.2. Email: VARCHAR(255) UNIQUE**

```sql
email VARCHAR(255) NOT NULL UNIQUE
```

**Vì sao VARCHAR(255)?**
- Email standard max length: 254 characters (RFC 5321)
- VARCHAR = variable length (chỉ dùng space cần thiết)
- VARCHAR(255) vs TEXT: performance tương đương, nhưng enforce limit = good practice

**Vì sao UNIQUE?**
```sql
email VARCHAR(255) NOT NULL UNIQUE
```

**Tạo unique constraint:**
```sql
-- PostgreSQL tự động tạo unique index khi có UNIQUE constraint
CONSTRAINT users_email_key UNIQUE (email)

-- Equivalent to:
CREATE UNIQUE INDEX users_email_key ON users (email);
```

**Impact:**
```sql
-- ✅ Insert user 1
INSERT INTO users (email) VALUES ('user@example.com');  -- OK

-- ❌ Insert user 2 with same email
INSERT INTO users (email) VALUES ('user@example.com');  -- ERROR: duplicate key

-- PostgreSQL error:
-- ERROR:  duplicate key value violates unique constraint "users_email_key"
-- DETAIL:  Key (email)=(user@example.com) already exists.
```

**Case sensitivity:**
```sql
-- PostgreSQL: email = case-sensitive
INSERT INTO users (email) VALUES ('User@Example.com');  -- OK (khác với user@example.com)

-- ✅ Best practice: Normalize to lowercase
INSERT INTO users (email) VALUES (LOWER('User@Example.com'));  -- user@example.com
```

**Rust side:**
```rust
impl UserService {
    pub async fn create_user(&self, mut dto: CreateUserDto) -> Result<User, AppError> {
        // Normalize email
        dto.email = dto.email.to_lowercase();
        
        // Check unique (optional - database sẽ check anyway)
        if self.repository.find_by_email(&dto.email).await?.is_some() {
            return Err(AppError::Conflict("Email already exists".into()));
        }
        
        // ...
    }
}
```

#### **1.2.3. Password: VARCHAR(255) NOT NULL**

```sql
password_hash VARCHAR(255) NOT NULL
```

**Vì sao không lưu plain text password?**
```sql
-- ❌ NEVER DO THIS
password VARCHAR(255) NOT NULL  -- Plain text = security disaster!

-- ✅ ALWAYS hash
password_hash VARCHAR(255) NOT NULL
```

**Hash algorithms:**

| Algorithm | Hash Length | Security | Speed |
|-----------|-------------|----------|-------|
| **Argon2id** | ~97 chars | ✅ Best (2015 winner) | Medium |
| **bcrypt** | 60 chars | ✅ Good | Slow (good!) |
| **scrypt** | Variable | ✅ Good | Slow |
| **PBKDF2** | Variable | ⚠️ OK | Medium |
| **SHA256** | 64 chars | ❌ BAD (too fast) | Fast (bad!) |
| **MD5** | 32 chars | ❌ TERRIBLE | Fast |

**Argon2 example:**
```rust
use argon2::{Argon2, PasswordHash, PasswordHasher, PasswordVerifier};
use argon2::password_hash::{rand_core::OsRng, SaltString};

// Hash password
fn hash_password(password: &str) -> Result<String, Error> {
    let salt = SaltString::generate(&mut OsRng);
    let argon2 = Argon2::default();
    
    let hash = argon2
        .hash_password(password.as_bytes(), &salt)?
        .to_string();
    
    // Result: "$argon2id$v=19$m=19456,t=2,p=1$..."
    // Length: ~97 characters
    Ok(hash)
}

// Verify password
fn verify_password(password: &str, hash: &str) -> Result<bool, Error> {
    let parsed_hash = PasswordHash::new(hash)?;
    Ok(Argon2::default()
        .verify_password(password.as_bytes(), &parsed_hash)
        .is_ok())
}
```

**Vì sao VARCHAR(255)?**
- Argon2: ~97 chars
- bcrypt: 60 chars
- Buffer room cho future algorithms: 255 chars

#### **1.2.4. Timestamps: TIMESTAMPTZ**

```sql
created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
```

**TIMESTAMPTZ vs TIMESTAMP:**

| Feature | TIMESTAMPTZ | TIMESTAMP |
|---------|-------------|-----------|
| **Timezone** | ✅ Stores UTC, converts timezone | ❌ No timezone |
| **Storage** | 8 bytes | 8 bytes |
| **Comparison** | Timezone-aware | Literal comparison |
| **Best practice** | ✅ Use this | ❌ Avoid |

**Example:**
```sql
-- User in Vietnam (UTC+7) creates account at 2PM local time

-- TIMESTAMPTZ (GOOD)
INSERT INTO users (created_at) VALUES (NOW());
-- Stores: 2024-01-15 07:00:00+00 (UTC)
-- Display in Vietnam: 2024-01-15 14:00:00+07
-- Display in US: 2024-01-15 02:00:00-05

-- TIMESTAMP (BAD)
INSERT INTO users (created_at) VALUES (NOW());
-- Stores: 2024-01-15 14:00:00 (no timezone!)
-- Ambiguous - 14:00 ở đâu? Vietnam? US?
```

**Rust mapping:**
```rust
use chrono::{DateTime, Utc};

pub struct User {
    pub id: Uuid,
    pub created_at: DateTime<Utc>,  // ← Maps to TIMESTAMPTZ
    pub updated_at: DateTime<Utc>,
}

// sqlx automatically converts TIMESTAMPTZ ↔ DateTime<Utc>
```

**DEFAULT NOW():**
```sql
created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
```

**Options:**

1. **Database default (current):**
```sql
-- Pro: Database handles it
-- Con: Must remember for manual inserts
INSERT INTO users (email, password_hash, full_name)
VALUES ('user@example.com', 'hash', 'John');
-- created_at auto-set by database
```

2. **Application default:**
```rust
// Pro: Explicit control
// Con: Application must provide
let user = User {
    id: Uuid::new_v4(),
    created_at: Utc::now(),
    updated_at: Utc::now(),
    // ...
};

sqlx::query!(
    "INSERT INTO users (id, created_at, updated_at, ...) VALUES ($1, $2, $3, ...)",
    user.id,
    user.created_at,
    user.updated_at,
)
```

**Best practice: Database default** (fewer bugs, less code)

---

## 2. Data Types Deep Dive

### 2.1. Integer Types

| Type | Size | Range |
|------|------|-------|
| SMALLINT | 2 bytes | -32,768 to 32,767 |
| INTEGER | 4 bytes | -2B to 2B |
| BIGINT | 8 bytes | -9 quintillion to 9 quintillion |

**When to use:**
- SMALLINT: Enum values, small counts (age, rating 1-5)
- INTEGER: Default for IDs (if using SERIAL)
- BIGINT: Large counts (views, likes), SERIAL for big tables

### 2.2. String Types

| Type | Description | Max Size | Use Case |
|------|-------------|----------|----------|
| CHAR(n) | Fixed length, padded | 255 chars | Short fixed codes (country='US') |
| VARCHAR(n) | Variable, limit | 1GB (practical: 1000) | Email, name, short text |
| TEXT | Variable, unlimited | 1GB | Long text, descriptions |

**Performance:**
```sql
-- VARCHAR(255) vs TEXT: Nearly identical performance
-- Choose based on semantic meaning:

email VARCHAR(255)     -- Max 255, enforced
bio TEXT               -- No limit, long text
```

### 2.3. UUID Type

```sql
-- PostgreSQL native UUID
id UUID PRIMARY KEY

-- Storage: 16 bytes (vs 36 chars string)
-- Performance: Faster than VARCHAR(36)
```

**UUID versions:**
- **v4 (random):** Most common, `Uuid::new_v4()`
- **v1 (time-based):** Sortable, but reveals MAC address
- **v7 (time-ordered):** New, sortable + random

```rust
use uuid::Uuid;

// v4: Random
let id = Uuid::new_v4();  // 550e8400-e29b-41d4-a716-446655440000

// v7: Time-ordered (better for indexes)
let id = Uuid::now_v7();  // ← Có thể sort by time
```

---

## 3. Indexes Strategy

### 3.1. Tự Động Indexes

PostgreSQL tự động tạo indexes cho:

1. **PRIMARY KEY:**
```sql
id UUID PRIMARY KEY
-- Auto creates: UNIQUE INDEX users_pkey ON users (id)
```

2. **UNIQUE constraint:**
```sql
email VARCHAR(255) UNIQUE
-- Auto creates: UNIQUE INDEX users_email_key ON users (email)
```

### 3.2. Index Types

#### **B-Tree Index (Default)**

```sql
CREATE INDEX idx_users_email ON users (email);
-- Type: B-tree (default)
```

**Best for:**
- ✅ Equality: `WHERE email = 'user@example.com'`
- ✅ Range queries: `WHERE created_at > '2024-01-01'`
- ✅ Sorting: `ORDER BY created_at`
- ✅ Pattern with prefix: `WHERE email LIKE 'user%'`

**Not good for:**
- ❌ Pattern without prefix: `WHERE email LIKE '%@example.com'`

#### **Hash Index**

```sql
CREATE INDEX idx_users_email_hash ON users USING HASH (email);
```

**Best for:**
- ✅ Equality only: `WHERE email = 'user@example.com'`

**Trade-offs:**
- ✅ Faster equality
- ❌ No range queries
- ❌ No sorting
- **Decision:** B-tree usually better

#### **GIN Index (Generalized Inverted Index)**

```sql
-- For JSONB, arrays, full-text search
CREATE INDEX idx_users_metadata ON users USING GIN (metadata);
```

**Use case:**
```sql
-- User table with metadata
ALTER TABLE users ADD COLUMN metadata JSONB;

-- Query
SELECT * FROM users WHERE metadata @> '{"premium": true}';
-- Without GIN: Full table scan
-- With GIN: Index lookup
```

### 3.3. When to Add Indexes?

**✅ Add index if:**
1. Column used in WHERE frequently
2. Column used in JOIN
3. Column used in ORDER BY
4. Unique constraint needed

**❌ Don't add index if:**
1. Table is small (< 1000 rows)
2. Column rarely queried
3. Column has low cardinality (true/false, enum with 2-3 values)
4. Write-heavy table (indexes slow down INSERT/UPDATE)

**Our users table:**
```sql
-- Auto indexes (from PRIMARY KEY, UNIQUE)
users_pkey: (id)           ← Primary key lookup
users_email_key: (email)   ← Login, email lookup

-- Consider adding:
CREATE INDEX idx_users_created_at ON users (created_at);
-- If frequently: ORDER BY created_at, WHERE created_at > ...

-- Don't add:
-- No index on full_name (rarely queried alone)
-- No index on password_hash (never queried)
```

### 3.4. Index Size & Performance

**Check index size:**
```sql
SELECT
    tablename,
    indexname,
    pg_size_pretty(pg_relation_size(indexrelid)) AS index_size
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
ORDER BY pg_relation_size(indexrelid) DESC;
```

**Query performance with EXPLAIN:**
```sql
-- Without index
EXPLAIN ANALYZE
SELECT * FROM users WHERE email = 'user@example.com';
-- Seq Scan on users  (cost=0.00..25.88 rows=1)
-- Planning Time: 0.123 ms
-- Execution Time: 1.234 ms

-- With index
EXPLAIN ANALYZE
SELECT * FROM users WHERE email = 'user@example.com';
-- Index Scan using users_email_key on users  (cost=0.28..8.29 rows=1)
-- Planning Time: 0.089 ms
-- Execution Time: 0.045 ms  ← 27x faster!
```

---

## 4. Constraints & Validation

### 4.1. Types of Constraints

#### **PRIMARY KEY**
```sql
id UUID PRIMARY KEY
-- Enforces: NOT NULL + UNIQUE
```

#### **UNIQUE**
```sql
email VARCHAR(255) UNIQUE
-- Enforces: Unique values (NULL allowed multiple times)
```

#### **NOT NULL**
```sql
email VARCHAR(255) NOT NULL
-- Enforces: Value must be provided
```

#### **CHECK**
```sql
-- Example: Age constraint
ALTER TABLE users ADD COLUMN age INTEGER CHECK (age >= 18 AND age <= 120);

-- Insert validation
INSERT INTO users (age) VALUES (17);  -- ERROR: violates check constraint
INSERT INTO users (age) VALUES (130); -- ERROR: violates check constraint
INSERT INTO users (age) VALUES (25);  -- OK
```

#### **FOREIGN KEY**
```sql
-- Example: User posts (will see in blog-engine project)
CREATE TABLE posts (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL
);

-- ON DELETE CASCADE: Xóa user → xóa tất cả posts
-- ON DELETE SET NULL: Xóa user → posts.user_id = NULL
-- ON DELETE RESTRICT: Không cho xóa user nếu còn posts
```

### 4.2. Database vs Application Validation

**2-layer validation:**

```rust
// Layer 1: Application validation (user-friendly)
#[derive(Deserialize, Validate)]
pub struct CreateUserDto {
    #[validate(email(message = "Invalid email format"))]
    pub email: String,
    
    #[validate(length(min = 8, message = "Password must be at least 8 characters"))]
    pub password: String,
}

async fn create_user(Json(dto): Json<CreateUserDto>) -> Result<...> {
    // Validate first
    dto.validate()
        .map_err(|e| AppError::ValidationError(e.to_string()))?;
    
    // Then insert
    service.create_user(dto).await?;
}
```

```sql
-- Layer 2: Database constraints (last defense)
CREATE TABLE users (
    email VARCHAR(255) NOT NULL UNIQUE,  -- ← Constraint
    password_hash VARCHAR(255) NOT NULL
);

-- Even if application validation bypassed, database protects data
```

**Why both?**
- ✅ Application: User-friendly error messages
- ✅ Database: Data integrity even from direct SQL
- ✅ Defense in depth

---

## 5. Query Optimization

### 5.1. Query Types & Performance

#### **SELECT by ID (Primary Key)**
```sql
SELECT * FROM users WHERE id = '550e8400-e29b-41d4-a716-446655440000';
-- Performance: O(log n) - index seek
-- EXPLAIN: Index Scan using users_pkey
```

#### **SELECT by Email (Unique Index)**
```sql
SELECT * FROM users WHERE email = 'user@example.com';
-- Performance: O(log n) - index seek
-- EXPLAIN: Index Scan using users_email_key
```

#### **SELECT all (Full Table Scan)**
```sql
SELECT * FROM users;
-- Performance: O(n) - sequential scan
-- EXPLAIN: Seq Scan on users
-- OK for small tables, problematic for > 10,000 rows
```

#### **SELECT with ORDER BY**
```sql
-- Without index on created_at
SELECT * FROM users ORDER BY created_at DESC LIMIT 10;
-- Performance: O(n log n) - sort all rows, then limit
-- EXPLAIN: Sort → Seq Scan

-- With index on created_at
CREATE INDEX idx_users_created_at ON users (created_at DESC);
SELECT * FROM users ORDER BY created_at DESC LIMIT 10;
-- Performance: O(log n) - index scan, no sort needed
-- EXPLAIN: Index Scan Backward using idx_users_created_at
```

### 5.2. Using EXPLAIN ANALYZE

```sql
EXPLAIN ANALYZE
SELECT * FROM users WHERE email = 'user@example.com';
```

**Output:**
```
Index Scan using users_email_key on users  (cost=0.28..8.29 rows=1 width=120) (actual time=0.013..0.014 rows=1 loops=1)
  Index Cond: ((email)::text = 'user@example.com'::text)
Planning Time: 0.089 ms
Execution Time: 0.045 ms
```

**Key metrics:**
- **cost:** Estimated cost (planning)
- **rows:** Estimated rows
- **actual time:** Real time (milliseconds)
- **Index Cond:** Condition used for index

### 5.3. Pagination Best Practices

#### **❌ Offset-based (BAD for large offsets)**
```sql
-- Page 1
SELECT * FROM users ORDER BY created_at LIMIT 10 OFFSET 0;

-- Page 1000
SELECT * FROM users ORDER BY created_at LIMIT 10 OFFSET 9990;
-- Problem: Database must scan 10,000 rows, return 10
-- Performance degrades with page number
```

#### **✅ Cursor-based (GOOD)**
```sql
-- Page 1
SELECT * FROM users ORDER BY created_at LIMIT 10;
-- Returns last created_at: 2024-01-15 10:00:00

-- Page 2
SELECT * FROM users
WHERE created_at < '2024-01-15 10:00:00'
ORDER BY created_at DESC
LIMIT 10;
-- Performance: O(log n) - index seek, no scanning
-- Fast regardless of page number
```

**Rust implementation:**
```rust
pub struct PaginationParams {
    pub cursor: Option<DateTime<Utc>>,  // Last created_at from previous page
    pub limit: i64,
}

impl UserRepository {
    pub async fn list_paginated(
        &self,
        params: PaginationParams,
    ) -> Result<Vec<User>, AppError> {
        let limit = params.limit.min(100);  // Max 100 per page
        
        let users = match params.cursor {
            Some(cursor) => {
                // Cursor-based
                sqlx::query_as!(
                    User,
                    "SELECT * FROM users WHERE created_at < $1 ORDER BY created_at DESC LIMIT $2",
                    cursor,
                    limit
                )
                .fetch_all(&self.pool)
                .await?
            }
            None => {
                // First page
                sqlx::query_as!(
                    User,
                    "SELECT * FROM users ORDER BY created_at DESC LIMIT $1",
                    limit
                )
                .fetch_all(&self.pool)
                .await?
            }
        };
        
        Ok(users)
    }
}
```

---

## 6. Connection Pooling

### 6.1. Vì Sao Cần Connection Pool?

**❌ Without pool: Create connection mỗi request**
```rust
// BAD
async fn get_user(id: Uuid) -> Result<User> {
    // 1. Connect to database (SLOW: ~50-100ms)
    let conn = PgConnection::connect("postgres://...").await?;
    
    // 2. Query (FAST: ~1-5ms)
    let user = sqlx::query_as!(User, "SELECT * FROM users WHERE id = $1", id)
        .fetch_one(&conn)
        .await?;
    
    // 3. Close connection
    conn.close().await?;
    
    Ok(user)
}

// Problem: 95% time spent connecting!
```

**✅ With pool: Reuse connections**
```rust
// GOOD
async fn get_user(pool: &PgPool, id: Uuid) -> Result<User> {
    // 1. Get connection from pool (FAST: ~0.1ms)
    // Pool reuses existing idle connection
    
    // 2. Query (FAST: ~1-5ms)
    let user = sqlx::query_as!(User, "SELECT * FROM users WHERE id = $1", id)
        .fetch_one(pool)
        .await?;
    
    // 3. Return connection to pool (automatic)
    
    Ok(user)
}

// Total time: ~1-5ms (20x faster!)
```

### 6.2. Pool Configuration

```rust
use sqlx::postgres::PgPoolOptions;

let pool = PgPoolOptions::new()
    .max_connections(20)        // ← Max connections
    .min_connections(5)         // ← Min idle connections
    .acquire_timeout(Duration::from_secs(30))  // ← Timeout waiting for connection
    .idle_timeout(Duration::from_secs(600))    // ← Close idle after 10 min
    .connect(&config.database_url)
    .await?;
```

**Configuration guide:**

| Setting | Recommended | Explanation |
|---------|------------|-------------|
| **max_connections** | 20-50 | PostgreSQL default: 100 total connections |
| **min_connections** | 5-10 | Keep warm connections ready |
| **acquire_timeout** | 30s | Time to wait for available connection |
| **idle_timeout** | 10 min | Close idle connections to free resources |

**Calculate max_connections:**
```
Total PostgreSQL connections: 100
- Reserved for admin: 3
- Per application instance: (100 - 3) / num_instances

Example:
- 2 app instances
- Max per instance: (100 - 3) / 2 = 48
- Set max_connections: 40 (buffer)
```

### 6.3. Pool Internals

```
PgPool
├── Connection 1: ACTIVE (query running)
├── Connection 2: IDLE (available)
├── Connection 3: IDLE (available)
├── Connection 4: ACTIVE (query running)
└── Connection 5: IDLE (available)

Request comes in:
1. Check for idle connection → Use Connection 2
2. No idle connections? → Wait (up to acquire_timeout)
3. Still no connection? → Return error

Query finishes:
1. Return connection to pool (mark IDLE)
2. Notify waiting requests
```

---

## 7. Transactions

### 7.1. ACID Properties

| Property | Meaning | Example |
|----------|---------|---------|
| **Atomicity** | All or nothing | Transfer $100: Both debit AND credit or neither |
| **Consistency** | Valid state → valid state | Total money before = total money after |
| **Isolation** | Concurrent transactions don't interfere | Transfer 1 doesn't see half-done transfer 2 |
| **Durability** | Committed = permanent | After commit, data survives crash |

### 7.2. Transaction Example

```rust
impl UserService {
    pub async fn create_user_with_profile(
        &self,
        user_dto: CreateUserDto,
        profile_dto: CreateProfileDto,
    ) -> Result<(User, Profile), AppError> {
        // Begin transaction
        let mut tx = self.pool.begin().await?;
        
        // 1. Create user
        let user = sqlx::query_as!(
            User,
            "INSERT INTO users (...) VALUES (...) RETURNING *",
            // ...
        )
        .fetch_one(&mut *tx)  // ← Use transaction
        .await?;
        
        // 2. Create profile (depends on user.id)
        let profile = sqlx::query_as!(
            Profile,
            "INSERT INTO profiles (user_id, ...) VALUES ($1, ...) RETURNING *",
            user.id,
            // ...
        )
        .fetch_one(&mut *tx)  // ← Same transaction
        .await?;
        
        // 3. Commit (both or neither)
        tx.commit().await?;
        
        Ok((user, profile))
    }
}
```

**What happens:**
```sql
BEGIN;  -- Start transaction

INSERT INTO users (...) VALUES (...);
-- If this fails → rollback

INSERT INTO profiles (user_id, ...) VALUES (...);
-- If this fails → rollback (user not inserted)

COMMIT;  -- Both inserted successfully
-- If commit fails → rollback
```

### 7.3. Transaction Isolation Levels

| Level | Dirty Read | Non-repeatable Read | Phantom Read |
|-------|-----------|-------------------|--------------|
| **Read Uncommitted** | ✗ Possible | ✗ Possible | ✗ Possible |
| **Read Committed** (PG default) | ✓ Prevented | ✗ Possible | ✗ Possible |
| **Repeatable Read** | ✓ Prevented | ✓ Prevented | ✗ Possible |
| **Serializable** | ✓ Prevented | ✓ Prevented | ✓ Prevented |

**PostgreSQL default: Read Committed**

**Example - Non-repeatable Read:**
```sql
-- Transaction 1
BEGIN;
SELECT balance FROM accounts WHERE id = 1;  -- Returns 100

-- Transaction 2 (concurrent)
UPDATE accounts SET balance = 200 WHERE id = 1;
COMMIT;

-- Transaction 1 (continues)
SELECT balance FROM accounts WHERE id = 1;  -- Returns 200 (changed!)
COMMIT;
```

**Set isolation level:**
```rust
let mut tx = pool.begin().await?;
sqlx::query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ")
    .execute(&mut *tx)
    .await?;
```

---

## 8. Migrations

### 8.1. Vì Sao Cần Migrations?

**Problem without migrations:**
```rust
// Developer A
sqlx::query("CREATE TABLE users (id UUID, email TEXT)").execute(&pool).await?;

// Developer B (on different machine)
sqlx::query("CREATE TABLE users (id INT, email VARCHAR)").execute(&pool).await?;

// ❌ Schema inconsistency!
```

**Solution: Version-controlled migrations**
```
migrations/
├── 001_create_users.sql           ← Version 1
├── 002_add_created_at.sql         ← Version 2
└── 003_add_email_index.sql        ← Version 3

Database tracks: Applied migrations
- 001: ✓ Applied
- 002: ✓ Applied
- 003: ✗ Pending → Run this
```

### 8.2. Migration Example

**001_create_users.sql:**
```sql
-- Up migration
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Down migration (optional)
-- DROP TABLE users;
```

**002_add_phone.sql:**
```sql
-- Up
ALTER TABLE users ADD COLUMN phone VARCHAR(20);

-- Down
-- ALTER TABLE users DROP COLUMN phone;
```

### 8.3. Running Migrations

```bash
# Install sqlx-cli
cargo install sqlx-cli --no-default-features --features postgres

# Create migration
sqlx migrate add create_users

# Run migrations
sqlx migrate run --database-url "postgres://user:pass@localhost/dbname"

# Check status
sqlx migrate info
```

**Rust code:**
```rust
use sqlx::migrate::MigrateDatabase;

#[tokio::main]
async fn main() {
    // Run migrations on startup
    sqlx::migrate!("./migrations")
        .run(&pool)
        .await
        .expect("Failed to run migrations");
    
    // Start server
    // ...
}
```

---

## 9. N+1 Query Problem

### 9.1. The Problem

**Example: Get users with their posts**

```rust
// ❌ N+1 queries
async fn get_users_with_posts() -> Vec<UserWithPosts> {
    // 1 query: Get all users
    let users: Vec<User> = sqlx::query_as!(User, "SELECT * FROM users")
        .fetch_all(&pool)
        .await?;
    
    let mut result = vec![];
    
    // N queries: Get posts for each user
    for user in users {
        let posts = sqlx::query_as!(
            Post,
            "SELECT * FROM posts WHERE user_id = $1",
            user.id
        )
        .fetch_all(&pool)  // ← Another query!
        .await?;
        
        result.push(UserWithPosts { user, posts });
    }
    
    result
}

// Total queries: 1 + N (if 100 users → 101 queries!)
```

### 9.2. Solutions

#### **Solution 1: JOIN (đúng cách cho quan hệ 1-1 hoặc 1-nhiều nhỏ)**
```sql
SELECT
    u.id, u.email, u.full_name,
    p.id AS post_id, p.title, p.content
FROM users u
LEFT JOIN posts p ON u.id = p.user_id
ORDER BY u.id, p.id;

-- 1 query, returns flat rows
-- Rust must group by user
```

#### **Solution 2: Two queries + hashmap (tốt hơn cho 1-nhiều lớn)**
```rust
// ✅ 2 queries total
async fn get_users_with_posts() -> Vec<UserWithPosts> {
    // Query 1: Get all users
    let users: Vec<User> = sqlx::query_as!(User, "SELECT * FROM users")
        .fetch_all(&pool)
        .await?;
    
    let user_ids: Vec<Uuid> = users.iter().map(|u| u.id).collect();
    
    // Query 2: Get all posts for these users (1 query!)
    let posts: Vec<Post> = sqlx::query_as!(
        Post,
        "SELECT * FROM posts WHERE user_id = ANY($1)",
        &user_ids[..]
    )
    .fetch_all(&pool)
    .await?;
    
    // Group posts by user_id (in memory)
    let mut posts_by_user: HashMap<Uuid, Vec<Post>> = HashMap::new();
    for post in posts {
        posts_by_user.entry(post.user_id).or_default().push(post);
    }
    
    // Combine
    users.into_iter().map(|user| {
        let posts = posts_by_user.remove(&user.id).unwrap_or_default();
        UserWithPosts { user, posts }
    }).collect()
}

// Total queries: 2 (regardless of number of users!)
```

---

## 10. Performance Considerations

### 10.1. Prepared Statements

```rust
// ✅ sqlx uses prepared statements automatically
let user = sqlx::query_as!(
    User,
    "SELECT * FROM users WHERE id = $1",
    id
)
.fetch_one(&pool)
.await?;

// PostgreSQL:
// 1. First call: PREPARE statement, execute
// 2. Subsequent calls: Execute prepared statement (faster!)
```

### 10.2. Query Caching

**Application-level cache:**
```rust
use moka::future::Cache;

pub struct UserService {
    repository: Arc<UserRepository>,
    cache: Cache<Uuid, User>,  // ← In-memory cache
}

impl UserService {
    pub async fn get_user(&self, id: Uuid) -> Result<User, AppError> {
        // Check cache first
        if let Some(user) = self.cache.get(&id).await {
            return Ok(user);
        }
        
        // Cache miss → query database
        let user = self.repository.find_by_id(id).await?;
        
        // Store in cache
        self.cache.insert(id, user.clone()).await;
        
        Ok(user)
    }
}
```

### 10.3. Monitoring

**Check slow queries:**
```sql
-- Enable slow query log
ALTER DATABASE mydb SET log_min_duration_statement = 100;  -- Log queries > 100ms

-- Check running queries
SELECT pid, query, state, wait_event_type
FROM pg_stat_activity
WHERE state != 'idle';

-- Check table statistics
SELECT
    schemaname,
    tablename,
    seq_scan,    -- Sequential scans (bad if high)
    idx_scan,    -- Index scans (good)
    n_tup_ins,   -- Inserts
    n_tup_upd,   -- Updates
    n_tup_del    -- Deletes
FROM pg_stat_user_tables;
```

---

## Kết Luận

**Key Takeaways:**

1. ✅ **Schema Design:** UUID for PK, UNIQUE email, TIMESTAMPTZ for timestamps
2. ✅ **Indexes:** B-tree for most cases, auto-created for PK + UNIQUE
3. ✅ **Constraints:** NOT NULL, UNIQUE, CHECK, FOREIGN KEY
4. ✅ **Connection Pool:** Reuse connections for performance
5. ✅ **Transactions:** ACID properties, isolation levels
6. ✅ **Migrations:** Version-controlled schema changes
7. ✅ **N+1 Problem:** Use JOINs or batch queries
8. ✅ **Performance:** EXPLAIN ANALYZE, indexes, caching

**Next Steps:**
- Read **RUST-REASONING.md** for Rust-specific patterns
- Run migrations and test queries
- Experiment with EXPLAIN ANALYZE

---

**Self-check questions:**
1. UUID vs SERIAL - khi nào dùng gì?
2. Unique index có gì khác với non-unique index?
3. Connection pool giải quyết vấn đề gì?
4. N+1 query problem là gì? Cách fix?
5. ACID properties nghĩa là gì?
