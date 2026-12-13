# 🔔 Project 09: Real-time Notification

**Mục tiêu:** LISTEN/NOTIFY, Server-Sent Events (SSE)

## 🎯 Concepts

### PostgreSQL LISTEN/NOTIFY
- ✅ **Pub/Sub:** Database acts as a message broker
- ✅ **Triggers:** Automatically notify on INSERT/UPDATE
- ✅ **Payload:** Send JSON data directly from DB

### Server-Sent Events (SSE)
- ✅ **Unidirectional:** Server pushes updates to client
- ✅ **Simple:** Standard HTTP connection (text/event-stream)
- ✅ **Reconnection:** Browser handles auto-reconnect

## 🚀 Quick Start

```bash
cd 09-realtime-notification
cp .env.example .env
createdb realtime_db
sqlx migrate run
cargo run
```

## 📝 API Endpoints

```bash
# 1. Subscribe to Events (Keep this connection open)
curl -N http://localhost:3000/events

# 2. Trigger Notification (In another terminal)
curl -X POST http://localhost:3000/notifications \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello from Postgres!"}'
```

## 🎓 Exercises
1. Add **Channels** (subscribe to specific topics)
2. Implement **WebSockets** instead of SSE (bidirectional)
3. Add **Reliability** (store missed notifications)
