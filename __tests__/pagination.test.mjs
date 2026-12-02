/**
 * __tests__/pagination.test.mjs
 *
 * Test cho lib/pagination.ts — chuẩn hoá response phân trang của 26 module API.
 *
 * Chạy: npm run test
 * (dùng node:test có sẵn, không cần cài thêm thư viện)
 *
 * BUG ĐÃ SỬA (test hồi quy):
 *   `normalizePaged` từng coi `data` là mảng cũng là "container" (vì
 *   typeof [] === "object"), nên envelope phẳng
 *   `{ page, pageSize, total, totalPages, data: [...] }` bị mất toàn bộ
 *   metadata: bảng luôn hiện trang 1, không có "Trang x/y", không chuyển trang.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { normalizePaged } from "../lib/pagination.ts";

test("nhóm A — envelope phẳng đầy đủ metadata", () => {
  const r = normalizePaged({
    page: 1,
    pageSize: 2,
    total: 34,
    totalPages: 17,
    data: [1, 2],
  });
  assert.deepEqual(r, {
    items: [1, 2],
    page: 1,
    pageSize: 2,
    total: 34,
    totalPages: 17,
    hasNext: true,
    hasTotal: true,
  });
});

test("nhóm A — trang cuối không còn trang sau", () => {
  const r = normalizePaged({ page: 17, pageSize: 2, total: 34, totalPages: 17, data: [33] });
  assert.equal(r.hasNext, false);
  assert.equal(r.page, 17);
  assert.equal(r.total, 34);
});

test("nhóm A — bảng rỗng giữ totalPages = 0", () => {
  const r = normalizePaged({ page: 1, pageSize: 10, total: 0, totalPages: 0, data: [] });
  assert.equal(r.total, 0);
  assert.equal(r.totalPages, 0);
  assert.equal(r.hasTotal, true);
});

test("nhóm B — chỉ có hasNext (không đếm được total)", () => {
  const r = normalizePaged({ page: 1, pageSize: 10, hasNext: true, data: [1] });
  assert.equal(r.hasTotal, false);
  assert.equal(r.hasNext, true);
  assert.equal(r.page, 1);
  assert.equal(r.pageSize, 10);
  // Ước lượng tối thiểu: còn trang sau => ít nhất page*pageSize + 1
  assert.equal(r.total, 11);
});

test("nhóm B — trang cuối ước lượng từ số item", () => {
  const r = normalizePaged({ page: 2, pageSize: 10, hasNext: false, data: [1, 2, 3] });
  assert.equal(r.total, 13);
  assert.equal(r.hasNext, false);
});

test("nhóm B — v3 đã có total/totalPages", () => {
  const r = normalizePaged({
    page: 1,
    pageSize: 2,
    hasNext: true,
    total: 91,
    totalPages: 46,
    data: [1, 2],
  });
  assert.equal(r.hasTotal, true);
  assert.equal(r.total, 91);
  assert.equal(r.totalPages, 46);
});

test("nhóm C — mảng trần", () => {
  const r = normalizePaged([{ a: 1 }, { a: 2 }]);
  assert.deepEqual(r.items, [{ a: 1 }, { a: 2 }]);
  assert.equal(r.total, 2);
  assert.equal(r.hasNext, false);
});

test("nhóm C — mảng rỗng", () => {
  const r = normalizePaged([]);
  assert.deepEqual(r.items, []);
  assert.equal(r.totalPages, 1);
  assert.equal(r.hasNext, false);
});

test("đầu vào null/undefined trả về rỗng an toàn", () => {
  for (const input of [null, undefined]) {
    const r = normalizePaged(input);
    assert.deepEqual(r.items, []);
    assert.equal(r.page, 1);
    assert.equal(r.total, 0);
    assert.equal(r.hasNext, false);
  }
});

test("container lồng 1 cấp — PascalCase", () => {
  const r = normalizePaged({
    data: { Page: 2, PageSize: 5, Total: 12, TotalPages: 3, Data: [1, 2] },
  });
  assert.equal(r.page, 2);
  assert.equal(r.pageSize, 5);
  assert.equal(r.total, 12);
  assert.equal(r.items.length, 2);
});

test("container lồng 1 cấp — lowercase", () => {
  const r = normalizePaged({
    data: { page: 2, pageSize: 5, total: 12, totalPages: 3, data: [1, 2] },
  });
  assert.equal(r.page, 2);
  assert.equal(r.total, 12);
});

test("PascalCase ở cấp ngoài", () => {
  const r = normalizePaged({ Page: 3, PageSize: 10, Total: 100, TotalPages: 10, Data: [1] });
  assert.equal(r.page, 3);
  assert.equal(r.total, 100);
  assert.equal(r.hasNext, true);
});

test("hỗ trợ key items", () => {
  const r = normalizePaged({ page: 1, pageSize: 10, total: 3, totalPages: 1, items: [1, 2, 3] });
  assert.deepEqual(r.items, [1, 2, 3]);
});

test("page = 0 được chuẩn hoá về 1", () => {
  assert.equal(normalizePaged({ page: 0, pageSize: 10, total: 5, data: [] }).page, 1);
});

test("pageSize = 0 dùng giá trị mặc định", () => {
  const r = normalizePaged({ page: 1, pageSize: 0, total: 5, data: [1] }, 25);
  assert.equal(r.pageSize, 25);
});

test("data là object của 1 record (không phải container) vẫn đọc metadata cấp ngoài", () => {
  const r = normalizePaged({
    page: 3,
    pageSize: 20,
    total: 91,
    totalPages: 5,
    data: { a: 1 },
  });
  assert.equal(r.page, 3);
  assert.equal(r.pageSize, 20);
  assert.equal(r.total, 91);
  assert.equal(r.totalPages, 5);
});
