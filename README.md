# 🗄️ Database Projects

## 📋 Tổng Quan

Bộ sưu tập dự án học tập về database: từ CRUD, quan hệ, transaction, indexing,
query optimization đến real-time, migrations và testing — kèm các project đa ngôn ngữ
(Go, TypeScript, Python) và tài liệu phân tích chuyên sâu.

## 🗺️ Cấu Trúc Repository

```
02-database/
├── 01-crud-user/ ... 11-testing-system/  # 11 project Rust + PostgreSQL (Axum + SQLx)
├── database-performance-tuning/          # Lab tối ưu query MySQL (TypeScript)
├── mysql-go/                             # MySQL + Go (GORM, Gin, Clean Architecture)
├── mysql-typescript/                     # MySQL + TypeScript (Prisma, Express)
├── postgresql/                           # PostgreSQL nâng cao (Prisma, Express)
├── mongodb/                              # MongoDB (Mongoose, Express, FastAPI)
├── redis/                                # Redis caching, rate limiting, pub/sub
├── elasticsearch/                        # Full-text search, facets, aggregations
├── neo4j/                                # Graph database, Cypher, recommendations
├── influxdb/                             # Time-series, Flux, Grafana
├── vector-db/                            # Qdrant, embeddings, semantic search, RAG
├── doc/                                  # Tài liệu chuyên sâu cho các project
└── PHAN-TICH-SAU-DU-AN.md                # Phân tích so sánh các stack
```

---

## 🦀 Project 01–11: Rust + PostgreSQL

Cùng một stack **Rust (Axum + SQLx + PostgreSQL)**, mỗi project thêm một nhóm khái niệm:

| # | Project | Chủ đề chính |
|---|---------|--------------|
| 01 | [`01-crud-user/`](./01-crud-user/README.md) | CRUD nền tảng, layered architecture, error handling |
| 02 | [`02-todo-app/`](./02-todo-app/README.md) | State management (enums), filtering, soft delete |
| 03 | [`03-blog-engine/`](./03-blog-engine/README.md) | Quan hệ 1-N/N-N, JOIN queries, N+1 problem |
| 04 | [`04-login-jwt/`](./04-login-jwt/README.md) | Authentication, Argon2 hashing, JWT middleware |
| 05 | [`05-e-commerce/`](./05-e-commerce/README.md) | ACID transactions, complex business logic, money handling |
| 06 | [`06-banking-system/`](./06-banking-system/README.md) | `SELECT ... FOR UPDATE`, concurrency control, audit log |
| 07 | [`07-social-feed/`](./07-social-feed/README.md) | Cursor pagination, composite & covering indexes |
| 08 | [`08-query-optimization/`](./08-query-optimization/README.md) | Full-text search (`tsvector`, GIN), `EXPLAIN ANALYZE` |
| 09 | [`09-realtime-notification/`](./09-realtime-notification/README.md) | `LISTEN/NOTIFY` pub/sub, Server-Sent Events |
| 10 | [`10-migrations-system/`](./10-migrations-system/README.md) | Schema evolution, versioning, migration CLI |
| 11 | [`11-testing-system/`](./11-testing-system/README.md) | Integration testing với `sqlx::test`, test isolation |

Project 01–03 có thêm tài liệu `ARCHITECTURE-REASONING.md`, `DATABASE-REASONING.md`,
`RUST-REASONING.md` giải thích lý do đằng sau từng quyết định thiết kế.

---

## 🚀 Performance Tuning Lab (MySQL)

[`database-performance-tuning/`](./database-performance-tuning/README.md) — project
TypeScript + MySQL với dataset 1.6M bản ghi:

- **EXPLAIN analysis** — đọc execution plan, phát hiện full table scan
- **Index optimization** — single/composite/covering index
- **N+1 problem** — giải bằng JOIN / batching
- **Query rewriting** — `SELECT *`, `EXISTS` vs `COUNT`, hàm trên indexed column
- **Pagination** — OFFSET vs cursor (keyset)
- `npm run benchmark` — đo trước/sau cho 4 nhóm kỹ thuật trên
- Tài liệu: [`docs/explain-guide.md`](./database-performance-tuning/docs/explain-guide.md),
  [`docs/index-strategy.md`](./database-performance-tuning/docs/index-strategy.md)

---

## 🗄️ Project Đa Database

| Project | Stack | Nội dung |
|---------|-------|----------|
| [`mysql-go/`](./mysql-go/README.md) | Go · GORM · Gin | Clean Architecture, CRUD, transactions, migrations |
| [`mysql-typescript/`](./mysql-typescript/README.md) | TypeScript · Prisma · Express | Schema design, JOIN, aggregates, transactions |
| [`postgresql/`](./postgresql/postgresql-learning-project/README.md) | TypeScript · Prisma · Express | JSONB, array fields, full-text search, GIN/GiST, CTE |
| [`mongodb/`](./mongodb/mongodb-learning-project/README.md) | TypeScript · Mongoose | Aggregation pipelines, transactions, indexes, validation |
| [`mongodb/todo-fullstack/`](./mongodb/todo-fullstack/README.md) | Express · React · Mongoose | Full-stack todo app + demo microservices 3 database (FastAPI) |
| [`redis/`](./redis/redis-learning-project/README.md) | TypeScript · ioredis | Caching, counters, rate limiting, hashes, lists, sorted sets, pub/sub |
| [`elasticsearch/`](./elasticsearch/elasticsearch-learning-project/README.md) | TypeScript · Express | Relevance scoring, autocomplete, facets, aggregations, fuzzy search |
| [`neo4j/`](./neo4j/neo4j-learning-project/README.md) | TypeScript · Express | Graph modeling, Cypher, traversals, recommendations |
| [`influxdb/`](./influxdb/influxdb-learning-project/README.md) | TypeScript · Express · Grafana | Time-series, downsampling, Flux, retention policies |
| [`vector-db/`](./vector-db/vector-db-learning-project/README.md) | Python · FastAPI · Qdrant | Embeddings, cosine similarity, hybrid search, RAG basics |

---

## 📚 Tài Liệu

- [`doc/README.md`](./doc/README.md) — tài liệu chuyên sâu cho 9 project đa database:
  architecture, dataflow, concepts, code walkthrough, performance, troubleshooting,
  security, testing, deployment, advanced topics, real-world scenarios, best practices.
- [`doc/00-comparison/`](./doc/00-comparison/) — so sánh database, ORM/ODM, kiến trúc,
  chiến lược migration.
- [`PHAN-TICH-SAU-DU-AN.md`](./PHAN-TICH-SAU-DU-AN.md) — phân tích so sánh
  `mysql-go`, `mysql-typescript`, `mongodb`: schema, ORM/ODM, best practices, bài học.

---

## 🚀 Quick Start

Mỗi project đều có `README.md` (và nhiều project có `QUICKSTART.md`) với lệnh chính xác.
Quy trình chung:

### Rust + PostgreSQL (01–11)

```bash
cd 08-query-optimization      # đổi sang project bất kỳ
cp .env.example .env          # chỉnh DATABASE_URL nếu cần
createdb query_opt_db         # tên database ghi trong README của project
sqlx migrate run              # hoặc để cargo run/migrate tự chạy tuỳ project
cargo run
```

### TypeScript / Go / Python

```bash
# Node.js
npm install && cp .env.example .env && npm run dev

# Go (mysql-go)
cp .env.example .env && docker compose up -d mysql && go run cmd/api/main.go
```

> Database / Redis / Elasticsearch... có thể chạy nhanh bằng Docker (xem
> `docker-compose.yml` trong từng project hoặc hướng dẫn trong README).

---

## 🎓 Lộ Trình Học Gợi Ý

1. **Rust + PostgreSQL**: 01 → 02 → 03 (schema & queries) → 04 (auth) → 05 → 06 (transactions)
   → 07 → 08 (tối ưu query) → 09 → 10 → 11 (migrations & testing).
2. **Query tuning chuyên sâu**: `database-performance-tuning` (EXPLAIN, index, N+1, pagination).
3. **Đa database**: chọn stack theo `doc/00-comparison/database-selection-guide.md`, đi qua
   project tương ứng và đọc tài liệu trong `doc/`.
4. **So sánh**: đọc `PHAN-TICH-SAU-DU-AN.md` và `doc/00-comparison/`.

---

## 📝 Ghi Chú

- File `.env` chứa cấu hình local (không commit) — luôn copy từ `.env.example`.
- Build artifacts (`target/`, `node_modules/`, `dist/`) đã được `.gitignore` loại khỏi repo.
- Dữ liệu database chạy local/Docker được ignore (`.pgdata/`, `mysql-data/`, ...).
- Kiểm tra link tài liệu & đường dẫn máy cá nhân: `python3 scripts/check_docs.py`
  (cũng chạy tự động trong GitHub Actions cùng với build/test `mysql-go` và
  typecheck `database-performance-tuning`).

---

*Tags: #database #mysql #postgresql #mongodb #redis #elasticsearch #neo4j #influxdb #vector-db #rust*
