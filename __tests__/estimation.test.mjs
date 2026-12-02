/**
 * __tests__/estimation.test.mjs
 *
 * Test cho lib/estimationUtils.ts — tính báo giá (NUp, số tờ, chi phí giấy/mực,
 * công đoạn, phí gấp).
 *
 * Chạy: npm run test
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateNUp,
  calculateBaseSheets,
  calculatePrintSize,
  calculatePrintArea,
  calculateTotalPrintArea,
  calculatePaperCost,
  calculateInkCost,
  calculateOverheadCost,
  roundToThousands,
  calculateRushFee,
  calculateProductionDays,
  formatProcess,
  formatCoatingType,
  getProductTypeCode,
} from "../lib/estimationUtils.ts";

// ── NUp: số con in được trên một tờ ──────────────────────────────────────
test("calculateNUp — chọn chiều xếp có lợi hơn", () => {
  assert.equal(calculateNUp(1000, 1000, 500, 500), 4);
  assert.equal(calculateNUp(1000, 1000, 250, 500), 8);
  assert.equal(calculateNUp(790, 1090, 650, 950), 1);
  // Không xoay được: 500x600 không vừa khổ 1000x500
  assert.equal(calculateNUp(1000, 500, 600, 600), 0);
});

test("calculateNUp — thiếu tham số trả 0 (không throw)", () => {
  assert.equal(calculateNUp(0, 1090, 650, 950), 0);
  assert.equal(calculateNUp(790, 0, 650, 950), 0);
  assert.equal(calculateNUp(790, 1090, 0, 950), 0);
});

// ── Số tờ cần in ─────────────────────────────────────────────────────────
test("calculateBaseSheets — làm tròn lên", () => {
  assert.equal(calculateBaseSheets(1000, 4), 250);
  assert.equal(calculateBaseSheets(1001, 4), 251);
  assert.equal(calculateBaseSheets(999, 4), 250);
});

test("calculateBaseSheets — nUp 0 không chia cho 0", () => {
  assert.equal(calculateBaseSheets(1000, 0), 0);
  assert.equal(calculateBaseSheets(0, 4), 0);
});

// ── Kích thước bản in ────────────────────────────────────────────────────
test("calculatePrintSize — dòng gạch", () => {
  const g = calculatePrintSize(300, 200, 100, 20, 3, false, "GACH_1MAU");
  assert.equal(g.print_width_mm, 300 + 200 + 6);
  assert.equal(g.print_length_mm, 200 + 200 + 6);
});

test("calculatePrintSize — hộp 1 mặt / 2 mặt", () => {
  const oneSide = calculatePrintSize(300, 200, 100, 20, 3, true, "HOP_MAU");
  assert.equal(oneSide.print_width_mm, 2 * (300 + 200) + 20 + 6);
  assert.equal(oneSide.print_length_mm, 200 + 100 + 6);

  const twoSide = calculatePrintSize(300, 200, 100, 20, 3, false, "HOP_MAU");
  assert.equal(twoSide.print_length_mm, 2 * 200 + 100 + 6);
});

test("calculatePrintSize — keo dán 0 dùng mặc định 20mm", () => {
  const r = calculatePrintSize(300, 200, 100, 0, 3, true, "HOP_MAU");
  assert.equal(r.print_width_mm, 2 * (300 + 200) + 20 + 6);
});

// ── Diện tích & chi phí ──────────────────────────────────────────────────
test("diện tích in đổi mm sang m2", () => {
  assert.equal(calculatePrintArea(1000, 1000), 1);
  assert.equal(calculatePrintArea(500, 1000), 0.5);
  assert.equal(calculateTotalPrintArea(0.5, 100), 50);
});

test("chi phí giấy = số tờ x đơn giá", () => {
  assert.equal(calculatePaperCost(1000, 5000), 5000000);
});

test("chi phí mực — định mức theo loại sản phẩm", () => {
  const hopMau = calculateInkCost("HOP_MAU", 10);
  assert.equal(hopMau.rate, 0.018);
  assert.equal(hopMau.weight, 0.18);
  assert.equal(hopMau.cost, 0.18 * 150000);

  assert.equal(calculateInkCost("GACH_1MAU", 10).rate, 0.02);
  assert.equal(calculateInkCost("GACH_XUAT_KHAU_DON_GIAN", 10).rate, 0.015);
  assert.equal(calculateInkCost("GACH_NOI_DIA_4SP", 10).rate, 0.025);
  assert.equal(calculateInkCost("GACH_XUAT_KHAU_TERACON", 10).rate, 0.025);
});

test("chi phí chung (overhead)", () => {
  assert.equal(calculateOverheadCost(1000000), 50000); // mặc định 5%
  assert.equal(calculateOverheadCost(1000000, 10), 100000);
  assert.equal(calculateOverheadCost(1000000, 0), 0);
});

test("làm tròn nghìn", () => {
  assert.equal(roundToThousands(1499), 1000);
  assert.equal(roundToThousands(1500), 2000);
  assert.equal(roundToThousands(999999), 1000000);
  assert.equal(roundToThousands(0), 0);
});

// ── Thời gian sản xuất ───────────────────────────────────────────────────
test("calculateProductionDays — không có máy thì mặc định 5 ngày", () => {
  assert.equal(calculateProductionDays(1000, 500, ["IN"]), 5);
  assert.equal(calculateProductionDays(1000, 500, ["IN"], []), 5);
});

test("calculateProductionDays — buffer 30%, kẹp 2..30 ngày", () => {
  const machines = [
    { is_active: true, process_name: "Máy In", daily_capacity: 1000 },
    { is_active: true, process_name: "Máy Bế", daily_capacity: 5000 },
  ];
  assert.equal(calculateProductionDays(1000, 500, ["IN"], machines), 2);
  assert.equal(calculateProductionDays(10000, 500, ["IN"], machines), 13);
  assert.equal(calculateProductionDays(100000, 500, ["IN"], machines), 30);
});

// ── Phí gấp ──────────────────────────────────────────────────────────────
const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
};

test("calculateRushFee — giao sau ngày hoàn thành dự kiến thì không phụ phí", () => {
  const r = calculateRushFee(10, daysFromNow(20), 10000000);
  assert.equal(r.isRush, false);
  assert.equal(r.rushAmount, 0);
});

test("calculateRushFee — giao sớm nhiều ngày tính 40%", () => {
  const r = calculateRushFee(10, daysFromNow(5), 10000000);
  assert.equal(r.isRush, true);
  assert.equal(r.rushPercent, 40);
  assert.equal(r.rushAmount, 4000000);
});

test("calculateRushFee — giao sớm 2 ngày tính 20%", () => {
  const r = calculateRushFee(10, daysFromNow(8), 10000000);
  assert.equal(r.rushPercent, 20);
  assert.equal(r.rushAmount, 2000000);
});

// ── Format ───────────────────────────────────────────────────────────────
test("formatProcess", () => {
  assert.equal(formatProcess(" in "), "In");
  assert.equal(formatProcess("CAT"), "Cắt");
  assert.equal(formatProcess("CAN_MANG"), "Cán màng");
  assert.equal(formatProcess(null), "Không xác định");
});

test("formatCoatingType", () => {
  assert.equal(formatCoatingType("KEO_NUOC"), "Keo nước");
  assert.equal(formatCoatingType("KEO_DAU"), "Keo dầu");
  assert.equal(formatCoatingType("NONE"), "Không");
  assert.equal(formatCoatingType(null), "Không");
});

test("getProductTypeCode — chỉ HOP_MAU/VO_HOP_GACH lấy form", () => {
  assert.equal(getProductTypeCode("HOP_MAU", "HOP_MAU_2LUOT"), "HOP_MAU_2LUOT");
  assert.equal(getProductTypeCode("VO_HOP_GACH", "VO_HOP_GACH_A"), "VO_HOP_GACH_A");
  assert.equal(getProductTypeCode("GACH_1MAU", "bo-qua"), "GACH_1MAU");
});
