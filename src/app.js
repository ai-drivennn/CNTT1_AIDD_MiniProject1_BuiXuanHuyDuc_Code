// Thư viện câu lạc bộ đọc sách. Chạy: node src/app.js <lệnh> [tham số]
// Hợp đồng các lệnh (kết quả in ra, câu lỗi, mã thoát): docs/contract.md.
const { readData, writeData } = require('./store');
const { today, addDays, daysBetween, formatDate } = require('./dates');
const {
  normalizeCode,
  availableCopies,
  formatBookLine,
  isOverdueLoan,
  nextLoanCode,
  searchBooks,
} = require('./library');

const USAGE = [
  'Cách dùng:',
  '  node src/app.js books                           danh sách sách và số bản còn',
  '  node src/app.js borrow <mã sách> <mã bạn đọc>   tạo phiếu mượn, hạn trả sau 14 ngày',
  '  node src/app.js return <mã phiếu>               trả sách',
  '  node src/app.js overdue                         phiếu quá hạn chưa trả',
  '  node src/app.js search <từ khóa>                tìm sách theo tên hoặc tác giả (không cần dấu)',
];

function handleBooks() {
  const books = readData('books');
  const loans = readData('loans');
  return { code: 0, lines: books.map(b => formatBookLine(b, loans)) };
}

function handleBorrow(args) {
  const rawBook = String(args[0] || '').trim();
  const rawReader = String(args[1] || '').trim();
  if (!rawBook || !rawReader) {
    return { code: 1, errors: ['Cách dùng: node src/app.js borrow <mã sách> <mã bạn đọc>'] };
  }

  const books = readData('books');
  const bookCode = normalizeCode(rawBook);
  const book = books.find(b => normalizeCode(b.code) === bookCode);
  if (!book) {
    return { code: 1, errors: [`Không có sách ${rawBook}`] };
  }

  const readers = readData('readers');
  const readerCode = normalizeCode(rawReader);
  const reader = readers.find(r => normalizeCode(r.code) === readerCode);
  if (!reader) {
    return { code: 1, errors: [`Không có bạn đọc ${rawReader}`] };
  }

  const loans = readData('loans');
  const now = today();
  const readerLoans = loans.filter(l => l.reader === reader.code && l.return_date === null);
  if (readerLoans.some(l => isOverdueLoan(l, now))) {
    return { code: 1, errors: [`${reader.code} có sách quá hạn, cần trả trước khi mượn`] };
  }
  if (readerLoans.length >= 3) {
    return { code: 1, errors: [`${reader.code} đang mượn 3 cuốn, không mượn thêm được`] };
  }
  if (availableCopies(book, loans) <= 0) {
    return { code: 1, errors: [`Sách ${book.code} đã hết bản`] };
  }

  const dueDate = addDays(now, 14);
  const code = nextLoanCode(loans);
  loans.push({
    code,
    book: book.code,
    reader: reader.code,
    borrow_date: now,
    due_date: dueDate,
    return_date: null,
  });
  writeData('loans', loans);
  return {
    code: 0,
    lines: [`Đã tạo phiếu ${code}: ${book.code} cho ${reader.code}, hạn trả ${formatDate(dueDate)}`],
  };
}

function handleReturn(args) {
  const rawLoan = String(args[0] || '').trim();
  if (!rawLoan) {
    return { code: 1, errors: ['Cách dùng: node src/app.js return <mã phiếu>'] };
  }

  const loans = readData('loans');
  const loanCode = normalizeCode(rawLoan);
  const loan = loans.find(l => normalizeCode(l.code) === loanCode);
  if (!loan) {
    return { code: 1, errors: [`Không có phiếu ${rawLoan}`] };
  }
  if (loan.return_date !== null) {
    return { code: 1, errors: [`Phiếu ${loan.code} đã trả ngày ${formatDate(loan.return_date)}`] };
  }

  const now = today();
  loan.return_date = now;
  writeData('loans', loans);
  const lateDays = daysBetween(loan.due_date, now);
  const suffix = lateDays > 0 ? ` (trễ ${lateDays} ngày)` : '';
  return {
    code: 0,
    lines: [`Đã trả phiếu ${loan.code}: ${loan.book} của ${loan.reader}${suffix}`],
  };
}

function handleOverdue() {
  const loans = readData('loans');
  const now = today();
  const overdue = loans
    .filter(l => isOverdueLoan(l, now))
    .sort((a, b) => a.due_date.localeCompare(b.due_date) || a.code.localeCompare(b.code));
  if (!overdue.length) {
    return { code: 0, lines: ['Không có phiếu quá hạn'] };
  }
  const lines = overdue.map(l => {
    const lateDays = daysBetween(l.due_date, now);
    return `${l.code} | ${l.book} | ${l.reader} | hạn ${formatDate(l.due_date)} | trễ ${lateDays} ngày`;
  });
  return { code: 0, lines };
}

function handleSearch(args) {
  const rawKeyword = (args || []).join(' ').trim();
  if (!rawKeyword) {
    return { code: 1, errors: ['Cách dùng: node src/app.js search <từ khóa>'] };
  }
  const books = readData('books');
  const loans = readData('loans');
  const matched = searchBooks(books, rawKeyword);
  if (!matched.length) {
    return { code: 0, lines: [`Không tìm thấy sách nào khớp "${rawKeyword}"`] };
  }
  return { code: 0, lines: matched.map(b => formatBookLine(b, loans)) };
}

// Chạy một lệnh. params: mảng chữ sau "node src/app.js", ví dụ ['borrow', 'S03', 'BD05'].
// Trả { code: mã thoát, lines: các dòng in ra màn hình (console.log), errors: các dòng báo lỗi (console.error) }.
function run(params) {
  const [command, ...args] = params || [];
  if (command === 'books') return handleBooks();
  if (command === 'borrow') return handleBorrow(args);
  if (command === 'return') return handleReturn(args);
  if (command === 'overdue') return handleOverdue();
  if (command === 'search') return handleSearch(args);
  return { code: 1, errors: USAGE };
}

if (require.main === module) {
  const result = run(process.argv.slice(2));
  if (result.lines) console.log(result.lines.join('\n'));
  if (result.errors) console.error(result.errors.join('\n'));
  process.exitCode = result.code;
}

module.exports = { run, USAGE };
