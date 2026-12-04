# 🔐 Project 04: Login + JWT

**Mục tiêu:** Authentication, JWT, Password Hashing, Middleware

## 🎯 Concepts

### Authentication Flow
1. **Register:** Hash password (Argon2) -> Save to DB
2. **Login:** Verify password -> Generate JWT
3. **Protected Route:** Verify JWT -> Extract Claims -> Allow Access

### Security Best Practices
- ✅ **Argon2id:** Memory-hard password hashing
- ✅ **JWT:** Stateless authentication
- ✅ **HttpOnly Cookies:** (Optional extension)
- ✅ **Role-based Access:** User vs Admin

## 🚀 Quick Start

```bash
cd 04-login-jwt
cp .env.example .env
createdb login_jwt_db
sqlx migrate run
cargo run
```

## 📝 API Endpoints

```bash
# Register
POST /auth/register
{ "username": "user", "email": "user@test.com", "password": "password123" }

# Login
POST /auth/login
{ "email": "user@test.com", "password": "password123" }
# Returns: { "token": "eyJ...", "user": {...} }

# Protected Route
GET /auth/me
Header: Authorization: Bearer <token>
```

## 🎓 Exercises
1. Add **Refresh Tokens** (store in DB)
2. Add **Role-based middleware** (Admin only routes)
3. Implement **Logout** (blacklist token or remove refresh token)
