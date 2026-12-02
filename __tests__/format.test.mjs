/**
 * __tests__/format.test.mjs
 *
 * Test cho utils/format.ts — format số kiểu Việt Nam & ngày.
 *
 * Chạy: npm run test
 *
 * BUG ĐÃ SỬA (test hồi quy):
 *   `formatVietnameseNumber` từng xoá TOÀN BỘ dấu "." rồi parseFloat, nên số
 *   thập phân bị hiểu sai hoàn toàn:
 *     1.5    -> "15"        (đúng: "1,5")
 *     0.018  -> "18"        (đúng: "0,018")   <- định mức mực, sai 1000 lần
 *     1234.56 -> "123.456"  (đúng: "1.234,56")
 *   Cùng lỗi này tồn tại ở bản sao trong components/Input/FloatingInput.tsx
 *   (cả chiều hiển thị và chiều parse khi user gõ) — nay dùng chung 1 nguồn.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { formatVietnameseNumber, formatDate } from "../utils/format.ts";

test("số nguyên — phân cách nghìn bằng dấu chấm", () => {
  assert.equal(formatVietnameseNumber(0), "0");
  assert.equal(formatVietnameseNumber(1000), "1.000");
  assert.equal(formatVietnameseNumber(1234567), "1.234.567");
  assert.equal(formatVietnameseNumber(-1000), "-1.000");
});

test("số thập phân — KHÔNG được mất dấu thập phân", () => {
  assert.equal(formatVietnameseNumber(1.5), "1,5");
  assert.equal(formatVietnameseNumber(0.5), "0,5");
  assert.equal(formatVietnameseNumber(12.75), "12,75");
  assert.equal(formatVietnameseNumber(0.018), "0,018");
  assert.equal(formatVietnameseNumber(1234.56), "1.234,56");
});

test("chuỗi số thập phân", () => {
  assert.equal(formatVietnameseNumber("1.5"), "1,5");
  assert.equal(formatVietnameseNumber("0.018"), "0,018");
  assert.equal(formatVietnameseNumber("1,5"), "1,5");
});

test("chuỗi đã có định dạng Việt Nam", () => {
  assert.equal(formatVietnameseNumber("1.000"), "1.000");
  assert.equal(formatVietnameseNumber("1.234,56"), "1.234,56");
  assert.equal(formatVietnameseNumber("1234,56"), "1.234,56");
  assert.equal(formatVietnameseNumber("1234567"), "1.234.567");
});

test("giá trị rỗng / không hợp lệ trả chuỗi rỗng", () => {
  assert.equal(formatVietnameseNumber(""), "");
  assert.equal(formatVietnameseNumber("   "), "");
  assert.equal(formatVietnameseNumber(null), "");
  assert.equal(formatVietnameseNumber(undefined), "");
  assert.equal(formatVietnameseNumber("abc"), "");
});

test("formatDate theo dd/mm/yyyy", () => {
  assert.equal(formatDate("2026-01-15"), "15/01/2026");
  assert.equal(formatDate("2026-12-31"), "31/12/2026");
});
