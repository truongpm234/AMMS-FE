/**
 * __tests__/productionReport.test.mjs
 *
 * Test cho utils/productionReport.ts — validate & dựng payload báo cáo QR
 * công đoạn (nghiệp vụ: nhập kho NVL, sản lượng đạt/lỗi).
 *
 * Chạy: npm run test
 *
 * BUG ĐÃ SỬA (test hồi quy):
 *   `validateQrReport` từng bọc phần kiểm tra số lượng đạt trong
 *   `if (qtyInputValue !== "")`, nên khi ô nhập để trống thì bỏ qua toàn bộ
 *   kiểm tra — kể cả khi `suggested_qty` bằng 0. Khi đó báo cáo QR được gửi
 *   lên BE với `qty_good = 0`.
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  resolveQrMode,
  shouldSendManualJson,
  canShowManualToggle,
  parseReportQty,
  resolveIsStock,
  calcQuantityUsed,
  syncQtyFromLeftInput,
  resolveQtyGoodMax,
  resolveFinalQtyGood,
  validateQrReport,
  assembleQrReportBody,
} from "../utils/productionReport.ts";

// ── Chọn chế độ báo cáo ──────────────────────────────────────────────────
test("resolveQrMode — chưa có dữ liệu QR thì dùng ước lượng", () => {
  assert.equal(resolveQrMode(null, false), "SINGLE_ESTIMATE");
  assert.equal(resolveQrMode(undefined, false), "SINGLE_ESTIMATE");
});

test("resolveQrMode — sản xuất nhóm luôn là GROUP_MANUAL", () => {
  assert.equal(resolveQrMode({ is_group_production: true }, false), "GROUP_MANUAL");
  assert.equal(resolveQrMode({ is_group_production: true }, true), "GROUP_MANUAL");
});

test("resolveQrMode — bắt buộc nhập tay", () => {
  assert.equal(resolveQrMode({ allow_manual_input: true }, false), "SINGLE_MANUAL_REQUIRED");
  // allow_manual_input thắng cả khi bật toggle
  assert.equal(
    resolveQrMode({ allow_manual_input: true, can_use_manual_input: true, manual_input_optional: true }, true),
    "SINGLE_MANUAL_REQUIRED"
  );
});

test("resolveQrMode — nhập tay tuỳ chọn phụ thuộc toggle của người dùng", () => {
  const qr = { can_use_manual_input: true, manual_input_optional: true };
  assert.equal(resolveQrMode(qr, true), "SINGLE_MANUAL_OPTIONAL");
  assert.equal(resolveQrMode(qr, false), "SINGLE_ESTIMATE");
});

test("shouldSendManualJson — chỉ chế độ thủ công mới gửi materials_json", () => {
  assert.equal(shouldSendManualJson("GROUP_MANUAL"), true);
  assert.equal(shouldSendManualJson("SINGLE_MANUAL_REQUIRED"), true);
  assert.equal(shouldSendManualJson("SINGLE_MANUAL_OPTIONAL"), true);
  assert.equal(shouldSendManualJson("SINGLE_ESTIMATE"), false);
});

test("canShowManualToggle", () => {
  assert.equal(canShowManualToggle({ can_use_manual_input: true, manual_input_optional: true }), true);
  assert.equal(canShowManualToggle({ is_group_production: true, can_use_manual_input: true, manual_input_optional: true }), false);
  assert.equal(canShowManualToggle({ allow_manual_input: true, can_use_manual_input: true, manual_input_optional: true }), false);
  assert.equal(canShowManualToggle(null), false);
});

// ── Số lượng ─────────────────────────────────────────────────────────────
test("parseReportQty", () => {
  assert.equal(parseReportQty(""), 0);
  assert.equal(parseReportQty(undefined), 0);
  assert.equal(parseReportQty("100"), 100);
  assert.equal(parseReportQty("12.5"), 12.5);
  assert.equal(parseReportQty("abc"), 0);
});

test("tồn kho & số lượng đã dùng không âm", () => {
  assert.equal(resolveIsStock(5), true);
  assert.equal(resolveIsStock(0), false);
  assert.equal(resolveIsStock(-1), false);

  assert.equal(calcQuantityUsed(100, 30), 70);
  assert.equal(calcQuantityUsed(100, 120), 0);
  assert.equal(calcQuantityUsed(NaN, NaN), 0);
});

test("syncQtyFromLeftInput — tính ngược số đã dùng từ lượng dư", () => {
  assert.deepEqual(syncQtyFromLeftInput(100, "30"), { used: "70", left: "30", error: "" });
  assert.deepEqual(syncQtyFromLeftInput(100, "0"), { used: "100", left: "0", error: "" });
  assert.deepEqual(syncQtyFromLeftInput(100, "100"), { used: "0", left: "100", error: "" });
  assert.notEqual(syncQtyFromLeftInput(100, "").error, "");
  assert.notEqual(syncQtyFromLeftInput(100, "101").error, "");
  assert.notEqual(syncQtyFromLeftInput(100, "-1").error, "");
});

test("resolveQtyGoodMax — ưu tiên max_allowed, rồi group_total_qty", () => {
  assert.equal(resolveQtyGoodMax({ max_allowed: 50 }, 999), 50);
  assert.equal(resolveQtyGoodMax({ group_total_qty: 70 }, 999), 70);
  assert.equal(resolveQtyGoodMax({ max_allowed: 0 }, 999), 999);
  assert.equal(resolveQtyGoodMax(null, 999), 999);
});

test("resolveFinalQtyGood — nhập tay thắng, trống thì dùng gợi ý", () => {
  assert.equal(resolveFinalQtyGood("80", 50), 80);
  assert.equal(resolveFinalQtyGood("", 50), 50);
  assert.equal(resolveFinalQtyGood("0", 50), 50);
});

// ── validateQrReport ─────────────────────────────────────────────────────
const base = {
  taskId: 1,
  mode: "SINGLE_ESTIMATE",
  qrPrepare: { consumable_materials: [], suggested_qty: 50 },
  qtyInputValue: "",
  maxQtyGood: 100,
  materialQtys: {},
  materialUsed: {},
  refLeft: {},
};

test("validateQrReport — task không hợp lệ", () => {
  assert.equal(validateQrReport({ ...base, taskId: 0 }), "Task không hợp lệ");
  assert.equal(validateQrReport({ ...base, taskId: -1 }), "Task không hợp lệ");
});

test("validateQrReport — vật tư chưa map bị chặn", () => {
  const r = validateQrReport({
    ...base,
    qrPrepare: { consumable_materials: [{ material_id: 1, material_name: "Giấy", is_mapped: false }] },
  });
  assert.equal(r, 'Vật tư "Giấy" chưa được map. Vui lòng liên hệ quản trị.');
});

test("validateQrReport — thiếu / âm lượng dư", () => {
  const qrPrepare = { consumable_materials: [{ material_id: 1, material_name: "Giấy", estimated_input_qty: 100 }] };
  assert.equal(
    validateQrReport({ ...base, qrPrepare }),
    "Vui lòng nhập lượng dư cho Giấy"
  );
  assert.equal(
    validateQrReport({ ...base, qrPrepare, materialQtys: { 1: "-5" } }),
    "Lượng dư của Giấy không được âm"
  );
});

test("validateQrReport — chặn vật tư trùng", () => {
  const r = validateQrReport({
    ...base,
    qrPrepare: {
      consumable_materials: [
        { material_id: 7, material_name: "Mực", estimated_input_qty: 10 },
        { material_id: 7, material_name: "Mực", estimated_input_qty: 10 },
      ],
    },
    materialQtys: { 7: "1" },
  });
  assert.equal(r, 'Trùng vật tư "Mực"');
});

test("validateQrReport — số lượng đạt vượt mức tối đa bị chặn", () => {
  assert.equal(
    validateQrReport({ ...base, qtyInputValue: "150" }),
    "Số lượng đạt phải từ 0 đến 100"
  );
  assert.equal(validateQrReport({ ...base, qtyInputValue: "100" }), null);
});

test("validateQrReport — để trống ô số lượng VẪN phải kiểm tra", () => {
  // Không có suggested_qty => không xác định được số lượng đạt => phải báo lỗi
  assert.equal(
    validateQrReport({ ...base, qtyInputValue: "", qrPrepare: { consumable_materials: [], suggested_qty: 0 } }),
    "Số lượng đạt phải lớn hơn 0"
  );
  // Không truyền suggested_qty luôn
  assert.equal(
    validateQrReport({ ...base, qtyInputValue: "", qrPrepare: { consumable_materials: [] } }),
    "Số lượng đạt phải lớn hơn 0"
  );
});

test("validateQrReport — báo cáo hợp lệ trả null", () => {
  assert.equal(validateQrReport(base), null);
});

// ── assembleQrReportBody ─────────────────────────────────────────────────
/**
 * assembleQrReportBody — chế độ ước lượng.
 *
 * Lưu ý: materials_json VẪN được gửi kèm ở chế độ ước lượng (mỗi dòng có
 * mat_quantity_used = 0) — đây là hành vi có chủ đích trong buildMaterialsReportJson
 * để BE biết danh sách vật tư tham gia. Cờ use_manual_input = false cho BE biết
 * KHÔNG dùng số liệu thủ công, chỉ lấy qty_good.
 */
test("assembleQrReportBody — chế độ ước lượng đánh dấu use_manual_input = false", () => {
  const body = assembleQrReportBody({
    taskId: 5,
    mode: "SINGLE_ESTIMATE",
    qrPrepare: { consumable_materials: [{ material_id: 1, material_name: "Giấy" }] },
    qtyGood: 100,
    materialQtys: {},
    materialUsed: {},
    refLeft: {},
    refUsed: {},
  });
  assert.equal(body.task_id, 5);
  assert.equal(body.qty_good, 100);
  assert.equal(body.use_manual_input, false);
  assert.equal(body.ttl_minutes, 60);
  // Không dùng số liệu thủ công: mọi dòng vật tư có used = 0
  if (body.materials_json) {
    for (const m of body.materials_json) {
      assert.equal(m.mat_quantity_used, 0);
    }
  }
});

test("assembleQrReportBody — chế độ thủ công có materials_json", () => {
  const body = assembleQrReportBody({
    taskId: 5,
    mode: "SINGLE_MANUAL_REQUIRED",
    qrPrepare: {
      consumable_materials: [{ material_id: 1, material_name: "Giấy", estimated_input_qty: 100 }],
    },
    qtyGood: 90,
    materialQtys: { 1: "20" },
    materialUsed: { 1: "80" },
    refLeft: {},
    refUsed: {},
    qtyBad: 10,
  });
  assert.equal(body.use_manual_input, true);
  assert.ok(Array.isArray(body.materials_json));
  assert.equal(body.materials_json.length, 1);
  assert.equal(body.materials_json[0].material_id, 1);
});
