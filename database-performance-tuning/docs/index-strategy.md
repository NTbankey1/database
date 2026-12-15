# 🧱 Index Strategy — Thiết kế Index hiệu quả trong MySQL

Nguyên tắc chọn, sắp xếp và bảo trì index cho InnoDB/MySQL.

> Chạy thực hành: `npm run dev index` (xem `src/examples/02-index-optimization.ts`).

---

## 1. Index hoạt động như thế nào?

- InnoDB lưu dữ liệu theo **clustered index** trên khóa chính: bảng được sắp xếp vật lý
  theo `PRIMARY KEY`. Vì vậy `id` là index luôn tồn tại và mọi secondary index đều chứa
  giá trị khóa chính ở lá.
- **Secondary index** là cây B+Tree độc lập. Khi query dùng secondary index mà cần cột
  không có trong index, MySQL phải "bookmark lookup" về bảng gốc (random I/O).
- **B-tree index** hỗ trợ tốt `=`, `>`, `<`, `BETWEEN`, `ORDER BY`, `GROUP BY`,
  `LIKE 'prefix%'`. Hash index (MEMORY engine) chỉ hỗ trợ `=`.

Ứng dụng ngay: query
`SELECT id, title, user_id FROM posts WHERE user_id = ?`
chỉ cần index `(user_id)` — vì lá index đã chứa `id`. Đây chính là **covering index**
(`Extra: Using index`).

---

## 2. Đánh giá độ chọn lọc (Selectivity)

**Selectivity** = `số giá trị khác nhau / tổng số dòng`. Càng gần 1 càng tốt.

| Cột | Selectivity | Có nên index riêng? |
|-----|-------------|---------------------|
| `users.email` | ~1.0 (gần như unique) | ✅ Rất tốt |
| `users.id` | 1.0 (PK) | ✅ Đã có |
| `posts.user_id` | thấp–trung bình, nhưng lọc mạnh khi JOIN | ✅ Thường tốt |
| `users.city` | ~0.001 | ⚠️ Chỉ hữu ích khi lọc kết hợp hoặc phân bố đều |
| `posts.published` | 0.000002 (2 giá trị, ~50/50) | ❌ Index riêng gần như vô dụng |

Đo selectivity thực tế:

```sql
SELECT
  COUNT(DISTINCT city) / COUNT(*) AS city_selectivity,
  COUNT(DISTINCT email) / COUNT(*) AS email_selectivity
FROM users;
```

Nguyên tắc: index đơn trên cột boolean/status ít giá trị hiếm khi được optimizer chọn —
thay vào đó đặt cột đó trong **composite index** cùng cột chọn lọc hơn.

---

## 3. Composite Index và quy tắc Leftmost Prefix

Index `(a, b, c)` hỗ trợ các điều kiện theo **tiền tố từ trái sang phải**:

| Query `WHERE ...` | Dùng được index `(a, b, c)`? |
|-------------------|------------------------------|
| `a = ?` | ✅ (`a`) |
| `a = ? AND b = ?` | ✅ (`a, b`) |
| `a = ? AND b = ? AND c = ?` | ✅ (`a, b, c`) |
| `b = ?` | ❌ |
| `a = ? AND c = ?` | ⚠️ Chỉ dùng `a` |
| `a = ? AND b = ? ORDER BY c` | ✅ Không cần filesort |

**Thứ tự cột quan trọng:**

1. Cột so sánh **bằng** (`=`) trước.
2. Cột dùng cho `ORDER BY` / `GROUP BY` tiếp theo (cùng chiều với `ORDER BY`).
3. Cột **khoảng** (`>`, `<`, `BETWEEN`) đặt cuối — sau nó index không dùng được cho sort.

Ví dụ với schema `posts`:

```sql
-- Query: lọc theo user + trạng thái, sort mới nhất trước
SELECT id, title FROM posts
WHERE user_id = 1 AND published = TRUE
ORDER BY created_at DESC
LIMIT 20;

CREATE INDEX idx_posts_user_pub_created
  ON posts (user_id, published, created_at);
```

→ `WHERE` dùng `user_id, published`; `ORDER BY created_at DESC` đọc theo chiều ngược của
index nên tránh `Using filesort`.

---

## 4. Covering Index

Covering index chứa **tất cả cột query cần** → `Extra: Using index`, không đọc bảng.

```sql
-- Query chỉ cần id, title, user_id
CREATE INDEX idx_posts_cover ON posts (user_id, title);

SELECT id, title, user_id FROM posts WHERE user_id = 42;
-- -> Using index (id được lưu sẵn trong secondary index)
```

Trade-off: index rộng hơn → tốn dung lượng và làm chậm ghi. Chỉ thêm cột vào index nếu
query thường xuyên cần đúng tổ hợp đó. Xem benchmark `SELECT *` vs chọn cột trong
`src/benchmarks/run-all.ts`.

---

## 5. Index cho `ORDER BY` / `GROUP BY`

- `ORDER BY` khớp với index (hoặc đảo ngược hoàn toàn) → đọc index theo thứ tự có sẵn.
- Kết hợp cột `=` và cột sort: `WHERE user_id = ? ORDER BY created_at DESC` →
  index `(user_id, created_at)`.
- `ORDER BY` nhiều cột khác chiều (`a ASC, b DESC`) chỉ hữu ích với **descending index**
  trong MySQL 8.0 (`CREATE INDEX ... (a ASC, b DESC)`).

---

## 6. Index cho Full-text và cột dài

```sql
-- LIKE '%abc%' không dùng được B-tree → dùng FULLTEXT
ALTER TABLE comments ADD FULLTEXT INDEX ft_comments_content (content);
SELECT id FROM comments
WHERE MATCH(content) AGAINST ('optimization' IN NATURAL LANGUAGE MODE);

-- Cột VARCHAR rất dài: index tiền tố để tiết kiệm dung lượng
CREATE INDEX idx_users_username_prefix ON users (username(20));
```

Không index toàn cột `TEXT`/`long VARCHAR` nếu không thật cần.

---

## 7. Chi phí của Index — khi nào KHÔNG nên index

| Chi phí | Giải thích |
|---------|------------|
| Write overhead | Mỗi `INSERT`/`UPDATE`/`DELETE` phải cập nhật mọi index liên quan |
| Storage | Index lớn có thể chiếm đáng kể dung lượng bảng |
| Buffer pool | Index chiếm chỗ trong InnoDB buffer pool |
| Optimizer overhead | Quá nhiều index trùng lặp làm phân tích chậm, dễ chọn sai |

- Bảng nhỏ (< vài nghìn dòng): full scan đủ nhanh, đừng index bừa.
- Cột ít giá trị (boolean, enum nhỏ): index đơn gần như vô dụng.
- Index trùng lặp: `(user_id)` và `(user_id, published, created_at)` — cái đầu bị cái sau
  bao phủ (leftmost prefix), có thể bỏ.
- Bảng ghi rất nhiều, đọc ít: cân nhắc kỹ trước khi thêm index.

---

## 8. Tìm index dư thừa / không dùng

```sql
-- Xem tất cả index của một bảng
SHOW INDEX FROM posts;

-- Index chưa từng được dùng (sys schema, MySQL 8)
SELECT * FROM sys.schema_unused_indexes
WHERE object_schema = DATABASE();

-- Thống kê sử dụng index chi tiết
SELECT index_name, COUNT_STAR
FROM performance_schema.table_io_waits_summary_by_index_usage
WHERE object_schema = DATABASE() AND object_name = 'posts';

-- Cập nhật thống kê để optimizer ước lượng rows chính xác
ANALYZE TABLE posts;
```

---

## 9. Quy trình thiết kế index (Checklist)

1. Liệt kê các query chậm/nóng nhất từ slow query log (`docker exec performance_tuning_mysql
   tail -f /var/log/mysql/slow-query.log`).
2. Với mỗi query: chạy `EXPLAIN` → xác định cột lọc, JOIN, sort.
3. Chọn composite index theo thứ tự: equality → sort → range.
4. Ưu tiên covering index nếu query chỉ cần ít cột.
5. Đo trước/sau bằng `npm run benchmark` hoặc `EXPLAIN ANALYZE`.
6. Kiểm tra selectivity — nếu index ít được optimizer dùng, xem lại thứ tự cột.
7. Rà soát index dư thừa/không dùng định kỳ.

---

## 📚 Tham khảo

- `docs/explain-guide.md` — đọc execution plan
- `src/examples/02-index-optimization.ts` — ví dụ single/composite/covering index
- `src/benchmarks/run-all.ts` — benchmark index vs full scan
- `init.sql` — schema `users`, `posts`, `comments`, `orders`
- [Use The Index, Luke!](https://use-the-index-luke.com/)
- [MySQL Indexing Best Practices](https://dev.mysql.com/doc/refman/8.0/en/optimization-indexes.html)
