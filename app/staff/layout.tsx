"use client";

import Footer from "@/components/Footer/Footer";
import { staffNavItems } from "@/components/sidebar/presets";
import Sidebar from "@/components/sidebar/Sidebar";
import RoleHeader from "@/components/Header/RoleHeader";
import { ConfigProvider } from "antd";
import { antdTheme } from "@/lib/antdTheme";
import { useRouter } from "next/navigation";
import React from "react";

export default function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  const userInfo = {
    name: "Nhân viên",
    role: "Staff",
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT";
    router.push("/management-login");
  };

  return (
    <ConfigProvider theme={antdTheme}>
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
    </ConfigProvider>
  );
}