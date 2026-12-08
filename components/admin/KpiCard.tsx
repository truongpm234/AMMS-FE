"use client";

import React from "react";
import type { IconType } from "react-icons";

/*
 * ============================================================================
 * KpiCard — thẻ số liệu dùng ở dashboard admin
 * ----------------------------------------------------------------------------
 * Theo skill liquid-glass mục 7: "Card thống kê → glass + glass-edge, số liệu
 * text-3xl font-bold tabular-nums".
 *
 * `tabular-nums` là bắt buộc: số liệu nhảy khi polling mà không dùng chữ số
 * đẳng khoảng sẽ rung ngang, gây mỏi mắt khi nhìn 8 tiếng.
 * ============================================================================
 */

export type KpiTone = "primary" | "success" | "warning" | "danger" | "neutral";

/** Bảng màu ngữ nghĩa — khớp mục 2.3 của skill (màu = trạng thái, không tuỳ hứng). */
const TONE_STYLES: Record<KpiTone, { icon: string; value: string }> = {
  primary: { icon: "bg-[rgba(12,60,139,0.10)] text-[#0C3C8B]", value: "text-slate-900" },
  success: { icon: "bg-[rgba(16,185,129,0.12)] text-[#047857]", value: "text-slate-900" },
  warning: { icon: "bg-[rgba(238,188,33,0.14)] text-[#b45309]", value: "text-slate-900" },
  danger: { icon: "bg-[rgba(239,68,68,0.12)] text-[#b91c1c]", value: "text-[#b91c1c]" },
  neutral: { icon: "bg-[rgba(100,116,139,0.10)] text-[#475569]", value: "text-slate-900" },
};

export interface KpiCardProps {
  label: string;
  /** Giá trị đã format sẵn (số, tiền, phần trăm...). */
  value: string;
  icon: IconType;
  tone?: KpiTone;
  /** Dòng phụ dưới số liệu — ví dụ "12 dưới tồn tối thiểu". */
  hint?: string;
  /** Đang tải -> hiện skeleton thay vì số 0 gây hiểu nhầm. */
  loading?: boolean;
}

export default function KpiCard({
  label,
  value,
  icon: Icon,
  tone = "primary",
  hint,
  loading = false,
}: KpiCardProps) {
  const styles = TONE_STYLES[tone];

  return (
    <div className="glass glass-edge relative p-5 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 mb-1 truncate">{label}</p>

        {loading ? (
          <div
            className="h-9 w-24 rounded-md bg-slate-200/70 animate-pulse"
            aria-label="Đang tải"
          />
        ) : (
          <p
            className={`text-3xl font-bold tabular-nums leading-tight ${styles.value}`}
          >
            {value}
          </p>
        )}

        {hint && !loading && (
          <p className="text-xs text-slate-500 mt-1 truncate">{hint}</p>
        )}
      </div>

      <div
        className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 ${styles.icon}`}
        aria-hidden="true"
      >
        <Icon size={20} />
      </div>
    </div>
  );
}
