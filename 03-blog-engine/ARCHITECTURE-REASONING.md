# Architecture Reasoning: Blog Engine (Relationships)

## 1. Architectural Overview

Project 03 introduces **Relational Complexity**. Unlike the isolated entities in Projects 01 and 02, the Blog Engine deals with interconnected data: Users have Posts, Posts have Comments. The core architectural challenge is **Data Fetching Strategy**—how to retrieve related data efficiently without overloading the database.

### 1.1. The N+1 Problem
This is the most common performance pitfall in backend development.
*   **Scenario:** Fetch 10 posts, then for each post, fetch its author.
*   **Naive Approach:**
    1.  `SELECT * FROM posts LIMIT 10` (1 query)
    2.  Loop through posts: `SELECT * FROM users WHERE id = ?` (10 queries)
    3.  **Total:** 11 queries.
*   **Impact:** Latency scales linearly with data size. 100 posts = 101 queries.

### 1.2. Solution Strategies
We implement two architectural patterns to solve this:

#### A. Eager Loading (JOINs)
*   **Mechanism:** Fetch everything in a single SQL query using `JOIN`.
*   **Use Case:** When the relationship is 1-to-1 or 1-to-few (e.g., Post -> Author).
*   **Result:** `PostWithAuthor` struct.

#### B. Batch Loading (In-Application Join)
*   **Mechanism:**
    1.  Fetch all Posts.
    2.  Collect all `user_id`s.
    3.  Fetch all Users `WHERE id IN (...)`.
    4.  Map Users to Posts in memory (Rust).
*   **Use Case:** When the relationship is 1-to-Many and complex (e.g., Post -> Comments -> Replies).
*   **Result:** `PostWithComments` struct.

---

## 2. Layer-by-Layer Analysis

### 2.1. Domain Layer (Models)
We now have "Composite Models" or "View Models" that don't map 1-to-1 with database tables.
*   `Post`: Pure DB row.
*   `PostWithAuthor`: DB row + Joined data.
*   `PostWithComments`: DB row + Nested Vec.

**Design Decision:** We do not pollute the base `Post` struct with optional `author` or `comments` fields. We create distinct types for distinct query responses. This enforces **Type Safety**—if you ask for `Post`, you know you don't have the author. If you ask for `PostWithAuthor`, you know you do.

### 2.2. Repository Layer
The repository now has specialized methods:
*   `find_by_id(id)` -> Returns `Post`
*   `find_by_id_with_author(id)` -> Returns `PostWithAuthor`
*   `find_by_id_with_comments(id)` -> Returns `PostWithComments`

This **Explicit Fetching** is superior to "Lazy Loading" (common in ORMs like Hibernate) because it makes the performance cost visible to the developer. You cannot accidentally trigger a DB query just by accessing a property.

### 2.3. Service Layer
The service layer orchestrates the **Cascading Logic**.
*   **Delete Post:** When a post is deleted, what happens to comments?
    *   *Option A (App Logic):* Service deletes comments, then post.
    *   *Option B (DB Logic):* `ON DELETE CASCADE` foreign key.
    *   **Decision:** We use Option B for reliability, but the Service layer must be aware of this implication.

---

## 3. API Design: Nesting vs Flat

### 3.1. Embedded Resources
*   `GET /posts/:id/with-comments`
*   **Response:**
    ```json
    {
      "id": "...",
      "title": "...",
      "comments": [ ... ]
    }
    ```
*   **Pros:** Single HTTP request. Convenient for UI.
*   **Cons:** Response can be huge. Hard to paginate comments.

### 3.2. Sub-resources
*   `GET /posts/:id/comments?page=1`
*   **Pros:** Scalable. Standard REST pattern.
*   **Cons:** Requires multiple HTTP requests (N+1 HTTP problem).

**Our Approach:** We implemented embedded resources for the detail view (demonstrating JOINs) but would recommend sub-resources for production lists.

---

## 4. Future Improvements
1.  **DataLoader Pattern:** Use a library (like `async-graphql`'s DataLoader) to automate batching for arbitrary requests.
2.  **Recursive Queries:** For nested comments (replies to replies), use PostgreSQL `WITH RECURSIVE` (Common Table Expressions).
3.  **Denormalization:** If read performance is critical, store `author_name` directly in the `posts` table (violating 3NF for speed).
