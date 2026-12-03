/**
 * __tests__/roles.test.mjs
 *
 * Test cho lib/roles.ts — RBAC & route guard dùng chung bởi proxy.ts.
 *
 * Chạy: npm run test
 *
 * BUG ĐÃ SỬA (test hồi quy):
 *   `isPublicPath` / `isManagementPath` / `requiredRoleForPath` từng dùng
 *   `pathname.startsWith(prefix)` trần, nên mọi route có tiền tố trùng
 *   ("/loginfoo", "/paymentadmin", "/order-history") đều bị coi là public —
 *   không cần đăng nhập vẫn vào được.
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  isPublicPath,
  isManagementPath,
  requiredRoleForPath,
  normalizeRoleId,
  getDashboardForRole,
  roleMatches,
  ROLE,
  ROLE_DASHBOARDS,
} from "../lib/roles.ts";

test("route public cơ bản", () => {
  for (const p of ["/", "/login", "/register", "/management-login", "/about", "/products", "/look-up"]) {
    assert.equal(isPublicPath(p), true, p + " phải là public");
  }
});

test("route nội bộ không phải public", () => {
  for (const p of ["/admin", "/admin/users", "/manager/orders", "/customer/profile", "/staff", "/warehouse"]) {
    assert.equal(isPublicPath(p), false, p + " KHÔNG được coi là public");
  }
});

test("route public có segment con", () => {
  assert.equal(isPublicPath("/order/123"), true);
  assert.equal(isPublicPath("/payment/abc"), true);
  assert.equal(isPublicPath("/request-detail/45"), true);
});

test("prefix collision không còn lọt qua public", () => {
  const collisions = [
    "/order-history",
    "/orderXyz",
    "/products-secret",
    "/loginfoo",
    "/paymentadmin",
    "/request-detail-x",
    "/about-us-internal",
  ];
  for (const p of collisions) {
    assert.equal(isPublicPath(p), false, p + " KHÔNG được coi là public");
  }
});

test("requiredRoleForPath — guard theo role", () => {
  assert.equal(requiredRoleForPath("/admin"), ROLE.ADMIN);
  assert.equal(requiredRoleForPath("/admin/users"), ROLE.ADMIN);
  assert.equal(requiredRoleForPath("/consultant"), ROLE.CONSULTANT);
  assert.equal(requiredRoleForPath("/manager/orders"), ROLE.MANAGER);
  assert.equal(requiredRoleForPath("/general-manager"), ROLE.GENERAL_MANAGER);
  assert.equal(requiredRoleForPath("/warehouse/stock"), ROLE.WAREHOUSE);
  assert.equal(requiredRoleForPath("/inventory"), ROLE.WAREHOUSE);
  assert.equal(requiredRoleForPath("/materials-manager"), ROLE.WAREHOUSE);
  assert.equal(requiredRoleForPath("/staff"), ROLE.STAFF_RALO);
  assert.equal(requiredRoleForPath("/productions-manager"), ROLE.PRODUCTION_MANAGER);
});

test("requiredRoleForPath — route khách hàng không có guard riêng", () => {
  assert.equal(requiredRoleForPath("/customer/profile"), null);
  assert.equal(requiredRoleForPath("/checkout/1"), null);
});

test("requiredRoleForPath — prefix collision không áp guard sai", () => {
  assert.equal(requiredRoleForPath("/adminX"), null);
  assert.equal(requiredRoleForPath("/staffX"), null);
});

test("isManagementPath — khu vực quản trị", () => {
  assert.equal(isManagementPath("/admin"), true);
  assert.equal(isManagementPath("/admin/x"), true);
  assert.equal(isManagementPath("/general-manager/orders"), true);
  assert.equal(isManagementPath("/designer"), true);
  assert.equal(isManagementPath("/login"), false);
  assert.equal(isManagementPath("/adminX"), false);
});

test("normalizeRoleId — chuẩn hoá an toàn", () => {
  assert.equal(normalizeRoleId("2"), 2);
  assert.equal(normalizeRoleId(3), 3);
  assert.equal(normalizeRoleId(null), 0);
  assert.equal(normalizeRoleId(undefined), 0);
  assert.equal(normalizeRoleId("abc"), 0);
  assert.equal(normalizeRoleId(Infinity), 0);
});

test("getDashboardForRole — mọi role BE đều có dashboard", () => {
  assert.equal(getDashboardForRole(1), "/admin");
  assert.equal(getDashboardForRole(2), "/consultant");
  assert.equal(getDashboardForRole(3), "/manager");
  assert.equal(getDashboardForRole(4), "/warehouse");
  assert.equal(getDashboardForRole(5), "/customer/profile");
  // 6 = production manager (printer1..7), KHÔNG phải staff.
  assert.equal(getDashboardForRole(6), "/productions-manager");
  // 7..15 = công nhân từng công đoạn -> đều vào /staff.
  for (const staffRole of [7, 8, 9, 10, 11, 12, 13, 14, 15]) {
    assert.equal(
      getDashboardForRole(staffRole),
      "/staff",
      "role " + staffRole + " phải vào /staff"
    );
  }
  assert.equal(getDashboardForRole(16), "/");
  assert.equal(getDashboardForRole(17), "/inventory");
  assert.equal(getDashboardForRole(18), "/general-manager");
  for (const deptRole of [19, 20, 21]) {
    assert.equal(getDashboardForRole(deptRole), "/");
  }
});

test("roleMatches — role tương đương được chấp nhận", () => {
  // Mọi công nhân công đoạn đều qua được guard /staff (yêu cầu STAFF_RALO = 7).
  for (const staffRole of [7, 8, 9, 10, 11, 12, 13, 14, 15]) {
    assert.equal(
      roleMatches(staffRole, ROLE.STAFF_RALO),
      true,
      "role " + staffRole + " phải qua guard /staff"
    );
  }
  // Manager <-> General Manager dùng chung khu vực kế hoạch.
  assert.equal(roleMatches(ROLE.GENERAL_MANAGER, ROLE.MANAGER), true);
  assert.equal(roleMatches(ROLE.MANAGER, ROLE.GENERAL_MANAGER), true);
  // Warehouse <-> Material manager dùng chung khu vực kho.
  assert.equal(roleMatches(ROLE.MATERIAL_MANAGER, ROLE.WAREHOUSE), true);
  // Không được vượt quyền sang khu vực khác.
  assert.equal(roleMatches(ROLE.STAFF_RALO, ROLE.ADMIN), false);
  assert.equal(roleMatches(ROLE.CUSTOMER, ROLE.MANAGER), false);
  assert.equal(roleMatches(ROLE.PRODUCTION_MANAGER, ROLE.STAFF_RALO), false);
});

test("getDashboardForRole — role lạ trả về trang chủ", () => {
  assert.equal(getDashboardForRole(99), "/");
  assert.equal(getDashboardForRole(null), "/");
});

test("mọi dashboard đều thuộc khu vực nội bộ hoặc trang chủ", () => {
  for (const [roleId, path] of Object.entries(ROLE_DASHBOARDS)) {
    const ok = path === "/" || isManagementPath(path) || path === "/customer/profile";
    assert.equal(ok, true, "dashboard của role " + roleId + " = " + path);
  }
});
