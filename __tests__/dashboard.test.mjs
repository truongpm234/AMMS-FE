/**
 * __tests__/dashboard.test.mjs
 *
 * Test cho apiRequests/dashboard.ts — chuẩn hoá response `/api/Dashboard/overview`.
 *
 * Chạy: npm run test
 *
 * BỐI CẢNH: swagger của BE KHÔNG khai báo response schema cho 4 endpoint
 * Dashboard (chỉ `200: { description: "OK" }`). Vì vậy `normalizeDashboardOverview`
 * phải chịu được mọi biến thể: response rỗng, bọc trong `data`, snake_case,
 * camelCase, số dạng chuỗi, field thiếu.
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeDashboardOverview,
  normalizeRate,
} from "../apiRequests/dashboard.ts";

test("response rỗng / null / undefined -> object rỗng an toàn", () => {
  for (const input of [null, undefined, {}, "abc", 42, []]) {
    const r = normalizeDashboardOverview(input);
    assert.equal(typeof r, "object");
    assert.equal(r.total_users, 0);
    assert.deepEqual(r.stock_alerts, []);
    assert.deepEqual(r.order_tracking, []);
    assert.deepEqual(r.missing_materials, []);
    assert.equal(r.stock_move_summary, undefined);
    assert.equal(r.email_accepted_stats, undefined);
  }
});

test("snake_case đầy đủ — đọc đúng mọi KPI", () => {
  const r = normalizeDashboardOverview({
    total_users: 120,
    active_users: 98,
    total_requests: 340,
    total_orders: 210,
    total_materials: 55,
    total_sub_products: 12,
    total_customers: 77,
    pending_requests: 9,
    processing_requests: 14,
    completed_orders: 180,
    cancelled_orders: 6,
    in_progress_orders: 24,
    total_revenue: 1500000000,
    total_deposit: 450000000,
    total_remaining: 1050000000,
    total_paid: 900000000,
  });

  assert.equal(r.total_users, 120);
  assert.equal(r.active_users, 98);
  assert.equal(r.total_requests, 340);
  assert.equal(r.total_orders, 210);
  assert.equal(r.total_materials, 55);
  assert.equal(r.total_sub_products, 12);
  assert.equal(r.total_customers, 77);
  assert.equal(r.pending_requests, 9);
  assert.equal(r.processing_requests, 14);
  assert.equal(r.completed_orders, 180);
  assert.equal(r.cancelled_orders, 6);
  assert.equal(r.in_progress_orders, 24);
  assert.equal(r.total_revenue, 1500000000);
  assert.equal(r.total_deposit, 450000000);
  assert.equal(r.total_remaining, 1050000000);
  assert.equal(r.total_paid, 900000000);
});

test("camelCase được nhận diện như snake_case", () => {
  const r = normalizeDashboardOverview({
    totalUsers: 10,
    totalRequests: 20,
    totalOrders: 30,
    pendingRequests: 4,
    inProgressOrders: 7,
    totalRevenue: 5000,
  });

  assert.equal(r.total_users, 10);
  assert.equal(r.total_requests, 20);
  assert.equal(r.total_orders, 30);
  assert.equal(r.pending_requests, 4);
  assert.equal(r.in_progress_orders, 7);
  assert.equal(r.total_revenue, 5000);
});

test("tên field thay thế (_count) vẫn đọc được", () => {
  const r = normalizeDashboardOverview({
    user_count: 3,
    request_count: 4,
    order_count: 5,
    material_count: 6,
    sub_product_count: 7,
    customer_count: 8,
  });

  assert.equal(r.total_users, 3);
  assert.equal(r.total_requests, 4);
  assert.equal(r.total_orders, 5);
  assert.equal(r.total_materials, 6);
  assert.equal(r.total_sub_products, 7);
  assert.equal(r.total_customers, 8);
});

test("số dạng chuỗi được ép kiểu; chuỗi rác -> 0", () => {
  const r = normalizeDashboardOverview({
    total_users: "42",
    total_orders: " 17 ",
    total_requests: "abc",
    total_materials: null,
  });

  assert.equal(r.total_users, 42);
  assert.equal(r.total_orders, 17);
  assert.equal(r.total_requests, 0);
  assert.equal(r.total_materials, 0);
});

test("payload bọc trong `data` được bóc ra", () => {
  const r = normalizeDashboardOverview({
    data: { total_users: 11, total_orders: 22 },
  });

  assert.equal(r.total_users, 11);
  assert.equal(r.total_orders, 22);
});

test("mảng chi tiết đọc đúng; field không phải mảng -> []", () => {
  const r = normalizeDashboardOverview({
    stock_alerts: [{ code: "M1", stock_qty: 2, min_stock: 10 }],
    order_tracking: [{ status: "InProcessing", count: 5 }],
    missing_materials: [{ code: "M2", shortage: 3 }],
  });

  assert.equal(r.stock_alerts.length, 1);
  assert.equal(r.stock_alerts[0].code, "M1");
  assert.equal(r.order_tracking.length, 1);
  assert.equal(r.order_tracking[0].count, 5);
  assert.equal(r.missing_materials.length, 1);
  assert.equal(r.missing_materials[0].shortage, 3);

  const bad = normalizeDashboardOverview({ stock_alerts: "not-an-array" });
  assert.deepEqual(bad.stock_alerts, []);
});

test("stock_move_summary chuẩn hoá snake_case và camelCase", () => {
  const a = normalizeDashboardOverview({
    stock_move_summary: { total_in: 100, total_out: 60, in_count: 4 },
  });
  assert.equal(a.stock_move_summary.total_in, 100);
  assert.equal(a.stock_move_summary.total_out, 60);
  assert.equal(a.stock_move_summary.in_count, 4);
  assert.equal(a.stock_move_summary.total_return, 0);

  const b = normalizeDashboardOverview({
    stockMoveSummary: { totalIn: 7, totalOut: 3, returnCount: 2 },
  });
  assert.equal(b.stock_move_summary.total_in, 7);
  assert.equal(b.stock_move_summary.total_out, 3);
  assert.equal(b.stock_move_summary.return_count, 2);
});

test("email_accepted_stats chuẩn hoá cả 2 kiểu đặt tên", () => {
  const r = normalizeDashboardOverview({
    email_accepted_stats: {
      total_sent: 50,
      total_accepted: 20,
      total_rejected: 5,
      total_pending: 25,
      acceptance_rate: 0.4,
    },
  });

  assert.equal(r.email_accepted_stats.total_sent, 50);
  assert.equal(r.email_accepted_stats.total_accepted, 20);
  assert.equal(r.email_accepted_stats.total_rejected, 5);
  assert.equal(r.email_accepted_stats.total_pending, 25);
  assert.equal(r.email_accepted_stats.acceptance_rate, 0.4);
});

test("normalizeRate — 0..1 giữ nguyên, 0..100 chia 100, âm/NaN -> 0", () => {
  assert.equal(normalizeRate(0.4), 0.4);
  assert.equal(normalizeRate(1), 1);
  assert.equal(normalizeRate(40), 0.4);
  assert.equal(normalizeRate(100), 1);
  assert.equal(normalizeRate(0), 0);
  assert.equal(normalizeRate(-5), 0);
  assert.equal(normalizeRate(undefined), 0);
  assert.equal(normalizeRate(Number.NaN), 0);
});
