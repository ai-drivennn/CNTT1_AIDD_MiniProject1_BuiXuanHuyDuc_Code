# Plan: Quản lý thư viện câu lạc bộ đọc sách

**Spec:** `docs/specs/library.md`

### Task 1: Hàm tiện ích thư viện và lệnh `books`

**Files:**
- Create: `src/library.js`
- Modify: `src/app.js`

**Interfaces:**
- Consumes: `readData` từ `src/store.js`
- Produces: `normalizeCode`, `availableCopies`, `formatBookLine`, `nextLoanCode`, `isOverdueLoan` từ `src/library.js`; nhánh lệnh `books` trong `run` của `src/app.js`

**Steps:**
1. Tạo `src/library.js` chứa các hàm thuần: `normalizeCode(raw)` (cắt khoảng trắng hai đầu, chuyển chữ hoa), `availableCopies(book, loans)` (`book.copies` trừ số phiếu có `book === book.code && return_date === null`), `formatBookLine(book, loans)` (`<code > | <name> | <author> | còn <còn>/<copies>`), `isOverdueLoan(loan, now)` (`loan.return_date === null && loan.due_date < now`), và `nextLoanCode(loans)` (số lớn nhất cộng 1, đệm 3 chữ số dạng `PM010`).
2. Cập nhật `run(params)` trong `src/app.js` để tách tên lệnh, xử lý lệnh `books` đọc `books` và `loans` qua `readData`, trả về `{ code: 0, lines }` theo thứ tự trong `books.json`; lệnh trống hoặc lệnh lạ vẫn trả `{ code: 1, errors: USAGE }`.
3. Kiểm tra bằng các lệnh dưới đây rồi dừng để đọc `git diff`.

- Run: `node scripts/try.js books`
- Expected:
```text
S01 | Lập trình JavaScript cơ bản | Nguyễn Văn Hùng | còn 1/2
S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1
S03 | Mạng máy tính nhập môn | Trần Quốc Bảo | còn 2/3
S04 | Cơ sở dữ liệu | Phạm Thị Lan | còn 1/2
S05 | Kỹ năng thuyết trình | Đỗ Hoàng Yến | còn 1/1
S06 | Git cho người mới | Vũ Đức Anh | còn 1/2
S07 | Thiết kế giao diện web | Hoàng Mai Phương | còn 0/1
S08 | Toán rời rạc | Bùi Thanh Tâm | còn 1/2
mã thoát 0
```

- Run: `npm test`
- Expected: 3/18 ca qua (gồm `books`, không gõ lệnh, lệnh lạ).

### Task 2: Lệnh `borrow` tạo phiếu mượn và kiểm tra đầu vào cơ bản

**Files:**
- Modify: `src/app.js`

**Interfaces:**
- Consumes: `normalizeCode`, `nextLoanCode` từ Task 1 (`src/library.js`); `readData`, `writeData` từ `src/store.js`; `today`, `addDays`, `formatDate` từ `src/dates.js`
- Produces: hàm `handleBorrow(args)` xử lý kiểm tra thiếu tham số, tìm sách, tìm bạn đọc và ghi phiếu mới vào `loans.json`

**Steps:**
1. Trong `src/app.js`, thêm xử lý cho lệnh `borrow`: kiểm tra thiếu mã sách hoặc mã bạn đọc → trả `{ code: 1, errors: ['Cách dùng: node src/app.js borrow <mã sách> <mã bạn đọc>'] }`.
2. Cắt khoảng trắng hai đầu ở mã người dùng nhập; tra cứu không phân biệt hoa thường bằng `normalizeCode`:
   - Không có sách → `{ code: 1, errors: ['Không có sách ' + rawBook] }`.
   - Không có bạn đọc → `{ code: 1, errors: ['Không có bạn đọc ' + rawReader] }`.
3. Tạo phiếu mới với `code: nextLoanCode(loans)`, `book: book.code`, `reader: reader.code`, `borrow_date: now`, `due_date: addDays(now, 14)`, `return_date: null`; lưu qua `writeData('loans', loans)` và trả `{ code: 0, lines: ['Đã tạo phiếu ...'] }`.
4. Chạy lệnh kiểm rồi dừng để đọc `git diff`.

- Run: `node scripts/try.js borrow S03 BD05 + books`
- Expected: in `Đã tạo phiếu PM010: S03 cho BD05, hạn trả 01/01/2027` (mã thoát 0) và dòng `S03 | Mạng máy tính nhập môn | Trần Quốc Bảo | còn 1/3` (mã thoát 0).

- Run: `node scripts/try.js borrow s03 bd05`
- Expected: `Đã tạo phiếu PM010: S03 cho BD05, hạn trả 01/01/2027` và `mã thoát 0`.

- Run: `node scripts/try.js borrow S01`
- Expected: `Cách dùng: node src/app.js borrow <mã sách> <mã bạn đọc>` và `mã thoát 1`.

- Run: `node scripts/try.js borrow s99 BD01`
- Expected: `Không có sách s99` và `mã thoát 1`.

- Run: `node scripts/try.js borrow S01 BD09`
- Expected: `Không có bạn đọc BD09` và `mã thoát 1`.

### Task 3: Ba quy định ràng buộc khi mượn sách trong lệnh `borrow`

**Files:**
- Modify: `src/app.js`

**Interfaces:**
- Consumes: `isOverdueLoan`, `availableCopies` từ Task 1 (`src/library.js`); `handleBorrow` từ Task 2 (`src/app.js`)
- Produces: kiểm tra đủ 3 ràng buộc nghiệp vụ của `borrow` theo đúng thứ tự ưu tiên trong `docs/contract.md`

**Steps:**
1. Trong `handleBorrow` của `src/app.js`, sau khi xác nhận có sách và có bạn đọc, thêm 3 bước kiểm tra trước khi ghi dữ liệu theo đúng thứ tự:
   - Bước 4: bạn đọc có ít nhất một phiếu thỏa `isOverdueLoan(loan, now)` → trả `{ code: 1, errors: [reader.code + ' có sách quá hạn, cần trả trước khi mượn'] }`.
   - Bước 5: số phiếu chưa trả của bạn đọc `>= 3` → trả `{ code: 1, errors: [reader.code + ' đang mượn 3 cuốn, không mượn thêm được'] }`.
   - Bước 6: `availableCopies(book, loans) <= 0` → trả `{ code: 1, errors: ['Sách ' + book.code + ' đã hết bản'] }`.
2. Đảm bảo không gọi `writeData` khi rơi vào bất kỳ nhánh lỗi nào.
3. Chạy các lệnh kiểm rồi dừng để đọc `git diff`.

- Run: `node scripts/try.js borrow S02 BD04`
- Expected: `BD04 có sách quá hạn, cần trả trước khi mượn` và `mã thoát 1`.

- Run: `node scripts/try.js borrow S03 BD03`
- Expected: `BD03 đang mượn 3 cuốn, không mượn thêm được` và `mã thoát 1`.

- Run: `node scripts/try.js borrow S02 BD05 + books`
- Expected: lệnh đầu in `Sách S02 đã hết bản` (`mã thoát 1`), lệnh `books` vẫn in `S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1` (`mã thoát 0`).

- Run: `npm test`
- Expected: 12/18 ca qua (toàn bộ ca `books`, `borrow` và cách dùng).

### Task 4: Lệnh `return` trả sách đúng hạn và trễ hạn

**Files:**
- Modify: `src/app.js`

**Interfaces:**
- Consumes: `normalizeCode` từ Task 1 (`src/library.js`); `readData`, `writeData` từ `src/store.js`; `today`, `daysBetween`, `formatDate` từ `src/dates.js`
- Produces: hàm `handleReturn(args)` và nhánh lệnh `return` trong `run` của `src/app.js`

**Steps:**
1. Trong `src/app.js`, thêm `handleReturn(args)` kiểm tra lỗi theo đúng thứ tự:
   - Thiếu mã phiếu → `{ code: 1, errors: ['Cách dùng: node src/app.js return <mã phiếu>'] }`.
   - Không có phiếu (tra cứu không phân biệt hoa thường) → `{ code: 1, errors: ['Không có phiếu ' + rawLoan] }`.
   - Phiếu đã trả (`loan.return_date !== null`) → `{ code: 1, errors: ['Phiếu ' + loan.code + ' đã trả ngày ' + formatDate(loan.return_date)] }`.
2. Khi hợp lệ: gán `loan.return_date = today()`, lưu qua `writeData('loans', loans)`; tính `lateDays = daysBetween(loan.due_date, now)`; nếu `lateDays > 0` in `Đã trả phiếu <code >: <book> của <reader> (trễ <n> ngày)`, ngược lại in `Đã trả phiếu <code>: <book> của <reader>`.
3. Chạy các lệnh kiểm rồi dừng để đọc `git diff`.

- Run: `node scripts/try.js return PM004`
- Expected: `Đã trả phiếu PM004: S03 của BD03` và `mã thoát 0`.

- Run: `node scripts/try.js return PM003`
- Expected: `Đã trả phiếu PM003: S04 của BD04 (trễ 8 ngày)` và `mã thoát 0`.

- Run: `node scripts/try.js return PM001`
- Expected: `Phiếu PM001 đã trả ngày 02/12/2026` và `mã thoát 1`.

- Run: `node scripts/try.js return PM999`
- Expected: `Không có phiếu PM999` và `mã thoát 1`.

- Run: `npm test`
- Expected: 16/18 ca qua (chỉ còn 2 ca `overdue`).

### Task 5: Lệnh `overdue` liệt kê phiếu quá hạn

**Files:**
- Modify: `src/app.js`

**Interfaces:**
- Consumes: `isOverdueLoan` từ Task 1 (`src/library.js`); `readData` từ `src/store.js`; `today`, `daysBetween`, `formatDate` từ `src/dates.js`
- Produces: hàm `handleOverdue()` và nhánh lệnh `overdue` trong `run` của `src/app.js`

**Steps:**
1. Trong `src/app.js`, thêm `handleOverdue()` lọc các phiếu thỏa `isOverdueLoan(loan, today())`, sắp xếp theo `due_date` tăng dần, nếu cùng `due_date` thì theo `code` tăng dần.
2. Nếu không có phiếu quá hạn, trả `{ code: 0, lines: ['Không có phiếu quá hạn'] }`. Ngược lại định dạng từng dòng `<code > | <book> | <reader> | hạn <formatDate(due_date)> | trễ <daysBetween(due_date, now)> ngày`.
3. Chạy các lệnh kiểm và `npm test`, rồi dừng để đọc `git diff`.

- Run: `node scripts/try.js overdue`
- Expected:
```text
PM003 | S04 | BD04 | hạn 10/12/2026 | trễ 8 ngày
PM009 | S07 | BD02 | hạn 15/12/2026 | trễ 3 ngày
mã thoát 0
```

- Run: `node scripts/try.js return PM003 + return PM009 + overdue`
- Expected: lệnh cuối in `Không có phiếu quá hạn` và `mã thoát 0`.

- Run: `npm test`
- Expected: 18/18 ca qua (pass 18, fail 0).

### Task 6: Lệnh mở rộng `search` tìm sách không dấu theo tên hoặc tác giả

**Files:**
- Modify: `src/library.js`
- Modify: `src/app.js`
- Modify: `AGENTS.md`

**Interfaces:**
- Consumes: `formatBookLine` từ Task 1 (`src/library.js`); `readData` từ `src/store.js`
- Produces: `unaccentText`, `searchBooks` trong `src/library.js`; hàm `handleSearch(args)` và dòng `search` trong `USAGE` của `src/app.js`

**Steps:**
1. Trong `src/library.js`, thêm `unaccentText(text)` (chuẩn hóa NFD, bỏ dấu thanh/mũ, đổi `đ`/`Đ` thành `d`, chuyển chữ thường, gom khoảng trắng) và `searchBooks(books, keyword)` lọc các sách có `unaccentText(book.name)` hoặc `unaccentText(book.author)` chứa `unaccentText(keyword)` theo đúng thứ tự trong `books.json`.
2. Trong `src/app.js`, thêm dòng `search <từ khóa>` vào `USAGE` và thêm `handleSearch(args)`: ghép `args.join(' ').trim()`, nếu rỗng trả `{ code: 1, errors: ['Cách dùng: node src/app.js search <từ khóa>'] }`; nếu không có sách khớp trả `{ code: 0, lines: ['Không tìm thấy sách nào khớp "' + rawKeyword + '"'] }`; ngược lại trả danh sách dòng `formatBookLine(book, loans)` với mã thoát `0`.
3. Thêm lệnh `node scripts/try.js search mang` vào mục `## Lệnh` của `AGENTS.md`.
4. Chạy các lệnh kiểm và `npm test`, rồi dừng để đọc `git diff`.

- Run: `node scripts/try.js search mang`
- Expected: `S03 | Mạng máy tính nhập môn | Trần Quốc Bảo | còn 2/3` và `mã thoát 0`.

- Run: `node scripts/try.js search hung`
- Expected: `S01 | Lập trình JavaScript cơ bản | Nguyễn Văn Hùng | còn 1/2` và `mã thoát 0`.

- Run: `node scripts/try.js search du lieu`
- Expected:
```text
S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1
S04 | Cơ sở dữ liệu | Phạm Thị Lan | còn 1/2
mã thoát 0
```

- Run: `node scripts/try.js search python`
- Expected: `Không tìm thấy sách nào khớp "python"` và `mã thoát 0`.

- Run: `node scripts/try.js search`
- Expected: `Cách dùng: node src/app.js search <từ khóa>` và `mã thoát 1`.

- Run: `npm test`
- Expected: 18/18 ca qua (pass 18, fail 0).
