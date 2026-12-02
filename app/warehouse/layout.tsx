"use client";

import Footer from "@/components/Footer/Footer";
import { warehouseNavItems } from "@/components/sidebar/presets";
import Sidebar from "@/components/sidebar/Sidebar";
import RoleHeader from "@/components/Header/RoleHeader";
import { ConfigProvider } from "antd";
import { antdTheme } from "@/lib/antdTheme";
import { useRouter } from "next/navigation";
import React from "react";

export default function LayoutWarehouse({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  const userInfo = {
    name: "Quản lý kho",
    role: "Warehouse",
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT";
    router.push("/management-login");
  };
  const handleNavigate = (id: number, status?: string | null) => {
  if (!status) return;
  switch (status.toLowerCase()) {
    case "importing":
      router.push(`/warehouse/detail/${id}`);
      break;
    case "processing":
      router.push(`/warehouse/orders/${id}`);
      break;
    default:
      break;
  }
};

  return (
    <ConfigProvider theme={antdTheme}>
      <div className="app-canvas">
        {/* Sidebar */}
        <Sidebar
          className="bg-cyan-900 text-white"
          navItems={warehouseNavItems}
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
          <main className="flex-1 p-8">
            {children}
          </main>

          {/* Footer */}
          <Footer />
        </div>
      </div>
    </ConfigProvider>
  );
}
