/**
 * __tests__/statuses.test.mjs
 *
 * Test cho lib/statuses.ts — nhãn/màu badge và luật thứ tự 9 công đoạn.
 *
 * Chạy: npm run test
 *
 * BUG ĐÃ SỬA (test hồi quy):
 *   `canProcessRun` từng viết `if (idx <= 0) return { allowed: true }`, nên mã
 *   công đoạn KHÔNG tồn tại ("XYZ", "") có idx = -1 cũng được coi là bước đầu
 *   và cho phép chạy — phá vỡ ràng buộc "chỉ làm bước N khi N-1 đã xong".
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  getStatusLabel,
  getStatusColor,
  canCancelRequest,
  isRequestClosed,
  canProcessRun,
  PROCESS_ORDER,
  PROCESS_LABELS,
} from "../lib/statuses.ts";

test("nhãn status — BE dùng cả Cancel và Cancelled", () => {
  assert.equal(getStatusLabel("Cancel"), "Đã huỷ");
  assert.equal(getStatusLabel("Cancelled"), "Đã huỷ");
  assert.equal(getStatusLabel("CANCEL"), "Đã huỷ");
});

test("nhãn status — phân biệt Declined và Rejected", () => {
  assert.equal(getStatusLabel("Declined"), "Đã từ chối"); // duyệt nội bộ
  assert.equal(getStatusLabel("Rejected"), "Từ chối"); // khách từ chối deal
});

test("nhãn status — không phân biệt hoa thường, khoảng trắng, gạch dưới", () => {
  assert.equal(getStatusLabel("PendingPaid"), "Chờ thanh toán");
  assert.equal(getStatusLabel("Pending Paid"), "Chờ thanh toán");
  assert.equal(getStatusLabel("pending_paid"), "Chờ thanh toán");
  assert.equal(getStatusLabel("InProcessing"), "Đang sản xuất");
  assert.equal(getStatusLabel("in_processing"), "Đang sản xuất");
});

test("nhãn status — giá trị rỗng và giá trị lạ", () => {
  assert.equal(getStatusLabel(null), "—");
  assert.equal(getStatusLabel(""), "—");
  assert.equal(getStatusLabel(undefined), "—");
  assert.equal(getStatusLabel("WeirdStatus"), "WeirdStatus");
});

test("màu status", () => {
  assert.equal(getStatusColor("Declined"), "red");
  assert.equal(getStatusColor("Rejected"), "red");
  assert.equal(getStatusColor("Verified"), "green");
  assert.equal(getStatusColor("xyz"), "default");
  assert.equal(getStatusColor(null), "default");
});

test("canCancelRequest — chỉ khi chưa đặt cọc", () => {
  assert.equal(canCancelRequest("Pending"), true);
  assert.equal(canCancelRequest("Processing"), true);
  assert.equal(canCancelRequest("Sent"), true);
  for (const s of ["Verified", "Paid", "Cancel", "Rejected", "Declined", "PendingPaid"]) {
    assert.equal(canCancelRequest(s), false, s + " không được huỷ");
  }
});

test("isRequestClosed", () => {
  for (const s of ["Rejected", "Declined", "Cancel", "Cancelled", "Canceled", "Completed"]) {
    assert.equal(isRequestClosed(s), true, s + " phải là đã đóng");
  }
  for (const s of ["Pending", "Paid", "Verified", "Waiting", "Processing"]) {
    assert.equal(isRequestClosed(s), false, s + " chưa đóng");
  }
});

test("PROCESS_ORDER — đúng 9 công đoạn theo thứ tự", () => {
  assert.deepEqual([...PROCESS_ORDER], ["RALO", "CAT", "IN", "PHU", "CAN", "BOI", "BE", "DUT", "DAN"]);
  assert.equal(PROCESS_ORDER.length, 9);
});

test("PROCESS_LABELS — phủ đủ 9 mã", () => {
  for (const code of PROCESS_ORDER) {
    assert.ok(PROCESS_LABELS[code], "thiếu nhãn cho " + code);
  }
});

const mk = (code, status) => ({ process_code: code, status });

test("canProcessRun — RALO luôn được phép (bước đầu)", () => {
  assert.equal(canProcessRun("RALO", []).allowed, true);
  assert.equal(canProcessRun("RALO", [mk("CAT", "Finished")]).allowed, true);
});

test("canProcessRun — bước N cần bước N-1 Finished", () => {
  assert.equal(canProcessRun("CAT", [mk("RALO", "Finished")]).allowed, true);
  assert.equal(canProcessRun("CAT", [mk("RALO", "InProgress")]).allowed, false);
  assert.equal(canProcessRun("IN", [mk("CAT", "Finished")]).allowed, true);
  assert.equal(canProcessRun("IN", [mk("CAT", "Ready")]).allowed, false);
  assert.equal(canProcessRun("DAN", [mk("DUT", "Finished")]).allowed, true);
});

test("canProcessRun — chưa có task trước thì không chặn", () => {
  assert.equal(canProcessRun("CAT", []).allowed, true);
});

test("canProcessRun — không phân biệt hoa thường", () => {
  assert.equal(canProcessRun("cat", [mk("ralo", "finished")]).allowed, true);
  assert.equal(canProcessRun("CAT", [mk("RALO", "FINISHED")]).allowed, true);
});

test("canProcessRun — mã công đoạn KHÔNG tồn tại phải bị chặn", () => {
  for (const badCode of ["XYZ", "", "   ", "IN1", "CẮT"]) {
    const r = canProcessRun(badCode, []);
    assert.equal(r.allowed, false, JSON.stringify(badCode) + " phải bị chặn");
    assert.ok(r.reason && r.reason.length > 0, "phải có lý do");
  }
});

test("canProcessRun — dùng process_name khi thiếu process_code", () => {
  const r = canProcessRun("CAT", [{ process_name: "RALO", status: "Finished" }]);
  assert.equal(r.allowed, true);
});
