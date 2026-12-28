// Các hàm nghiệp vụ thuần cho thư viện câu lạc bộ đọc sách.

function normalizeCode(raw) {
  return String(raw || '').trim().toUpperCase();
}

function availableCopies(book, loans) {
  const borrowed = loans.filter(l => l.book === book.code && l.return_date === null).length;
  return book.copies - borrowed;
}

function formatBookLine(book, loans) {
  return `${book.code} | ${book.name} | ${book.author} | còn ${availableCopies(book, loans)}/${book.copies}`;
}

function isOverdueLoan(loan, now) {
  return loan.return_date === null && loan.due_date < now;
}

function nextLoanCode(loans) {
  let max = 0;
  for (const loan of loans) {
    const m = String(loan.code || '').match(/(\d+)$/);
    if (m) {
      const num = Number(m[1]);
      if (num > max) max = num;
    }
  }
  return 'PM' + String(max + 1).padStart(3, '0');
}

function unaccentText(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function searchBooks(books, keyword) {
  const needle = unaccentText(keyword);
  return books.filter(
    b => unaccentText(b.name).includes(needle) || unaccentText(b.author).includes(needle),
  );
}

module.exports = {
  normalizeCode,
  availableCopies,
  formatBookLine,
  isOverdueLoan,
  nextLoanCode,
  unaccentText,
  searchBooks,
};
