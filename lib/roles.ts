/**
 * lib/roles.ts — NGUỒN SỰ THẬT DUY NHẤT (single source of truth) về role & route.
 *
 * VÌ SAO CẦN FILE NÀY:
 *   Trước đây mapping role -> dashboard bị lặp ở 4 nơi:
 *     - proxy.ts                                    (ROLE_DASHBOARDS + chặn route)
 *     - app/(overview)/login/page.tsx               (switch case 1..18)
 *     - app/management-login/page.tsx               (switch case 1..18)
 *     - lib/httpAxios.ts                            (danh sách path management)
 *   Mỗi lần BE đổi roleid phải sửa 4 chỗ -> dễ lệch. Nay chỉ sửa Ở ĐÂY.
 *
 * LƯU Ý VỀ GIÁ TRỊ ROLE ID:
 *   BE.md (mục 2.1) ghi roleid chỉ có 1..6 với `6 = Staff`.
 *   NHƯNG DB seed thực tế của BE (kiểm tra qua /get-all-user ngày 03/12/2026)
 *   có 21 roleid, mỗi công đoạn sản xuất là một role riêng:
 *
 *     1  admin              8  staff cat        15 staff dan
 *     2  consultant         9  staff in         16 designer
 *     3  manager           10  staff phu        17 material manager
 *     4  warehouse manager 11  staff can        18 general manager
 *     5  customer          12  staff boi        19 phongban1
 *     6  production manager13  staff be         20 phongban2
 *     7  staff ralo        14  staff dut        21 phongban3
 *
 *   Trước đây FE chỉ khai 1..6 nên mọi tài khoản roleid 7..21 đều không có
 *   dashboard -> login xong bị đẩy về "/" hoặc kẹt ở trang login.
 *   Nay khai đủ 21 role; khi BE chốt lại danh sách, CHỈ CẦN SỬA BẢNG DƯỚI ĐÂY.
 */

/* ============================================================================
   1. ĐỊNH NGHĨA ROLE
   ============================================================================ */

/** Mã role số — khớp claim `roleid` trong JWT do BE phát hành. */
/*
 * BẢNG ROLE CHÍNH THỨC CỦA BE (21 roleid):
 *
 *   | roleid | Vai trò      | Tài khoản demo                        |
 *   |--------|--------------|---------------------------------------|
 *   |   1    | Admin        | admin                                 |
 *   |   2    | Consultant   | consultant                            |
 *   |   3    | Manager      | manager                               |
 *   |   4    | Warehouse    | warehouse manager                     |
 *   |   5    | Customer     | mtrg234                               |
 *   |   6    | Production   | production manager / printer1..7      |
 *   |  7..15 | Staff        | staff ralo / cat / in / phu / can /   |
 *   |        | (công đoạn)  | boi / be / dut / dan                  |
 *   |  16    | Designer     | designer                              |
 *   |  17    | Material Mgr | material manager                      |
 *   |  18    | General Mgr  | general manager                       |
 *   | 19..21 | Phòng ban    | phongban1..3                          |
 *
 * Bảng trên là dữ liệu THẬT của BE (kiểm tra qua /get-all-user ngày 03/12/2026).
 * Tài liệu BE.md cũ chỉ ghi 1..6 nên trước đây FE thiếu mapping cho 7..21.
 */
export const ROLE = {
  ADMIN: 1,
  CONSULTANT: 2,
  MANAGER: 3,
  WAREHOUSE: 4,
  CUSTOMER: 5,
  /** Production manager — vận hành xưởng in (printer1..7). */
  PRODUCTION_MANAGER: 6,
  /** Công nhân theo từng công đoạn: ralo, cat, in, phu, can, boi, be, dut, dan. */
  STAFF_RALO: 7,
  STAFF_CAT: 8,
  STAFF_IN: 9,
  STAFF_PHU: 10,
  STAFF_CAN: 11,
  STAFF_BOI: 12,
  STAFF_BE: 13,
  STAFF_DUT: 14,
  STAFF_DAN: 15,
  DESIGNER: 16,
  MATERIAL_MANAGER: 17,
  GENERAL_MANAGER: 18,
  /** Phòng ban phụ trợ (phongban1..3) — chưa có UI riêng. */
  DEPARTMENT_1: 19,
  DEPARTMENT_2: 20,
  DEPARTMENT_3: 21,
} as const;

export type RoleId = (typeof ROLE)[keyof typeof ROLE];

/** Nhãn tiếng Việt để hiển thị trên UI (header, badge...). */
export const ROLE_LABELS: Record<number, string> = {
  [ROLE.ADMIN]: "Quản trị viên",
  [ROLE.CONSULTANT]: "Tư vấn",
  [ROLE.MANAGER]: "Trưởng phòng kế hoạch",
  [ROLE.WAREHOUSE]: "Quản lý kho",
  [ROLE.CUSTOMER]: "Khách hàng",
  [ROLE.PRODUCTION_MANAGER]: "Quản lý sản xuất",
  [ROLE.STAFF_RALO]: "Công nhân ralo",
  [ROLE.STAFF_CAT]: "Công nhân cắt",
  [ROLE.STAFF_IN]: "Công nhân in",
  [ROLE.STAFF_PHU]: "Công nhân phủ",
  [ROLE.STAFF_CAN]: "Công nhân cán",
  [ROLE.STAFF_BOI]: "Công nhân bồi",
  [ROLE.STAFF_BE]: "Công nhân bế",
  [ROLE.STAFF_DUT]: "Công nhân dứt",
  [ROLE.STAFF_DAN]: "Công nhân dán",
  [ROLE.DESIGNER]: "Quản lý thiết kế",
  [ROLE.MATERIAL_MANAGER]: "Quản lý vật tư",
  [ROLE.GENERAL_MANAGER]: "Tổng quản lý",
  [ROLE.DEPARTMENT_1]: "Phòng ban 1",
  [ROLE.DEPARTMENT_2]: "Phòng ban 2",
  [ROLE.DEPARTMENT_3]: "Phòng ban 3",
};

/**
 * Tên role dạng chuỗi — dùng cho SignalR `JoinByRole(role)` (YC-20,
 * mục 9) và các API nhận `role` dạng text (Notification.staff-get-noti?role=).
 */
export const ROLE_NAMES: Record<number, string> = {
  [ROLE.ADMIN]: "admin",
  [ROLE.CONSULTANT]: "consultant",
  [ROLE.MANAGER]: "manager",
  [ROLE.WAREHOUSE]: "warehouse manager",
  [ROLE.CUSTOMER]: "customer",
  [ROLE.PRODUCTION_MANAGER]: "production manager",
  [ROLE.STAFF_RALO]: "staff",
  [ROLE.STAFF_CAT]: "staff",
  [ROLE.STAFF_IN]: "staff",
  [ROLE.STAFF_PHU]: "staff",
  [ROLE.STAFF_CAN]: "staff",
  [ROLE.STAFF_BOI]: "staff",
  [ROLE.STAFF_BE]: "staff",
  [ROLE.STAFF_DUT]: "staff",
  [ROLE.STAFF_DAN]: "staff",
  [ROLE.DESIGNER]: "designer",
  [ROLE.MATERIAL_MANAGER]: "material manager",
  [ROLE.GENERAL_MANAGER]: "general manager",
  [ROLE.DEPARTMENT_1]: "department",
  [ROLE.DEPARTMENT_2]: "department",
  [ROLE.DEPARTMENT_3]: "department",
};

/* ============================================================================
   2. DASHBOARD MẶC ĐỊNH THEO ROLE  (Instruction.md mục 13 — ma trận role)
   ============================================================================ */

/** Trang đích sau khi đăng nhập thành công, theo roleid. */
export const ROLE_DASHBOARDS: Record<number, string> = {
  [ROLE.ADMIN]: "/admin",
  [ROLE.CONSULTANT]: "/consultant",
  [ROLE.MANAGER]: "/manager",
  [ROLE.WAREHOUSE]: "/warehouse",
  [ROLE.CUSTOMER]: "/customer/profile",
  // Production manager vận hành xưởng -> dùng UI /productions-manager.
  [ROLE.PRODUCTION_MANAGER]: "/productions-manager",
  // Công nhân từng công đoạn đều vào /staff (màn hình lịch sản xuất của họ).
  [ROLE.STAFF_RALO]: "/staff",
  [ROLE.STAFF_CAT]: "/staff",
  [ROLE.STAFF_IN]: "/staff",
  [ROLE.STAFF_PHU]: "/staff",
  [ROLE.STAFF_CAN]: "/staff",
  [ROLE.STAFF_BOI]: "/staff",
  [ROLE.STAFF_BE]: "/staff",
  [ROLE.STAFF_DUT]: "/staff",
  [ROLE.STAFF_DAN]: "/staff",
  // Designer / material manager chưa có UI riêng -> về trang chủ để không kẹt.
  [ROLE.DESIGNER]: "/",
  [ROLE.MATERIAL_MANAGER]: "/inventory",
  [ROLE.GENERAL_MANAGER]: "/general-manager",
  [ROLE.DEPARTMENT_1]: "/",
  [ROLE.DEPARTMENT_2]: "/",
  [ROLE.DEPARTMENT_3]: "/",
};

/**
 * Trang đích khi đăng nhập (giữ hành vi cũ: consultant vào danh sách request,
 * customer về trang chủ).
 */
export const ROLE_LOGIN_REDIRECTS: Record<number, string> = {
  ...ROLE_DASHBOARDS,
  [ROLE.CONSULTANT]: "/consultant/requests",
  [ROLE.CUSTOMER]: "/",
};



/* ============================================================================
   3. KHU VỰC QUẢN TRỊ (management routes)
   ============================================================================ */

/** Các tiền tố route thuộc khu vực nội bộ (không phải khách hàng). */
export const MANAGEMENT_ROUTE_PREFIXES = [
  "/admin",
  "/manager",
  "/consultant",
  "/staff",
  "/warehouse",
  "/productions-manager",
  "/inventory",
  "/general-manager",
  "/materials-manager",
  "/designer",
] as const;

/**
 * Route chỉ role nào được vào. Route không có trong bảng thì mọi role đã
 * đăng nhập đều vào được.
 *
 * BE chỉ có 1..6 nên các khu vực nội bộ của FE dùng chung roleid:
 *   /staff                -> 6 (Staff)
 *   /productions-manager  -> 6 (Staff)
 *   /general-manager      -> 3 (Manager)
 *   /inventory            -> 4 (Warehouse)
 *   /materials-manager    -> 4 (Warehouse)
 */
export const ROUTE_ROLE_GUARDS: Record<string, number> = {
  "/admin": ROLE.ADMIN,
  "/consultant": ROLE.CONSULTANT,
  "/manager": ROLE.MANAGER,
  "/general-manager": ROLE.GENERAL_MANAGER,
  "/warehouse": ROLE.WAREHOUSE,
  "/inventory": ROLE.WAREHOUSE,
  "/materials-manager": ROLE.WAREHOUSE,
  "/staff": ROLE.STAFF_RALO,
  "/productions-manager": ROLE.PRODUCTION_MANAGER,
};

/**
 * Roleid tương đương — dùng khi nhiều roleid dùng chung một khu vực UI.
 *
 * BE tách mỗi công đoạn sản xuất thành một roleid riêng (7..15) nhưng FE chỉ
 * có một màn hình /staff cho tất cả công nhân. Không có bảng này thì
 * `requiredRoleForPath("/staff") === 7` sẽ chặn `staff cat` (8), `staff in` (9)...
 * -> công nhân bị đá sang /403 dù đúng quyền.
 */
export const ROLE_EQUIVALENTS: Record<number, number[]> = {
  // Mọi công nhân công đoạn đều dùng chung khu vực /staff.
  [ROLE.STAFF_RALO]: [
    ROLE.STAFF_CAT,
    ROLE.STAFF_IN,
    ROLE.STAFF_PHU,
    ROLE.STAFF_CAN,
    ROLE.STAFF_BOI,
    ROLE.STAFF_BE,
    ROLE.STAFF_DUT,
    ROLE.STAFF_DAN,
  ],
  // Manager và General Manager cùng xem khu vực kế hoạch.
  [ROLE.MANAGER]: [ROLE.GENERAL_MANAGER],
  [ROLE.GENERAL_MANAGER]: [ROLE.MANAGER],
  // Quản lý vật tư dùng chung khu vực kho.
  [ROLE.WAREHOUSE]: [ROLE.MATERIAL_MANAGER],
  [ROLE.MATERIAL_MANAGER]: [ROLE.WAREHOUSE],
};

/* ============================================================================
   4. TRANG CÔNG KHAI (không cần đăng nhập)
   ============================================================================ */

/**
 * Danh sách route public của FE — người chưa đăng nhập vẫn xem được.
 * ĐỒNG BỘ với BE.md mục 2.2: các endpoint BE cho phép anonymous
 * (`/login`, `/register`, `/api/Otps/*`, `/api/Payments/receipt/*`...).
 */
export const PUBLIC_ROUTE_PREFIXES = [
  "/",
  "/login",
  "/register",
  "/management-login",
  "/forgot-password",
  "/reset-password",
  "/about",
  "/products",
  "/look-up",
  "/checkout",
  "/order",
  "/order-detail",
  "/request-detail",
  "/reject-deal",
  /*
   * payos/cancel redirect về đây với ?status=cancel và có thể không có id
   * khi orderRequestId <= 0, prefix /reject-deal đã phủ route trần nên
   * route phải chịu được thiếu id.
   */
  "/payment",
  "/payment-success",
  "/payment-cancel",
  /*
   * payos/return redirect 302 về /payment-result khi thanh toán lỗi.
   * Redirect của PayOS là top-level navigation, không mang header Authorization
   * nên route này bắt buộc public.
   */
  "/payment-result",
  "/customer-receive",
  /*
   * accept-pay redirect 302 về /deal-invalid khi báo giá không còn hiệu lực.
   * Route này phải public.
   */
  "/deal-invalid",
  /*
   * Route nhận link thanh toán cọc trong email deal (orderRequestId + token)
   * rồi redirect sang PayOS — Instruction.md mục 4.6.
   */
  "/accept-pay",
] as const;

/* ============================================================================
   5. HELPER DÙNG CHUNG
   ============================================================================ */

/** Chuẩn hoá roleid về number an toàn. Trả 0 nếu không xác định (giống BE). */
export function normalizeRoleId(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Lấy dashboard mặc định theo role. Trả "/" nếu role không xác định. */
export function getDashboardForRole(roleId: unknown): string {
  return ROLE_DASHBOARDS[normalizeRoleId(roleId)] ?? "/";
}

/**
 * Roleid của user có thoả roleid yêu cầu không (tính cả role tương đương)?
 * Dùng ở proxy.ts và các guard phía client.
 */
export function roleMatches(userRoleId: unknown, requiredRoleId: number): boolean {
  const actual = normalizeRoleId(userRoleId);
  if (actual === requiredRoleId) return true;
  return (ROLE_EQUIVALENTS[requiredRoleId] ?? []).includes(actual);
}

/** Path này có thuộc khu vực quản trị không? (khớp theo ranh giới segment) */
export function isManagementPath(pathname: string): boolean {
  return MANAGEMENT_ROUTE_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
}

/**
 * Path này có phải route public không?
 *
 * Khớp theo RANH GIỚI SEGMENT: "/order" khớp "/order" và "/order/123" nhưng
 * KHÔNG khớp "/order-history". Trước đây dùng `pathname.startsWith(route)`
 * trần nên mọi route có tiền tố trùng (vd "/loginfoo", "/paymentadmin",
 * "/products-x") đều bị coi là public -> không cần đăng nhập là vào được.
 */
export function isPublicPath(pathname: string): boolean {
  if (pathname === "/") return PUBLIC_ROUTE_PREFIXES.includes("/");
  return PUBLIC_ROUTE_PREFIXES.some(
    (route) =>
      route !== "/" &&
      (pathname === route || pathname.startsWith(`${route}/`))
  );
}

/**
 * Role có được vào `pathname` không?
 * Trả `null` nếu không có luật chặn riêng (=> cho qua).
 *
 * Khớp theo ranh giới segment để "/staff" không khớp "/staffX".
 * Ưu tiên tiền tố DÀI NHẤT trước để sau này thêm luật con
 * (vd "/manager/report" riêng) vẫn ghi đè được luật cha "/manager".
 */
export function requiredRoleForPath(pathname: string): number | null {
  const prefixes = Object.keys(ROUTE_ROLE_GUARDS).sort(
    (a, b) => b.length - a.length
  );
  for (const prefix of prefixes) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return ROUTE_ROLE_GUARDS[prefix];
    }
  }
  return null;
}
