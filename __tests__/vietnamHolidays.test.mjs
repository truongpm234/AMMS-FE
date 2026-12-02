/**
 * __tests__/vietnamHolidays.test.mjs
 *
 * Test cho utils/vietnamHolidays.ts — ngày lễ VN dùng để tính lịch sản xuất
 * và ngày giao hàng.
 *
 * Chạy: npm run test
 *
 * BUG ĐÃ SỬA (test hồi quy):
 *   Bảng ngày Tết / Giỗ tổ chỉ có tới 2026 nên từ 2027 trở đi hàm trả về đúng
 *   4 ngày lễ dương lịch — Tết và Giỗ tổ bị coi là ngày làm việc bình thường.
 *   Nay đã bổ sung 2027–2028 và có console.warn khi vượt quá năm hỗ trợ.
 */
import test from "node:test";
import assert from "node:assert/strict";
import dayjs from "dayjs";
import {
  getVietnamHolidays,
  isVietnamHoliday,
  LAST_SUPPORTED_HOLIDAY_YEAR,
} from "../utils/vietnamHolidays.ts";

test("ngày lễ dương lịch cố định", () => {
  assert.equal(isVietnamHoliday(dayjs("2026-01-01")), true); // Tết Dương lịch
  assert.equal(isVietnamHoliday(dayjs("2026-04-30")), true); // Giải phóng
  assert.equal(isVietnamHoliday(dayjs("2026-05-01")), true); // Lao động
  assert.equal(isVietnamHoliday(dayjs("2026-09-02")), true); // Quốc khánh
  assert.equal(isVietnamHoliday(dayjs("2026-09-03")), false);
});

test("Tết Âm lịch 2026", () => {
  assert.equal(isVietnamHoliday(dayjs("2026-02-17")), true);
  assert.equal(isVietnamHoliday(dayjs("2026-02-18")), true);
  assert.equal(isVietnamHoliday(dayjs("2026-02-16")), false);
});

test("Giỗ tổ Hùng Vương 2026", () => {
  assert.equal(isVietnamHoliday(dayjs("2026-04-26")), true);
});

test("năm 2027 vẫn có đủ Tết và Giỗ tổ", () => {
  const holidays = getVietnamHolidays(2027);
  const lunar = holidays.filter((h) => h.type === "lunar");
  assert.equal(lunar.length, 4, "2027 phải có 3 ngày Tết + 1 ngày Giỗ tổ");
  assert.equal(isVietnamHoliday(dayjs("2027-02-06")), true);
  assert.equal(isVietnamHoliday(dayjs("2027-04-16")), true);
});

test("mọi năm được hỗ trợ đều có 8 ngày lễ", () => {
  for (let year = 2024; year <= LAST_SUPPORTED_HOLIDAY_YEAR; year++) {
    const holidays = getVietnamHolidays(year);
    assert.equal(holidays.length, 8, "năm " + year + " phải có 8 ngày lễ");
  }
});

test("không trùng ngày lễ trong cùng một năm", () => {
  for (let year = 2024; year <= LAST_SUPPORTED_HOLIDAY_YEAR; year++) {
    const dates = getVietnamHolidays(year).map((h) => h.date);
    assert.equal(new Set(dates).size, dates.length, "năm " + year + " bị trùng ngày lễ");
  }
});

test("định dạng ngày luôn là YYYY-MM-DD", () => {
  for (const h of getVietnamHolidays(2026)) {
    assert.match(h.date, /^\d{4}-\d{2}-\d{2}$/, h.name);
  }
});

test("chấp nhận cả Date và dayjs", () => {
  assert.equal(isVietnamHoliday(new Date(2026, 0, 1)), true);
  assert.equal(isVietnamHoliday(dayjs("2026-01-01")), true);
});
