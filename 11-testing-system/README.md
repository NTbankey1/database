# 🧪 Project 11: Testing System

**Mục tiêu:** Integration Testing, Test Isolation, CI/CD

## 🎯 Concepts

### Integration Testing
- ✅ **Real Database:** Test against Postgres, not mocks
- ✅ **Isolation:** Each test gets a clean state (transaction rollback or fresh DB)
- ✅ **Reliability:** Catch SQL syntax errors and constraint violations

### `sqlx::test` Macro
- ✅ **Auto-migration:** Runs migrations before tests
- ✅ **Connection Pooling:** Injects `PgPool` into test function
- ✅ **Cleanup:** Drops test databases automatically

## 🚀 Quick Start

```bash
cd 11-testing-system
cp .env.example .env

# Run Tests (Requires Postgres running)
cargo test
```

## 📝 Test Example

```rust
#[sqlx::test(migrations = "./migrations")]
async fn test_flow(pool: PgPool) {
    // pool is connected to a temporary test database
    let repo = UserRepository::new(pool);
    // ...
}
```

## 🎓 Exercises
1. Add **Property-based Testing** (proptest) for generating random user data
2. Implement **Mocking** for external services (e.g., email sender)
3. Setup **GitHub Actions** workflow to run these tests
