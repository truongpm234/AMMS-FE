"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiUsers,
  FiFileText,
  FiPackage,
  FiLayers,
  FiList,
  FiAlertTriangle,
  FiRefreshCw,
  FiTrendingUp,
  FiDollarSign,
  FiCheckCircle,
  FiClock,
  FiXCircle,
  FiActivity,
  FiMail,
} from "react-icons/fi";
import { dashboardApi, normalizeRate } from "@/apiRequests/dashboard";
import type { DashboardOverview } from "@/apiRequests/dashboard";
import { getErrorMessage } from "@/lib/httpAxios";
import { formatVietnameseNumber } from "@/utils/format";
import KpiCard from "@/components/admin/KpiCard";

/* =======================
   HELPERS
======================= */

/** Format tiền VND rút gọn cho thẻ KPI (1,5 tỷ / 450 triệu). */
function formatCompactVnd(value: number): string {
  if (!Number.isFinite(value) || value === 0) return "0 ₫";
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toLocaleString("vi-VN", {
      maximumFractionDigits: 1,
    })} tỷ`;
  }
  if (abs >= 1_000_000) {
    return `${(value / 1_000_000).toLocaleString("vi-VN", {
      maximumFractionDigits: 1,
    })} tr`;
  }
  return `${formatVietnameseNumber(value)} ₫`;
}

/** Format số đếm có phân cách nghìn. */
function formatCount(value: number | undefined): string {
  return formatVietnameseNumber(value ?? 0) || "0";
}

/** Nhãn tiếng Việt cho trạng thái đơn BE trả về (fallback: nguyên văn). */
const ORDER_STATUS_LABELS: Record<string, string> = {
  Scheduled: "Đã lên lịch",
  InProcessing: "Đang sản xuất",
  LayoutPending: "Chờ duyệt layout",
  Finished: "Hoàn thành sản xuất",
  Completed: "Hoàn thành",
  Cancelled: "Đã huỷ",
  Importing: "Đang nhập kho",
  Delivery: "Đang giao hàng",
  Accepted: "Đã đặt cọc",
  Paid: "Đã thanh toán đủ",
  Pending: "Chờ xử lý",
  Processing: "Đang xử lý",
  Verified: "Đã xác nhận",
  Waiting: "Chờ đặt cọc",
  Rejected: "Khách từ chối",
  Declined: "Đã từ chối",
};

/** Khoảng ngày mặc định: 30 ngày gần nhất (ISO date-time cho BE). */
function rangeFromDays(days: number): { fromDate: string; toDate: string } {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - days);
  return { fromDate: from.toISOString(), toDate: to.toISOString() };
}

/** Số ngày của khoảng hiện tại (để <select> hiển thị đúng lựa chọn). */
function rangeDays(range: { fromDate: string; toDate: string }): number {
  const from = new Date(range.fromDate).getTime();
  const to = new Date(range.toDate).getTime();
  const days = Math.round((to - from) / 86_400_000);
  return [7, 30, 90, 365].includes(days) ? days : 30;
}

/* =======================
   PAGE
======================= */

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [range, setRange] = useState(() => rangeFromDays(30));

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const overview = await dashboardApi.getOverview(range);
      setData(overview);
    } catch (e) {
      setError(getErrorMessage(e, "Không tải được dữ liệu tổng quan."));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    load();
  }, [load]);

  /* ---- Dữ liệu dẫn xuất ---- */
  const stockAlerts = data?.stock_alerts ?? [];
  const missingMaterials = data?.missing_materials ?? [];
  const stockMove = data?.stock_move_summary;
  const emailStats = data?.email_accepted_stats;

  /*
   * `order_tracking` được bọc useMemo riêng: nếu để `data?.order_tracking ?? []`
   * thì mỗi render tạo mảng mới -> `trackingTotal` bên dưới tính lại vô ích.
   */
  const orderTracking = useMemo(() => data?.order_tracking ?? [], [data]);

  const acceptanceRate = useMemo(
    () => normalizeRate(emailStats?.acceptance_rate),
    [emailStats]
  );

  /** Tổng số đơn theo trạng thái — dùng cho thanh tỉ lệ. */
  const trackingTotal = useMemo(
    () => orderTracking.reduce((sum, row) => sum + (row.count ?? 0), 0),
    [orderTracking]
  );

  return (
    <div className="space-y-6">
      {/* ===== HEADER ===== */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tổng quan hệ thống</h1>
          <p className="text-sm text-slate-500 mt-1">
            Số liệu tổng hợp từ{" "}
            <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">
              /api/Dashboard/overview
            </code>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-600" htmlFor="dash-range">
            Khoảng thời gian
          </label>
          <select
            id="dash-range"
            className="surface-flat px-3 py-2 text-sm text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0C3C8B]"
            value={rangeDays(range)}
            onChange={(e) => setRange(rangeFromDays(Number(e.target.value)))}
          >
            <option value={7}>7 ngày</option>
            <option value={30}>30 ngày</option>
            <option value={90}>90 ngày</option>
            <option value={365}>1 năm</option>
          </select>

          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="glass px-3 py-2 text-sm font-medium text-slate-700 flex items-center gap-2 hover:bg-white/90 transition-colors disabled:opacity-60 min-h-[40px]"
          >
            <FiRefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Làm mới
          </button>
        </div>
      </div>

      {/* ===== ERROR ===== */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.08)] px-4 py-3 text-sm text-[#b91c1c]"
        >
          <FiAlertTriangle size={18} className="flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-medium">Không tải được dữ liệu tổng quan</p>
            <p className="mt-0.5 text-[#b91c1c]/90">{error}</p>
          </div>
          <button
            type="button"
            onClick={load}
            className="text-xs font-semibold underline underline-offset-2 hover:no-underline"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* ===== KPI CHÍNH ===== */}
      <section aria-label="Chỉ số chính">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <KpiCard
            label="Người dùng"
            value={formatCount(data?.total_users)}
            hint={
              data?.active_users !== undefined
                ? `${formatCount(data.active_users)} đang hoạt động`
                : undefined
            }
            icon={FiUsers}
            tone="primary"
            loading={loading}
          />
          <KpiCard
            label="Yêu cầu báo giá"
            value={formatCount(data?.total_requests)}
            hint={
              data?.pending_requests
                ? `${formatCount(data.pending_requests)} chờ xử lý`
                : undefined
            }
            icon={FiFileText}
            tone="warning"
            loading={loading}
          />
          <KpiCard
            label="Đơn hàng sản xuất"
            value={formatCount(data?.total_orders)}
            hint={
              data?.in_progress_orders
                ? `${formatCount(data.in_progress_orders)} đang sản xuất`
                : undefined
            }
            icon={FiPackage}
            tone="success"
            loading={loading}
          />
          <KpiCard
            label="Nguyên vật liệu"
            value={formatCount(data?.total_materials)}
            hint={
              stockAlerts.length > 0
                ? `${stockAlerts.length} dưới tồn tối thiểu`
                : undefined
            }
            icon={FiLayers}
            tone={stockAlerts.length > 0 ? "danger" : "neutral"}
            loading={loading}
          />
        </div>
      </section>

      {/* ===== KPI TÀI CHÍNH + TRẠNG THÁI ===== */}
      <section aria-label="Tài chính và trạng thái">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <KpiCard
            label="Doanh thu"
            value={formatCompactVnd(data?.total_revenue ?? 0)}
            icon={FiTrendingUp}
            tone="success"
            loading={loading}
          />
          <KpiCard
            label="Đã thu cọc"
            value={formatCompactVnd(data?.total_deposit ?? 0)}
            icon={FiDollarSign}
            tone="primary"
            loading={loading}
          />
          <KpiCard
            label="Còn phải thu"
            value={formatCompactVnd(data?.total_remaining ?? 0)}
            icon={FiClock}
            tone="warning"
            loading={loading}
          />
          <KpiCard
            label="Đơn đã hoàn thành"
            value={formatCount(data?.completed_orders)}
            hint={
              data?.cancelled_orders
                ? `${formatCount(data.cancelled_orders)} đã huỷ`
                : undefined
            }
            icon={FiCheckCircle}
            tone="success"
            loading={loading}
          />
        </div>
      </section>

      {/* ===== HÀNG 2 CỘT: TRẠNG THÁI ĐƠN + NHẬP XUẤT KHO ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* --- Đơn theo trạng thái --- */}
        <section
          className="surface-flat overflow-hidden"
          aria-label="Đơn theo trạng thái"
        >
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <FiActivity className="text-[#0C3C8B]" size={17} />
              Đơn hàng theo trạng thái
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {formatCount(trackingTotal)} đơn
            </span>
          </div>

          <div className="p-5">
            {loading ? (
              <div className="space-y-3">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-8 rounded bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : orderTracking.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Chưa có dữ liệu trạng thái đơn hàng.
              </p>
            ) : (
              <ul className="space-y-3">
                {orderTracking.map((row, idx) => {
                  const count = row.count ?? 0;
                  const pct =
                    trackingTotal > 0
                      ? Math.round((count / trackingTotal) * 100)
                      : 0;
                  const label =
                    row.status_name ||
                    ORDER_STATUS_LABELS[row.status ?? ""] ||
                    row.status ||
                    "Không xác định";

                  return (
                    <li key={`${row.status ?? "unknown"}-${idx}`}>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-slate-700 truncate">{label}</span>
                        <span className="text-slate-900 font-semibold tabular-nums ml-3">
                          {formatCount(count)}
                          <span className="text-xs font-normal text-slate-400 ml-1">
                            ({pct}%)
                          </span>
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0C3C8B] transition-[width] duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* --- Nhập / xuất kho + email --- */}
        <section
          className="surface-flat overflow-hidden"
          aria-label="Nhập xuất kho và email"
        >
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <FiList className="text-[#0C3C8B]" size={17} />
              Nhập / xuất kho
            </h2>
          </div>

          <div className="p-5 space-y-5">
            {loading ? (
              <div className="grid grid-cols-3 gap-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-16 rounded bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-[rgba(16,185,129,0.08)] px-3 py-3">
                  <p className="text-xs text-slate-600 mb-1">Nhập kho</p>
                  <p className="text-xl font-bold text-[#047857] tabular-nums">
                    {formatCount(stockMove?.total_in)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {formatCount(stockMove?.in_count)} phiếu
                  </p>
                </div>
                <div className="rounded-xl bg-[rgba(59,130,246,0.08)] px-3 py-3">
                  <p className="text-xs text-slate-600 mb-1">Xuất kho</p>
                  <p className="text-xl font-bold text-[#1d4ed8] tabular-nums">
                    {formatCount(stockMove?.total_out)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {formatCount(stockMove?.out_count)} phiếu
                  </p>
                </div>
                <div className="rounded-xl bg-[rgba(100,116,139,0.08)] px-3 py-3">
                  <p className="text-xs text-slate-600 mb-1">Hoàn trả</p>
                  <p className="text-xl font-bold text-[#475569] tabular-nums">
                    {formatCount(stockMove?.total_return)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {formatCount(stockMove?.return_count)} phiếu
                  </p>
                </div>
              </div>
            )}

            {/* --- Email báo giá --- */}
            <div className="pt-4 border-t border-slate-200">
              <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2 mb-3">
                <FiMail className="text-[#0C3C8B]" size={15} />
                Email báo giá được chấp nhận
              </h3>

              {loading ? (
                <div className="h-10 rounded bg-slate-100 animate-pulse" />
              ) : (
                <>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="text-slate-600">
                      {formatCount(emailStats?.total_accepted)} /{" "}
                      {formatCount(emailStats?.total_sent)} email
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {Math.round(acceptanceRate * 100)}%
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#10b981] transition-[width] duration-300"
                      style={{ width: `${Math.round(acceptanceRate * 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <FiCheckCircle size={12} className="text-[#047857]" />
                      {formatCount(emailStats?.total_accepted)} chấp nhận
                    </span>
                    <span className="flex items-center gap-1">
                      <FiXCircle size={12} className="text-[#b91c1c]" />
                      {formatCount(emailStats?.total_rejected)} từ chối
                    </span>
                    <span className="flex items-center gap-1">
                      <FiClock size={12} className="text-[#b45309]" />
                      {formatCount(emailStats?.total_pending)} chờ
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* ===== CẢNH BÁO TỒN KHO ===== */}
      <section className="surface-flat overflow-hidden" aria-label="Cảnh báo tồn kho">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <FiAlertTriangle className="text-[#b45309]" size={17} />
            Cảnh báo tồn kho
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {stockAlerts.length} vật tư
          </span>
        </div>

        {loading ? (
          <div className="p-5 space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-10 rounded bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : stockAlerts.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">
            Không có vật tư nào dưới mức tồn kho tối thiểu.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f8fafc] text-slate-600">
                <tr>
                  <th className="px-5 py-3 font-medium">Mã</th>
                  <th className="px-5 py-3 font-medium">Tên vật tư</th>
                  <th className="px-5 py-3 font-medium text-right">Tồn kho</th>
                  <th className="px-5 py-3 font-medium text-right">Tối thiểu</th>
                  <th className="px-5 py-3 font-medium text-right">Còn thiếu</th>
                </tr>
              </thead>
              <tbody>
                {stockAlerts.map((m, idx) => {
                  const stock = m.stock_qty ?? 0;
                  const min = m.min_stock ?? 0;
                  const shortage = m.shortage ?? Math.max(min - stock, 0);

                  return (
                    <tr
                      key={`${m.material_id ?? m.code ?? "row"}-${idx}`}
                      className="border-b border-slate-100 last:border-0 hover:bg-[rgba(12,60,139,0.03)]"
                    >
                      <td className="px-5 py-3 font-medium text-slate-900">
                        {m.code ?? "—"}
                      </td>
                      <td className="px-5 py-3 text-slate-700">
                        {m.name ?? "—"}
                        {m.unit && (
                          <span className="text-xs text-slate-400 ml-1">
                            ({m.unit})
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right font-semibold text-[#b91c1c] tabular-nums">
                        {formatVietnameseNumber(stock)}
                      </td>
                      <td className="px-5 py-3 text-right text-slate-500 tabular-nums">
                        {formatVietnameseNumber(min)}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-[rgba(239,68,68,0.12)] text-[#b91c1c]">
                          <FiAlertTriangle size={11} />
                          {formatVietnameseNumber(shortage)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ===== VẬT TƯ THIẾU CHO SẢN XUẤT ===== */}
      {missingMaterials.length > 0 && (
        <section
          className="surface-flat overflow-hidden"
          aria-label="Vật tư thiếu cho sản xuất"
        >
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <FiLayers className="text-[#b91c1c]" size={17} />
              Vật tư thiếu cho sản xuất
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {missingMaterials.length} vật tư
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f8fafc] text-slate-600">
                <tr>
                  <th className="px-5 py-3 font-medium">Mã</th>
                  <th className="px-5 py-3 font-medium">Tên vật tư</th>
                  <th className="px-5 py-3 font-medium text-right">Cần</th>
                  <th className="px-5 py-3 font-medium text-right">Có sẵn</th>
                  <th className="px-5 py-3 font-medium text-right">Thiếu</th>
                </tr>
              </thead>
              <tbody>
                {missingMaterials.map((m, idx) => (
                  <tr
                    key={`${m.material_id ?? m.code ?? "row"}-${idx}`}
                    className="border-b border-slate-100 last:border-0 hover:bg-[rgba(12,60,139,0.03)]"
                  >
                    <td className="px-5 py-3 font-medium text-slate-900">
                      {m.code ?? "—"}
                    </td>
                    <td className="px-5 py-3 text-slate-700">
                      {m.name ?? "—"}
                      {m.unit && (
                        <span className="text-xs text-slate-400 ml-1">
                          ({m.unit})
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right text-slate-700 tabular-nums">
                      {formatVietnameseNumber(m.required_qty ?? 0)}
                    </td>
                    <td className="px-5 py-3 text-right text-slate-500 tabular-nums">
                      {formatVietnameseNumber(m.available_qty ?? 0)}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-[#b91c1c] tabular-nums">
                      {formatVietnameseNumber(m.shortage ?? 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ===== FOOTER: thời điểm BE tạo dữ liệu ===== */}
      {data?.generated_at && (
        <p className="text-xs text-slate-400 text-right">
          Dữ liệu tạo lúc {new Date(data.generated_at).toLocaleString("vi-VN")}
        </p>
      )}
    </div>
  );
}
