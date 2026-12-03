# Database Reasoning: Blog Engine (PostgreSQL Relationships)

## 1. Schema Design & Normalization

We follow **Third Normal Form (3NF)** to minimize redundancy and ensure data integrity.

### 1.1. The Schema
*   **Users:** `id`, `username`, `email`
*   **Posts:** `id`, `user_id` (FK), `title`, `content`
*   **Comments:** `id`, `post_id` (FK), `user_id` (FK), `content`

### 1.2. Foreign Keys
```sql
user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE
```
*   **Constraint:** Ensures a post cannot exist without a valid user.
*   **Referential Integrity:** The database enforces the relationship.
*   **ON DELETE CASCADE:**
    *   If a User is deleted -> All their Posts are deleted.
    *   If a Post is deleted -> All its Comments are deleted.
    *   **Risk:** Accidental user deletion wipes out massive amounts of data. In enterprise systems, we often use `ON DELETE RESTRICT` (prevent deletion if data exists) or Soft Deletes.

---

## 2. Indexing for Joins

Indexes are not just for `WHERE` clauses; they are crucial for `JOIN` performance.

### 2.1. Foreign Key Indexes
Postgres **does not** automatically create indexes on foreign key columns.
*   **We added:** `CREATE INDEX idx_posts_user_id ON posts(user_id);`
*   **Why:**
    *   `JOIN users u ON p.user_id = u.id` -> Uses PK index on `users`.
    *   `SELECT * FROM posts WHERE user_id = $1` (Find all posts by user) -> Needs index on `posts(user_id)`.
    *   **Without this:** Finding a user's posts requires a Sequential Scan of the entire `posts` table.

### 2.2. Composite Indexes for Feeds
```sql
CREATE INDEX idx_posts_user_published ON posts(user_id, published, created_at DESC);
```
*   **Query:** "Show me User X's published posts, newest first."
*   **Efficiency:** This single index handles the Filter (`user_id`), the Filter (`published`), and the Sort (`created_at`).

---

## 3. Query Execution Plans (JOIN Algorithms)

Understanding how Postgres executes joins is key to optimization.

### 3.1. Nested Loop Join
*   **Logic:** For every row in Table A, scan Table B.
*   **Complexity:** O(N*M).
*   **When used:** Small datasets or when using high-selectivity indexes (e.g., fetching 1 post and its author).

### 3.2. Hash Join
*   **Logic:** Build a Hash Table of Table A in memory. Scan Table B and probe the hash table.
*   **Complexity:** O(N+M).
*   **When used:** Large datasets where no index is available or useful (e.g., "List all posts and their authors" for a report).
*   **Memory:** Requires `work_mem`. If it exceeds RAM, it spills to disk (slow).

### 3.3. Merge Join
*   **Logic:** Sort both tables by the join key, then zip them together.
*   **When used:** When both tables are already sorted (e.g., by an index).

**Project 03 Observation:** Since we mostly fetch by ID, Postgres primarily uses **Nested Loop Joins** utilizing the Primary Key index.

---

## 4. The N+1 Problem in SQL

### 4.1. The Bad Query (N+1)
```sql
-- Query 1
SELECT * FROM posts LIMIT 10;
-- Query 2..11
SELECT * FROM users WHERE id = '...';
```
*   **Latency:** 11 network round-trips.
*   **DB Load:** 11 separate transactions/context switches.

### 4.2. The JOIN Solution (1 Query)
```sql
SELECT p.*, u.username
FROM posts p
JOIN users u ON p.user_id = u.id
LIMIT 10;
```
*   **Pros:** 1 round-trip. DB optimizes the join.
*   **Cons:** Returns duplicate data for the "One" side if doing 1-to-Many (e.g., User data repeated for every Comment).

### 4.3. The Batch Solution (2 Queries)
```sql
SELECT * FROM posts LIMIT 10;
-- Collect IDs: [1, 2, 3...]
SELECT * FROM users WHERE id IN (1, 2, 3...);
```
*   **Pros:** No data duplication. Efficient for caching (cache users separately).
*   **Cons:** 2 round-trips. Complexity in application code to stitch data.

---

## 5. Advanced: Recursive Queries
For threaded comments (Reddit style), standard joins fail.
```sql
WITH RECURSIVE comment_tree AS (
    SELECT *, 1 as depth FROM comments WHERE parent_id IS NULL
    UNION ALL
    SELECT c.*, ct.depth + 1
    FROM comments c
    JOIN comment_tree ct ON c.parent_id = ct.id
)
SELECT * FROM comment_tree;
```
*   This allows fetching an entire tree structure in one query.
