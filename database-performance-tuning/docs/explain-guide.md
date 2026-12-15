# 📖 EXPLAIN Deep Dive — Đọc Execution Plan trong MySQL

Hướng dẫn đọc và phân tích `EXPLAIN` output — công cụ quan trọng nhất khi tối ưu query MySQL.

> Chạy thực hành: `npm run dev explain` (xem `src/examples/01-explain-analysis.ts`).

---

## 🚀 Cách chạy EXPLAIN

```sql
-- Xem execution plan (optimizer ước lượng — KHÔNG thực sự chạy query)
EXPLAIN SELECT * FROM users WHERE email = 'test@example.com';

-- Chạy thật và so sánh estimated vs actual (MySQL 8.0.18+)
EXPLAIN ANALYZE SELECT * FROM users WHERE email = 'test@example.com';

-- Dạng JSON — đầy đủ chi phí và thống kê từng node
EXPLAIN FORMAT=JSON SELECT * FROM users WHERE email = 'test@example.com';

-- Dạng tree (MySQL 8.0.16+) — dễ đọc cho query phức tạp
EXPLAIN FORMAT=TREE SELECT * FROM users WHERE email = 'test@example.com';
```

**Lưu ý:** `EXPLAIN` chỉ ước lượng. `EXPLAIN ANALYZE` chạy query thật (sẽ tốn thời gian
với bảng lớn) và hiển thị `actual time`, `rows`, `loops` để so với ước lượng `rows`.

---

## 📊 Các cột quan trọng

| Cột | Ý nghĩa | Cần để ý |
|-----|---------|----------|
| `id` | Thứ tự / nhóm subquery | `id` giảm dần thường được chạy trước |
| `select_type` | Loại query (`SIMPLE`, `PRIMARY`, `SUBQUERY`, `DERIVED`, ...) | Subquery `DEPENDENT` có thể rất chậm |
| `table` | Bảng (hoặc alias) đang được scan | |
| `type` | **Kiểu truy cập** (quan trọng nhất) | `ALL` = full scan → báo động đỏ |
| `possible_keys` | Các index MySQL *có thể* dùng | Rỗng → chưa có index phù hợp |
| `key` | Index thực tế được chọn | `NULL` → không dùng index |
| `key_len` | Số byte của index được dùng | Nhỏ hơn dự kiến → composite index chỉ dùng 1 phần |
| `ref` | Cột/const được so sánh với index | |
| `rows` | Số dòng optimizer ước lượng phải đọc | Càng nhỏ càng tốt |
| `filtered` | % dòng còn lại sau điều kiện `WHERE` | Thấp + `rows` lớn → đọc rất nhiều rồi mới lọc |
| `Extra` | Thông tin bổ sung | `filesort`, `temporary`, `Using index`... |

---

## 🏆 `type` — Thứ tự từ tốt nhất đến xấu nhất

| `type` | Ý nghĩa | Ví dụ |
|--------|---------|-------|
| `system` | Bảng chỉ có 1 dòng | |
| `const` | Tra cứu bằng PK / unique index, tối đa 1 dòng | `WHERE id = 1` |
| `eq_ref` | JOIN dùng PK/unique index, mỗi dòng bảng trước khớp 1 dòng bảng sau | `JOIN users u ON p.user_id = u.id` |
| `ref` | Dùng non-unique index, khớp nhiều dòng | `WHERE email = ?` có index thường |
| `range` | Scan một khoảng trong index | `WHERE id > 100 AND id < 200` |
| `index` | Scan toàn bộ index (không đọc bảng) | Thường vẫn chậm nếu bảng lớn |
| `ALL` | **Full table scan** | Không có index khả dụng |

**Quy tắc:** Query bình thường trên bảng lớn nên đạt tối thiểu `range` / `ref`.
`index` và `ALL` là tín hiệu cần thêm hoặc sửa index.

---

## 🔍 Các cờ `Extra` hay gặp

| `Extra` | Ý nghĩa | Đánh giá |
|---------|---------|----------|
| `Using index` | **Covering index** — trả lời query chỉ từ index, không đọc bảng | ✅ Tốt nhất |
| `Using where` | Lọc thêm sau khi đọc index/bảng | Bình thường |
| `Using index condition` | Index Condition Pushdown — đẩy điều kiện `WHERE` xuống storage engine | ✅ Thường tốt |
| `Using filesort` | Phải sort dữ liệu (không dùng được index cho `ORDER BY`) | ⚠️ Tốn CPU/memory |
| `Using temporary` | Tạo bảng tạm (thường do `GROUP BY` / `DISTINCT` / `UNION`) | ⚠️ Có thể rất tốn |
| `Using join buffer (hash join)` | JOIN không có index hỗ trợ | ⚠️ Kiểm tra index trên cột JOIN |
| `Impossible WHERE` | Điều kiện luôn sai, không đọc dòng nào | ✅ Optimizer đã loại sớm |
| `Select tables optimized away` | Trả lời từ metadata (vd `MAX(id)` trên PK index) | ✅ Rất nhanh |

---

## 🧪 Quy trình đọc EXPLAIN (5 bước)

1. **Nhìn `type` và `key`** của từng dòng → có full scan (`ALL`) hoặc `key = NULL` không?
2. **So `rows` với kích thước bảng** → optimizer đang đọc bao nhiêu % dữ liệu?
3. **Xem `Extra`** → có `Using filesort` / `Using temporary` không?
4. **Kiểm tra `key_len`** với index định nghĩa → composite index có bị bỏ qua cột nào không?
5. **Thử sửa và đo lại**: thêm index, viết lại query, rồi chạy `EXPLAIN ANALYZE` để so sánh.

---

## 💡 Ví dụ thực tế trong project

### 1. Tìm user theo email — chưa có index

```sql
EXPLAIN SELECT * FROM users WHERE email = 'test@example.com';
```

Kết quả điển hình:

```
type = ALL, key = NULL, rows ≈ 100000
```

→ Full table scan. Thêm index:

```sql
CREATE INDEX idx_users_email ON users(email);
```

Chạy lại:

```
type = ref, key = idx_users_email, rows ≈ 1
```

→ Từ quét 100.000 dòng xuống còn 1 dòng. (`npm run dev explain` minh hoạ đúng cặp này.)

### 2. JOIN posts → users

```sql
EXPLAIN SELECT p.*, u.username
FROM posts p
INNER JOIN users u ON p.user_id = u.id
LIMIT 10;
```

- `posts` thường `type = ALL` (không có index trên `user_id`) → thêm `INDEX (user_id)`.
- Với index trên `users.id` (PK), `u` sẽ có `type = eq_ref` — lý tưởng.

### 3. Lọc + sắp xếp

```sql
EXPLAIN SELECT id, title
FROM posts
WHERE user_id = 1 AND published = TRUE
ORDER BY created_at DESC
LIMIT 20;
```

Nếu thấy `Using filesort` → cân nhắc composite index
`(user_id, published, created_at)` để vừa lọc vừa sort theo thứ tự index.

### 4. EXPLAIN ANALYZE

```sql
EXPLAIN ANALYZE
SELECT id, title FROM posts WHERE user_id = 1 AND published = TRUE
ORDER BY created_at DESC LIMIT 20;
```

So sánh `(cost=...) (actual time=... rows=... loops=...)`:
`rows` ước lượng lệch nhiều so với `actual rows` → thống kê index cũ, chạy
`ANALYZE TABLE posts;` để optimizer cập nhật.

---

## ⚠️ Anti-patterns thường gặp

| Query | Vấn đề | Cách sửa |
|-------|--------|----------|
| `WHERE YEAR(created_at) = 2024` | Hàm trên cột indexed → index vô dụng | `WHERE created_at >= '2024-01-01' AND created_at < '2025-01-01'` |
| `WHERE name LIKE '%rust%'` | Wildcard đầu chuỗi → full scan | `LIKE 'rust%'` hoặc `FULLTEXT INDEX` + `MATCH ... AGAINST` |
| `WHERE active = 1` trên cột boolean | Selectivity thấp (chỉ ~2 giá trị) | Index composite với cột chọn lọc hơn |
| `WHERE id = '123'` (cột INT so với string) | Implicit conversion, có thể bỏ index | So sánh đúng kiểu dữ liệu |
| `SELECT *` | Đọc thêm cột, mất cơ hội covering index | Chỉ `SELECT` cột cần dùng |

---

## ✅ Checklist sau khi đọc EXPLAIN

- [ ] Không còn `type = ALL` trên bảng lớn (trừ khi thật sự cần đọc phần lớn dữ liệu)
- [ ] `key` khác `NULL` cho các điều kiện lọc chính
- [ ] `rows` ước lượng nhỏ so với tổng bảng
- [ ] Không có `Using filesort` / `Using temporary` ngoài ý muốn
- [ ] `key_len` cho thấy composite index được dùng đủ các cột
- [ ] `EXPLAIN ANALYZE` xác nhận cải thiện trên dữ liệu thật

---

## 📚 Tham khảo thêm

- `src/examples/01-explain-analysis.ts` — bộ ví dụ EXPLAIN chạy được
- `docs/index-strategy.md` — thiết kế index dựa trên kế hoạch thực thi
- `npm run benchmark` — đo mức cải thiện trước/sau
- [MySQL EXPLAIN Output](https://dev.mysql.com/doc/refman/8.0/en/explain-output.html)
- [Use The Index, Luke!](https://use-the-index-luke.com/)
