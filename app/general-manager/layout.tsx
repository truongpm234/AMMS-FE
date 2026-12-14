"use client";

import { clearAuthStorage, useAuth } from "@/lib/auth-context";
import { ROLE_LABELS } from "@/lib/roles";

import Footer from "@/components/Footer/Footer";
import { generalManagerNavItems } from "@/components/sidebar/presets";
import Sidebar from "@/components/sidebar/Sidebar";
import RoleHeader from "@/components/Header/RoleHeader";
import { App, ConfigProvider } from "antd";
import { roleTheme } from "@/lib/antdTheme";
import { useRouter } from "next/navigation";
import React from "react";

export default function LayoutWarehouse({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  /*
   * Tên + nhãn role lấy từ phiên đăng nhập THẬT (useAuth -> localStorage).
   * Trước đây khối này hardcode ("Giám đốc") nên mọi tài khoản đều hiện
   * cùng một tên trên header — sai với người dùng thật.
   */
  const { user } = useAuth();
  const userInfo = {
    name: user?.full_name || "Giám đốc",
    role: ROLE_LABELS[3],
  };

    const handleNavigate = (id: number, status?: string | null) => {
  if (!status) return;
  switch (status.toLowerCase()) {
    case "scheduled":
      router.push(`/general-manager/production-approval?orderId=${id}`);
      break;
    default:
      //router.push(`/general-manager/production-approval`);
      break;
  }
};

  const handleLogout = () => {
    clearAuthStorage();
    router.push("/management-login");
  };

  return (
    <ConfigProvider theme={roleTheme("#78350f")}>
      {/*
       * <App> BẮT BUỘC để Modal.confirm / message / notification dạng
       * static method nhận được theme của ConfigProvider.
       * antd v6 render static method vào React root RIÊNG -> không đọc
       * được ConfigProvider context nếu thiếu <App>.
       */}
      <App>
        <div 
          className="app-canvas"
          style={{ 
            '--color-primary': '#78350f', 
            '--color-primary-light': '#b45309', 
            '--color-primary-dark': '#78350f' 
          } as React.CSSProperties}
        >
        {/* Sidebar */}
        <Sidebar
          className="bg-amber-900 text-white"
          navItems={generalManagerNavItems}
          onLogout={handleLogout}
        />

        {/* Content area (né sidebar) */}
        <div className="ml-72 flex min-h-screen flex-col">
          <RoleHeader
            userInfo={userInfo}
            onLogout={handleLogout}
            onNavigateToRequest={handleNavigate}
            theme="amber"
          />
          {/* Main */}
          <main className="flex-1 p-8">
            {children}
          </main>

          {/* Footer */}
          <Footer />
        </div>
      </div>
      </App>
</ConfigProvider>
  );
}
