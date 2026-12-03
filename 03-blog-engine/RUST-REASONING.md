# Rust Reasoning: Blog Engine (Data Mapping)

## 1. Structuring Data for Joins

Rust's static typing makes handling SQL JOIN results interesting. In dynamic languages, you might just add a field to an object at runtime. In Rust, we need explicit types.

### 1.1. The Flattening Problem
SQL returns a flat table.
```
id | title | user_id | username
-----------------------------
1  | Hello | 100     | Alice
```

We want a nested structure:
```rust
struct PostWithAuthor {
    id: Uuid,
    title: String,
    author: AuthorInfo { // Nested
        id: Uuid,
        username: String
    }
}
```

### 1.2. `sqlx` Mapping Strategies

**Strategy A: Flat Struct + Manual Mapping**
```rust
struct Row {
    post_id: Uuid,
    post_title: String,
    author_id: Uuid,
    author_name: String
}
// Manually convert Row -> PostWithAuthor
```

**Strategy B: `sqlx::FromRow` with Macro**
We used the `map` function in `query!`:
```rust
sqlx::query!(...)
    .fetch_optional(&pool)
    .await?
    .map(|row| PostWithAuthor {
        id: row.id,
        // ...
        author: AuthorInfo {
            id: row.author_id,
            username: row.username
        }
    })
```
This is the most idiomatic way. It keeps the DB row definition separate from the Domain Model.

---

## 2. Handling 1-to-Many in Rust

Fetching a Post with all its Comments (1-to-Many) presents a challenge: SQL returns multiple rows for one post.

```
post_id | comment_id | comment_text
-----------------------------------
1       | 10         | Nice!
1       | 11         | Cool!
```

### 2.1. The `group_by` Approach (Application Side)
If we fetch raw rows, we get a `Vec<Row>`. We need to group them.
```rust
// Pseudo-code
let rows = fetch_all();
let mut post = Post::from(rows[0]);
post.comments = rows.into_iter().map(|r| Comment::from(r)).collect();
```

### 2.2. The Two-Query Approach (Our Choice)
We chose to run two separate queries.
1.  `find_post()` -> `Post`
2.  `find_comments_by_post_id()` -> `Vec<Comment>`
3.  Combine in Rust:
    ```rust
    Ok(PostWithComments {
        post: post,
        comments: comments
    })
    ```
**Why?** It's cleaner, easier to type-check, and avoids transferring the Post data multiple times (which happens in a JOIN).

---

## 3. Serialization (Serde)

### 3.1. Flattening JSON
Sometimes we want the API response to look flat even if our structs are nested.
```rust
#[derive(Serialize)]
struct UserProfile {
    #[serde(flatten)]
    user: User,
    #[serde(flatten)]
    stats: UserStats
}
```
`serde(flatten)` merges the fields of the nested struct into the parent JSON object.

### 3.2. Skipping Fields
```rust
#[derive(Serialize)]
struct User {
    username: String,
    #[serde(skip)]
    password_hash: String // NEVER serialize this!
}
```
This is a critical security feature. By putting it on the struct, we ensure `password_hash` never leaks, no matter where `User` is used.

---

## 4. Error Handling in Complex Flows

When dealing with multiple queries (e.g., fetch post, then fetch comments), error handling becomes important.

```rust
let post = find_post().await?; // Error? Return immediately.
let comments = find_comments().await?; // Error? Return immediately.
```

The `?` operator is perfect here. If the first query fails (DB error), we don't run the second. If the post is not found (`None`), we might want to return `404` before trying to fetch comments.

```rust
let post = find_post().await?.ok_or(AppError::NotFound)?;
```

---

## 5. Key Takeaways
1.  **Explicit Types:** Create specific structs for specific query results (`PostWithAuthor`).
2.  **Mapping:** Use `.map()` to transform flat SQL rows into nested Rust structs.
3.  **Serde:** Use attributes like `skip` and `flatten` to control API output.
4.  **Batching:** Sometimes 2 simple queries are better than 1 complex JOIN in Rust.
