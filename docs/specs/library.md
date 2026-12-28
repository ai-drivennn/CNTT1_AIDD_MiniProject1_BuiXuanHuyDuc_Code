# Spec: Quản lý thư viện câu lạc bộ đọc sách

Người duyệt: Bùi Xuân Huy Đức · Trạng thái: đã duyệt

## User story

Là chị Ngọc (người phụ trách thư viện câu lạc bộ Đọc sách), mình muốn có chương trình dòng lệnh quản lý mượn trả sách, theo dõi phiếu quá hạn và tìm nhanh sách theo từ khóa tên sách hoặc tác giả (không cần gõ dấu, không phân biệt hoa thường) kèm số bản còn lại, để thay thế sổ tay và trả lời ngay cho các bạn đọc còn hay hết sách.

## Các cách đã cân nhắc

- **Cách 1 (đã chọn):** Thêm một lệnh `search <từ khóa>` ghép toàn bộ tham số sau `search` bằng dấu cách, chuẩn hóa bỏ dấu tiếng Việt (kể cả `đ`/`Đ` thành `d`) và viết thường, khớp chuỗi con trên cả tên sách và tên tác giả, in kết quả theo đúng định dạng dòng của lệnh `books` để hiện luôn số bản còn.
- **Cách 2:** Tách hai lệnh riêng `search-title` và `search-author`. Loại bỏ vì chị Ngọc chỉ cần gõ một từ khóa bất kỳ (chủ đề hoặc tên tác giả) là ra ngay.

## Tiêu chí chấp nhận

### Hợp đồng 4 lệnh chuẩn (`docs/contract.md`)

1. Xem danh sách sách: `node scripts/try.js books` → in 8 dòng theo thứ tự trong books.json, gồm `S01 | Lập trình JavaScript cơ bản | Nguyễn Văn Hùng | còn 1/2`, `S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1`, `S08 | Toán rời rạc | Bùi Thanh Tâm | còn 1/2` → mã thoát 0.
2. Mượn sách hợp lệ và cập nhật số bản còn: `node scripts/try.js borrow S03 BD05 + books` → in `Đã tạo phiếu PM010: S03 cho BD05, hạn trả 01/01/2027` và dòng `S03 | Mạng máy tính nhập môn | Trần Quốc Bảo | còn 1/3` → mã thoát 0.
3. Mượn sách với mã viết thường: `node scripts/try.js borrow s03 bd05` → in `Đã tạo phiếu PM010: S03 cho BD05, hạn trả 01/01/2027` → mã thoát 0.
4. Mượn sách thiếu tham số: `node scripts/try.js borrow S01` → in `Cách dùng: node src/app.js borrow <mã sách> <mã bạn đọc>` ra stderr → mã thoát 1.
5. Mượn sách không tồn tại (giữ nguyên mã người dùng gõ): `node scripts/try.js borrow s99 BD01` → in `Không có sách s99` ra stderr → mã thoát 1.
6. Mượn sách khi không có bạn đọc: `node scripts/try.js borrow S01 BD09` → in `Không có bạn đọc BD09` ra stderr → mã thoát 1.
7. Mượn sách khi bạn đọc có phiếu quá hạn (ưu tiên kiểm trước lỗi hết sách): `node scripts/try.js borrow S02 BD04` → in `BD04 có sách quá hạn, cần trả trước khi mượn` ra stderr → mã thoát 1.
8. Mượn sách khi bạn đọc đang giữ 3 cuốn: `node scripts/try.js borrow S03 BD03` → in `BD03 đang mượn 3 cuốn, không mượn thêm được` ra stderr → mã thoát 1.
9. Mượn sách khi sách đã hết bản: `node scripts/try.js borrow S02 BD05` → in `Sách S02 đã hết bản` ra stderr → mã thoát 1.
10. Trả sách đúng hạn: `node scripts/try.js return PM004` → in `Đã trả phiếu PM004: S03 của BD03` → mã thoát 0.
11. Trả sách trễ hạn: `node scripts/try.js return PM003` → in `Đã trả phiếu PM003: S04 của BD04 (trễ 8 ngày)` → mã thoát 0.
12. Trả phiếu đã trả trước đó: `node scripts/try.js return PM001` → in `Phiếu PM001 đã trả ngày 02/12/2026` ra stderr → mã thoát 1.
13. Trả phiếu không tồn tại: `node scripts/try.js return PM999` → in `Không có phiếu PM999` ra stderr → mã thoát 1.
14. Xem phiếu quá hạn (hạn sớm trước; phiếu hạn đúng hôm nay như PM008 chưa quá hạn): `node scripts/try.js overdue` → in `PM003 | S04 | BD04 | hạn 10/12/2026 | trễ 8 ngày` và `PM009 | S07 | BD02 | hạn 15/12/2026 | trễ 3 ngày` → mã thoát 0.
15. Không còn phiếu quá hạn sau khi trả hết: `node scripts/try.js return PM003 + return PM009 + overdue` → in `Không có phiếu quá hạn` → mã thoát 0.

### Lệnh mới của phần mở (`search`)

16. Tìm sách theo chủ đề không dấu viết thường: `node scripts/try.js search mang` → in `S03 | Mạng máy tính nhập môn | Trần Quốc Bảo | còn 2/3` → mã thoát 0.
17. Tìm sách theo tên tác giả không dấu: `node scripts/try.js search hung` → in `S01 | Lập trình JavaScript cơ bản | Nguyễn Văn Hùng | còn 1/2` → mã thoát 0.
18. Tìm sách với từ khóa nhiều từ: `node scripts/try.js search du lieu` → in `S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1` và `S04 | Cơ sở dữ liệu | Phạm Thị Lan | còn 1/2` → mã thoát 0.
19. Tìm sách không khớp kết quả nào: `node scripts/try.js search python` → in `Không tìm thấy sách nào khớp "python"` → mã thoát 0.
20. Lệnh tìm kiếm thiếu từ khóa: `node scripts/try.js search` → in `Cách dùng: node src/app.js search <từ khóa>` ra stderr → mã thoát 1.

## Ngoài phạm vi

- Không làm lệnh thêm, sửa, xóa đầu sách trong `books.json` (chị Ngọc tự sửa tệp khi cần).
- Không làm lệnh thêm, sửa, xóa bạn đọc trong `readers.json`.
- Không phân trang, không sắp xếp tùy biến kết quả tìm kiếm (giữ nguyên thứ tự trong `books.json`).
- Không xây dựng giao diện web hay lưu cơ sở dữ liệu ngoài các tệp JSON trong `data/`.
