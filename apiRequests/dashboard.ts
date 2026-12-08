import http from "@/lib/httpAxios";

/*
 * ============================================================================
 * Dashboard — 4 endpoint (tag "Dashboard" trong swagger)
 * ----------------------------------------------------------------------------
 *   GET /api/Dashboard/overview?fromDate=&toDate=   tổng quan theo khoảng ngày
 *   GET /api/Dashboard/kpi                          chỉ số KPI nhanh
 *   GET /api/Dashboard/alerts                       cảnh báo cần xử lý
 *   GET /api/Dashboard/health                       tình trạng hệ thống
 *
 * ⚠️ LƯU Ý QUAN TRỌNG VỀ SCHEMA
 * Swagger của BE (cả bản local lẫn bản live) KHÔNG khai báo response schema
 * cho 4 endpoint này — chỉ có `200: { description: "OK" }`. Vì vậy toàn bộ
 * type dưới đây được suy ra từ các endpoint nguồn mà BE tổng hợp lại
 * (StockMoves/summary, Materials/stock-alerts, Orders/tracking-by-status,
 * Requests/stats/email/accepted, ...) và đều là **optional**.
 *
 * Hệ quả thiết kế:
 *   1. Mọi field đều optional -> UI phải chịu được response rỗng/thiếu field.
 *   2. `normalizeDashboardOverview()` gom nhiều tên field có thể có về 1 shape
 *      chuẩn, để trang admin không phải rải `??` khắp nơi.
 *   3. Khi BE bổ sung schema, chỉ cần sửa file này.
 * ============================================================================
 */

/** Một dòng trong bảng "cảnh báo tồn kho" (nguồn: GET /api/Materials/stock-alerts). */
export interface DashboardStockAlert {
  material_id?: number;
  code?: string;
  name?: string;
  unit?: string;
  stock_qty?: number;
  min_stock?: number;
  /** Số lượng còn thiếu để đạt mức tối thiểu (BE tính sẵn nếu có). */
  shortage?: number;
  /** `low` | `out` | `critical` — BE có thể trả tên khác, UI đọc mềm. */
  level?: string;
}

/** Một dòng trong bảng "theo dõi đơn theo trạng thái" (Orders/tracking-by-status). */
export interface DashboardOrderTracking {
  status?: string;
  /** Tên trạng thái BE đã dịch sẵn (nếu có). */
  status_name?: string;
  count?: number;
}

/** Một dòng trong bảng "vật tư còn thiếu cho sản xuất" (BOM missing). */
export interface DashboardMissingMaterial {
  material_id?: number;
  code?: string;
  name?: string;
  unit?: string;
  required_qty?: number;
  available_qty?: number;
  shortage?: number;
}

/** Tổng hợp nhập/xuất kho (nguồn: GET /api/StockMoves/summary). */
export interface DashboardStockMoveSummary {
  total_in?: number;
  total_out?: number;
  total_return?: number;
  /** Số phiếu nhập / xuất trong kỳ. */
  in_count?: number;
  out_count?: number;
  return_count?: number;
}

/** Thống kê email báo giá đã được khách chấp nhận (Requests/stats/email/accepted). */
export interface DashboardEmailAcceptedStats {
  total_sent?: number;
  total_accepted?: number;
  total_rejected?: number;
  total_pending?: number;
  /** Tỉ lệ chấp nhận 0..1 (BE có thể trả 0..100 — UI tự chuẩn hoá). */
  acceptance_rate?: number;
}

/**
 * Response của `GET /api/Dashboard/overview`.
 * Tất cả optional — xem ghi chú đầu file.
 */
export interface DashboardOverview {
  /* ---- KPI đếm nhanh ---- */
  total_users?: number;
  active_users?: number;
  total_requests?: number;
  total_orders?: number;
  total_materials?: number;
  total_sub_products?: number;
  total_customers?: number;

  /* ---- KPI theo trạng thái ---- */
  pending_requests?: number;
  processing_requests?: number;
  completed_orders?: number;
  cancelled_orders?: number;
  in_progress_orders?: number;

  /* ---- Tài chính (VND) ---- */
  total_revenue?: number;
  total_deposit?: number;
  total_remaining?: number;
  total_paid?: number;

  /* ---- Danh sách chi tiết ---- */
  stock_alerts?: DashboardStockAlert[];
  order_tracking?: DashboardOrderTracking[];
  missing_materials?: DashboardMissingMaterial[];
  stock_move_summary?: DashboardStockMoveSummary;
  email_accepted_stats?: DashboardEmailAcceptedStats;

  /* ---- Khoảng thời gian BE đã áp dụng ---- */
  from_date?: string;
  to_date?: string;
  generated_at?: string;

  /** BE có thể bọc thêm các nhóm khác — giữ lại để không mất dữ liệu. */
  [key: string]: unknown;
}

/** Query cho `/api/Dashboard/overview` — cả 2 đều optional (ISO date-time). */
export interface DashboardOverviewQuery {
  fromDate?: string;
  toDate?: string;
}

/* ============================================================================
 * Chuẩn hoá
 * ==========================================================================*/

/** Đọc số an toàn: chấp nhận number, chuỗi số, null/undefined -> fallback. */
function num(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

/**
 * Gom nhiều tên field có thể có về 1 con số.
 *
 * Vì BE chưa khai schema, cùng một con số có thể xuất hiện dưới nhiều tên
 * (`total_users` / `totalUsers` / `user_count`). Hàm này thử lần lượt và lấy
 * giá trị đầu tiên khác `undefined`.
 */
function pickNumber(source: Record<string, unknown>, keys: string[]): number {
  for (const key of keys) {
    const v = source[key];
    if (v !== undefined && v !== null && v !== "") return num(v);
  }
  return 0;
}

/** Lấy mảng đầu tiên tồn tại trong danh sách tên field; không có -> []. */
function pickArray<T>(source: Record<string, unknown>, keys: string[]): T[] {
  for (const key of keys) {
    const v = source[key];
    if (Array.isArray(v)) return v as T[];
  }
  return [];
}

/** Lấy object con đầu tiên tồn tại trong danh sách tên field. */
function pickObject(
  source: Record<string, unknown>,
  keys: string[]
): Record<string, unknown> | undefined {
  for (const key of keys) {
    const v = source[key];
    if (v && typeof v === "object" && !Array.isArray(v)) {
      return v as Record<string, unknown>;
    }
  }
  return undefined;
}

/**
 * Chuẩn hoá response `/api/Dashboard/overview` về `DashboardOverview`.
 *
 * Chịu được: response rỗng, response bọc trong `data`, field đặt tên khác nhau.
 * Không ném lỗi — luôn trả object dùng được cho UI.
 */
export function normalizeDashboardOverview(raw: unknown): DashboardOverview {
  // BE có thể bọc payload trong `data` (một số endpoint cũ làm vậy).
  const root =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};

  const src =
    root.data && typeof root.data === "object" && !Array.isArray(root.data)
      ? (root.data as Record<string, unknown>)
      : root;

  const stockMoveRaw = pickObject(src, [
    "stock_move_summary",
    "stockMoveSummary",
    "stock_moves",
  ]);

  const emailRaw = pickObject(src, [
    "email_accepted_stats",
    "emailAcceptedStats",
    "email_stats",
  ]);

  return {
    total_users: pickNumber(src, ["total_users", "totalUsers", "user_count"]),
    active_users: pickNumber(src, ["active_users", "activeUsers"]),
    total_requests: pickNumber(src, [
      "total_requests",
      "totalRequests",
      "request_count",
    ]),
    total_orders: pickNumber(src, ["total_orders", "totalOrders", "order_count"]),
    total_materials: pickNumber(src, [
      "total_materials",
      "totalMaterials",
      "material_count",
    ]),
    total_sub_products: pickNumber(src, [
      "total_sub_products",
      "totalSubProducts",
      "sub_product_count",
    ]),
    total_customers: pickNumber(src, [
      "total_customers",
      "totalCustomers",
      "customer_count",
    ]),

    pending_requests: pickNumber(src, ["pending_requests", "pendingRequests"]),
    processing_requests: pickNumber(src, [
      "processing_requests",
      "processingRequests",
    ]),
    completed_orders: pickNumber(src, ["completed_orders", "completedOrders"]),
    cancelled_orders: pickNumber(src, [
      "cancelled_orders",
      "cancelledOrders",
      "canceled_orders",
    ]),
    in_progress_orders: pickNumber(src, [
      "in_progress_orders",
      "inProgressOrders",
    ]),

    total_revenue: pickNumber(src, ["total_revenue", "totalRevenue", "revenue"]),
    total_deposit: pickNumber(src, [
      "total_deposit",
      "totalDeposit",
      "deposit_total",
    ]),
    total_remaining: pickNumber(src, [
      "total_remaining",
      "totalRemaining",
      "remaining_total",
    ]),
    total_paid: pickNumber(src, ["total_paid", "totalPaid", "paid_total"]),

    stock_alerts: pickArray<DashboardStockAlert>(src, [
      "stock_alerts",
      "stockAlerts",
      "low_stock_materials",
    ]),
    order_tracking: pickArray<DashboardOrderTracking>(src, [
      "order_tracking",
      "orderTracking",
      "orders_by_status",
    ]),
    missing_materials: pickArray<DashboardMissingMaterial>(src, [
      "missing_materials",
      "missingMaterials",
    ]),

    stock_move_summary: stockMoveRaw
      ? {
          total_in: num(stockMoveRaw.total_in ?? stockMoveRaw.totalIn),
          total_out: num(stockMoveRaw.total_out ?? stockMoveRaw.totalOut),
          total_return: num(stockMoveRaw.total_return ?? stockMoveRaw.totalReturn),
          in_count: num(stockMoveRaw.in_count ?? stockMoveRaw.inCount),
          out_count: num(stockMoveRaw.out_count ?? stockMoveRaw.outCount),
          return_count: num(stockMoveRaw.return_count ?? stockMoveRaw.returnCount),
        }
      : undefined,

    email_accepted_stats: emailRaw
      ? {
          total_sent: num(emailRaw.total_sent ?? emailRaw.totalSent),
          total_accepted: num(emailRaw.total_accepted ?? emailRaw.totalAccepted),
          total_rejected: num(emailRaw.total_rejected ?? emailRaw.totalRejected),
          total_pending: num(emailRaw.total_pending ?? emailRaw.totalPending),
          acceptance_rate: num(
            emailRaw.acceptance_rate ?? emailRaw.acceptanceRate
          ),
        }
      : undefined,

    from_date: typeof src.from_date === "string" ? src.from_date : undefined,
    to_date: typeof src.to_date === "string" ? src.to_date : undefined,
    generated_at:
      typeof src.generated_at === "string" ? src.generated_at : undefined,
  };
}

/** Chuẩn hoá tỉ lệ về 0..1 (BE có thể trả 0..1 hoặc 0..100). */
export function normalizeRate(value: number | undefined): number {
  if (!value || !Number.isFinite(value) || value <= 0) return 0;
  return value > 1 ? Math.min(value / 100, 1) : value;
}

export const dashboardApi = {
  /**
   * GET /api/Dashboard/overview?fromDate=&toDate=
   * Trả về shape đã chuẩn hoá — không bao giờ null.
   */
  getOverview: async (
    query: DashboardOverviewQuery = {}
  ): Promise<DashboardOverview> => {
    const params = new URLSearchParams();
    if (query.fromDate) params.append("fromDate", query.fromDate);
    if (query.toDate) params.append("toDate", query.toDate);
    const qs = params.toString();

    const res = await http.get<unknown>(
      `/api/Dashboard/overview${qs ? `?${qs}` : ""}`
    );
    return normalizeDashboardOverview(res);
  },

  /** GET /api/Dashboard/kpi — chỉ số KPI nhanh (shape chưa khai báo). */
  getKpi: () => http.get<unknown>("/api/Dashboard/kpi"),

  /** GET /api/Dashboard/alerts — cảnh báo cần xử lý (shape chưa khai báo). */
  getAlerts: () => http.get<unknown>("/api/Dashboard/alerts"),

  /** GET /api/Dashboard/health — tình trạng hệ thống (shape chưa khai báo). */
  getHealth: () => http.get<unknown>("/api/Dashboard/health"),
};
