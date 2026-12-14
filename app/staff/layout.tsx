"use client";

import { clearAuthStorage, useAuth } from "@/lib/auth-context";
import { ROLE_LABELS } from "@/lib/roles";

import Footer from "@/components/Footer/Footer";
import { staffNavItems } from "@/components/sidebar/presets";
import Sidebar from "@/components/sidebar/Sidebar";
import RoleHeader from "@/components/Header/RoleHeader";
import { App, ConfigProvider } from "antd";
import { antdTheme } from "@/lib/antdTheme";
import { useRouter } from "next/navigation";
import React from "react";

export default function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  /*
   * Tên + nhãn role lấy từ phiên đăng nhập THẬT (useAuth -> localStorage).
   * Trước đây khối này hardcode ("Công nhân") nên mọi tài khoản đều hiện
   * cùng một tên trên header — sai với người dùng thật.
   */
  const { user } = useAuth();
  const userInfo = {
    name: user?.full_name || "Công nhân",
    role: ROLE_LABELS[6],
  };

  const handleLogout = () => {
    clearAuthStorage();
    router.push("/management-login");
  };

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
            className="bg-orange-900 text-white"
            navItems={staffNavItems}
            onLogout={handleLogout}
          />

          {/* Content area (né sidebar) */}
          <div className="ml-72 flex min-h-screen flex-col">
            <RoleHeader
              userInfo={userInfo}
              onLogout={handleLogout}
            />
            {/* Main */}
            <main className="flex-1 p-8">{children}</main>

            {/* Footer */}
            <Footer />
          </div>
        </div>
      </App>
</ConfigProvider>
  );
}