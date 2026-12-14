"use client";

import { clearAuthStorage, useAuth } from "@/lib/auth-context";
import { ROLE_LABELS } from "@/lib/roles";

import Footer from "@/components/Footer/Footer";
import { productionsManagerNavItems } from "@/components/sidebar/presets";
import Sidebar from "@/components/sidebar/Sidebar";
import RoleHeader from "@/components/Header/RoleHeader";
import { App, ConfigProvider } from "antd";
import { antdTheme } from "@/lib/antdTheme";
import { useRouter } from "next/navigation";
import React, { useEffect, useRef } from "react";
import { tasksApi } from "@/apiRequests/tasks";
import { showErrorToast } from "@/utils/toastService";

export default function ProductionsManagerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  /*
   * Tên + nhãn role lấy từ phiên đăng nhập THẬT (useAuth -> localStorage).
   * Trước đây khối này hardcode ("Quản lý sản xuất") nên mọi tài khoản đều hiện
   * cùng một tên trên header — sai với người dùng thật.
   */
  const { user } = useAuth();
  const userInfo = {
    name: user?.full_name || "Quản lý sản xuất",
    role: ROLE_LABELS[6],
  };

  const handleLogout = () => {
    clearAuthStorage();
    router.push("/management-login");
  };

const handleNavigate = (id: number, status?: string | null) => {
  if (!status) return;
  switch (status.toLowerCase()) {
    case "active":
      router.push(`/productions-manager/production/${id}`);
      break;
    case "scheduled":
      router.push(`/productions-manager/production/${id}`);
      break;
    case "waiting":
      router.push(`/productions-manager/production/${id}`);
      break;
    case "processing":
      router.push(`/productions-manager/production/${id}`);
      break;
    default:
      break;
  }
};

  // GLOBAL SCANNER LOGIC FOR DECODE & NAVIGATE
  const callApiRef = useRef<any>(null);

  useEffect(() => {
    callApiRef.current = async (token: string) => {
      try {
        const data = await tasksApi.decodeQr({ token });
        const decodeResult = data.data ?? data;
        sessionStorage.setItem("qr_decode_result", JSON.stringify(decodeResult));
        router.push(`/productions-manager/task-detail/${decodeResult.task_id}`);
      } catch (error: any) {
        showErrorToast(error.message || "Lỗi khi đọc mã QR");
      }
    };
  }, [router]);

  useEffect(() => {
    let buffer = "";
    let lastKeyTime = 0;
    let scanTimer: NodeJS.Timeout | null = null;

    const finishScan = () => {
      const value = buffer.trim();
      if (value.length >= 6 && callApiRef.current) {
        callApiRef.current(value);
      }
      buffer = "";
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      const now = Date.now();
      if (now - lastKeyTime > 200) {
        buffer = "";
      }
      lastKeyTime = now;

      if (e.key === "Enter") {
        e.preventDefault();
        if (scanTimer) clearTimeout(scanTimer);
        finishScan();
        return;
      }
      if (e.key.length === 1) {
        buffer += e.key;
      }
      if (scanTimer) clearTimeout(scanTimer);
      scanTimer = setTimeout(() => {
        finishScan();
      }, 300);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (scanTimer) clearTimeout(scanTimer);
    };
  }, []);

  return (
    <ConfigProvider theme={antdTheme}>
      {/*
       * <App> BẮT BUỘC để Modal.confirm / message / notification dạng
       * static method nhận được theme của ConfigProvider.
       * antd v6 render static method vào React root RIÊNG -> không đọc
       * được ConfigProvider context nếu thiếu <App>.
       */}
      <App>
        <div className="app-canvas">
          {/* Sidebar */}
          <Sidebar
            className="bg-emerald-900 text-white"
            navItems={productionsManagerNavItems}
            onLogout={handleLogout}
          />

          {/* Content area (né sidebar) */}
          <div className="ml-72 flex min-h-screen flex-col">
            <RoleHeader
              userInfo={userInfo}
              onLogout={handleLogout}
              onNavigateToRequest={handleNavigate}
            />
            {/* Main */}
            <main className="flex-1 p-4">{children}</main>

            {/* Footer */}
            <Footer />
          </div>
        </div>
      </App>
</ConfigProvider>
  );
}