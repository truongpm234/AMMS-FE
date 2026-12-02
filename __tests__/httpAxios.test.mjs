/**
 * __tests__/httpAxios.test.mjs
 *
 * Test cho lib/httpAxios.ts — trích message lỗi từ ProblemDetails / shape cũ.
 *
 * Chạy: npm run test
 *
 * BUG ĐÃ SỬA (test hồi quy):
 *   `getErrorMessage` từng trả nguyên message kỹ thuật của JS engine cho người
 *   dùng (vd "x is not a function") và chỉ lọc mỗi tiền tố "Request failed".
 *   Nay lọc cả nhóm message engine/axios; 47 call site hưởng lợi.
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  getErrorMessage,
  extractErrorMessage,
  HttpError,
  EntityError,
  ERROR_CODE,
} from "../lib/httpAxios.ts";

const FB = "Đã xảy ra lỗi";

// ── extractErrorMessage ──────────────────────────────────────────────────
test("extractErrorMessage — ưu tiên detail > title > message", () => {
  assert.equal(extractErrorMessage({ detail: "D", title: "T", message: "M" }, FB), "D");
  assert.equal(extractErrorMessage({ title: "T", message: "M" }, FB), "T");
  assert.equal(extractErrorMessage({ message: "M" }, FB), "M");
});

test("extractErrorMessage — chuỗi rỗng/khoảng trắng bị bỏ qua", () => {
  assert.equal(extractErrorMessage({ detail: "   ", title: "T" }, FB), "T");
  assert.equal(extractErrorMessage({ detail: "", message: "M" }, FB), "M");
});

test("extractErrorMessage — đầu vào không hợp lệ trả fallback", () => {
  assert.equal(extractErrorMessage(null, FB), FB);
  assert.equal(extractErrorMessage(undefined, FB), FB);
  assert.equal(extractErrorMessage("abc", FB), FB);
  assert.equal(extractErrorMessage({}, FB), FB);
  assert.equal(extractErrorMessage({ code: 123 }, FB), FB);
});

// ── getErrorMessage ──────────────────────────────────────────────────────
test("getErrorMessage — lấy detail từ response.data", () => {
  const err = { response: { status: 400, data: { detail: "Thiếu vật tư" } } };
  assert.equal(getErrorMessage(err), "Thiếu vật tư");
});

test("getErrorMessage — tương thích shape cũ { message }", () => {
  const err = { response: { status: 401, data: { message: "Sai mật khẩu" } } };
  assert.equal(getErrorMessage(err), "Sai mật khẩu");
});

test("getErrorMessage — 429 có thông báo riêng", () => {
  assert.equal(
    getErrorMessage({ response: { status: 429, data: {} } }),
    "Quá nhiều yêu cầu, vui lòng thử lại sau ít phút."
  );
  assert.equal(
    getErrorMessage({ response: { status: 429, data: { detail: "OTP quá 5 lần" } } }),
    "OTP quá 5 lần"
  );
});

test("getErrorMessage — HttpError đã có message tiếng Việt", () => {
  const err = new HttpError({ status: 500, message: "Lỗi hệ thống", data: {} });
  assert.equal(getErrorMessage(err), "Lỗi hệ thống");
});

test("getErrorMessage — KHÔNG hiện message kỹ thuật cho người dùng", () => {
  const technical = [
    { message: "Request failed with status code 500" },
    new TypeError("x is not a function"),
    { message: "Cannot read properties of undefined (reading 'id')" },
    { message: "Network Error" },
    { message: "timeout of 10000ms exceeded" },
    new SyntaxError("Unexpected token < in JSON at position 0"),
  ];
  for (const err of technical) {
    assert.equal(getErrorMessage(err, FB), FB, "phải dùng fallback cho: " + err.message);
  }
});

test("getErrorMessage — đầu vào rỗng trả fallback", () => {
  assert.equal(getErrorMessage(null, FB), FB);
  assert.equal(getErrorMessage(undefined, FB), FB);
});

// ── HttpError / EntityError ──────────────────────────────────────────────
test("HttpError giữ status/message/data", () => {
  const e = new HttpError({ status: 403, message: "Không có quyền", data: { a: 1 } });
  assert.equal(e.status, 403);
  assert.equal(e.message, "Không có quyền");
  assert.deepEqual(e.data, { a: 1 });
  assert.ok(e instanceof Error);
});

test("EntityError.normalizeErrors — chuẩn hoá mọi shape", () => {
  assert.deepEqual(EntityError.normalizeErrors("lỗi"), ["lỗi"]);
  assert.deepEqual(EntityError.normalizeErrors(["a", "b"]), ["a", "b"]);
  assert.deepEqual(EntityError.normalizeErrors({ email: ["Sai"] }), { email: ["Sai"] });
  assert.deepEqual(EntityError.normalizeErrors({ email: "Sai" }), { email: ["Sai"] });
  assert.deepEqual(EntityError.normalizeErrors({ age: 5 }), { age: ["5"] });
  assert.deepEqual(EntityError.normalizeErrors(null), ["Unknown error"]);
  assert.deepEqual(EntityError.normalizeErrors(undefined), ["Unknown error"]);
});

test("EntityError kế thừa HttpError", () => {
  const e = new EntityError({
    status: 422,
    message: "Dữ liệu sai",
    data: { errors: { email: ["Sai email"] } },
  });
  assert.equal(e.status, 422);
  assert.equal(e.message, "Dữ liệu sai");
  assert.deepEqual(e.data.errors, { email: ["Sai email"] });
  assert.ok(e instanceof HttpError);
});

test("ERROR_CODE đủ mã BE trả về", () => {
  assert.equal(ERROR_CODE.BOM_MISSING_MATERIAL, "BOM_MISSING_MATERIAL");
  assert.equal(ERROR_CODE.PAYMENT_GATEWAY_ERROR, "PAYMENT_GATEWAY_ERROR");
  assert.equal(ERROR_CODE.INVALID_OPERATION, "INVALID_OPERATION");
});
