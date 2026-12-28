# Quy ước dự án: Thư viện câu lạc bộ đọc sách (`library`)

## Lệnh

- Chạy bộ test hợp đồng: `npm test`
- Chạy ứng dụng trực tiếp: `node src/app.js <lệnh> [tham số]`
- Thử lệnh trên bản sao dữ liệu (hôm nay mặc định 18/12/2026, không đổi dữ liệu thật):
  - `node scripts/try.js books`
  - `node scripts/try.js borrow S03 BD05`
  - `node scripts/try.js return PM004`
  - `node scripts/try.js overdue`
  - `node scripts/try.js search mang`

## Cấu trúc thư mục

- `src/app.js`: điểm vào CLI, hàm `run(params)` và khối hướng dẫn `USAGE`.
- `src/store.js`: `readData(name)` và `writeData(name, data)` đọc/ghi JSON theo `APP_DATA` hoặc `data/`.
- `src/dates.js`: các hàm ngày UTC (`today`, `isDate`, `addDays`, `daysBetween`, `formatDate`, `weekday`).
- `data/`: dữ liệu thật (`books.json`, `readers.json`, `loans.json`), không sửa tay.
- `docs/contract.md`: hợp đồng cố định của 4 lệnh chuẩn.
- `scripts/try.js`: chạy thử nhiều lệnh (nối bằng `+`) trên bản sao dữ liệu.
- `test/contract.test.js`: bộ 18 ca test hợp đồng gốc.

## Quy ước code

- Dùng Node.js thuần, chuẩn CommonJS (`require` / `module.exports`), không cài thêm gói npm.
- Mọi thao tác đọc/ghi dữ liệu đều đi qua `readData` và `writeData` trong `src/store.js`.
- Mọi thao tác lấy ngày hôm nay và tính/định dạng ngày đều đi qua `today()`, `addDays()`, `daysBetween()`, `formatDate()` trong `src/dates.js`.
- Kết quả hợp lệ in ra `console.log` với mã thoát `0`; lỗi người dùng in đúng một câu ra `console.error`, không in `console.log`, mã thoát `1` và không làm thay đổi dữ liệu.
- Mã sách, mã bạn đọc, mã phiếu đầu vào bỏ khoảng trắng hai đầu và không phân biệt hoa thường; đầu ra thành công luôn dùng mã viết hoa trong dữ liệu, câu lỗi "Không có ..." giữ nguyên chữ người dùng nhập (đã bỏ khoảng trắng hai đầu).
- Mọi câu in ra, câu lỗi và thứ tự kiểm lỗi phải khớp từng chữ với `docs/contract.md`.

## Không được làm

- Không sửa tay bất kỳ tệp nào trong `data/`.
- Không sửa `docs/contract.md`, `test/contract.test.js`, `scripts/try.js` và `package.json`.
- Không cài gói npm mới hoặc tạo `node_modules/`.
- Không tự chạy `git add` hoặc `git commit`.
