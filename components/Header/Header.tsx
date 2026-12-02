"use client";
import React, { useState } from "react";
import { useCustomer } from "@/context/CustomerContext";
import { useAuth } from "@/lib/auth-context";
import { getDashboardForRole } from "@/lib/roles";
import { UserOutlined, SearchOutlined, CloseOutlined } from "@ant-design/icons";
import { Avatar, Button, Space } from "antd";
import Link from "next/link";
import { Suspense } from "react";
import HeaderSearch from "./HeaderSearch";
import GooeyNav from "../Bits/GooeyNav";

export default function Header() {
  const { customer, isLoggedIn, isLoading } = useCustomer();
  const { user: authUser, isAuthenticated } = useAuth();
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  /*
   * Header landing hiển thị cho MỌI người (kể cả nhân viên nội bộ). Trước đây
   * chỉ đọc useCustomer() nên nhân viên đã đăng nhập vẫn thấy nút "Đăng nhập".
   */
  const isAnyLoggedIn = isLoggedIn || isAuthenticated;
  const displayName = authUser?.full_name || customer?.name || "Tài khoản";
  /* Nhân viên nội bộ không có hồ sơ ở /customer/profile -> trỏ dashboard của họ. */
  const profileHref = isAuthenticated
    ? getDashboardForRole(authUser?.role_id)
    : "/customer/profile";

  const navItems = [
    // { label: "Về chúng tôi", href: "/about" },
    // { label: "Sản phẩm", href: "/products" },
    { label: "Tra cứu đơn", href: "/look-up" },
  ];

  return (
    <div>
      <div
        className="glass glass-strong sticky top-0 z-50 mx-auto flex flex-wrap justify-between items-center transition-all duration-300 ease-in-out px-4 sm:px-10 py-2 min-h-[64px] rounded-none border-x-0 border-t-0"
      >
        {/* Left Section: Logo  */}
        <div className="flex items-center gap-4">
          <div className="text-xl font-bold">
            <Link href="/">
              {/* <span className="text-primary uppercase ">In Ấn Đại Phúc Hải</span> */}
              <img src="/assets/images/logo_removed.png" alt="Logo" className="h-[60px] w-auto object-contain" />
            </Link>
          </div>
        </div>

        {/* Center Section: Navigation or Search Input */}
        <div className="flex-1 flex justify-center px-4">
          <div className={`transition-all duration-300 ${isSearchOpen ? "w-full max-w-2xl" : "w-auto"}`}>
            {isSearchOpen ? (
              <Suspense>
                <HeaderSearch placeholder="Tìm kiếm sản phẩm in ấn ..." className="w-full" />
              </Suspense>
            ) : (
              <div className="hidden sm:block">
                <GooeyNav
                  items={navItems}
                  particleCount={5}
                  particleR={50}
                  particleDistances={[90, 10]}
                  colors={[1, 1]} // Using default/custom colors logic from GooeyNav
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Section: User Controls */}
        <div className="flex items-center">
          {/* Mobile User Controls (Visible on small screens) */}
          <div className="flex items-center space-x-3 sm:hidden">
            {!isLoading && (
              isAnyLoggedIn ? (
                <Link href={profileHref}>
                  <Avatar
                    size="default"
                    icon={<UserOutlined />}
                    className="bg-[var(--color-primary)] cursor-pointer hover:opacity-80 transition-opacity"
                  />
                </Link>
              ) : (
                <Link href="/login">
                  <Button type="primary" size="small" ghost className="border-[var(--color-primary)] text-[var(--color-primary)]">
                    Đăng nhập
                  </Button>
                </Link>
              )
            )}
          </div>
          {/* right search */}
          {/* Icon phải dùng màu tối: header nay là glass SÁNG, icon trắng sẽ vô hình */}
          <Button
            type="text"
            icon={isSearchOpen ? <CloseOutlined /> : <SearchOutlined />}
            onClick={() => setIsSearchOpen(!isSearchOpen)}
            aria-label={isSearchOpen ? "Đóng tìm kiếm" : "Mở tìm kiếm"}
            className="flex items-center justify-center text-slate-700 hover:bg-[rgba(12,60,139,0.06)]"
          />

          {/* Desktop User Controls */}
          <div className="hidden sm:flex justify-items-center items-center space-x-4">
            {!isLoading && (
              isAnyLoggedIn ? (
                <Link href={profileHref}>
                  <div className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity">
                    <Avatar
                      size="default"
                      icon={<UserOutlined />}
                      className="bg-[var(--color-primary)]"
                    />
                    <span className="text-[var(--color-primary)] font-medium hidden lg:inline">
                      {displayName.split(' ').pop()}
                    </span>
                  </div>
                </Link>
              ) : (
                <Space size="middle">
                  <Link href="/login">
                    <Button
                      type="primary"
                      ghost
                      className="border-[var(--color-primary)] text-[var(--color-primary)] hover:border-[var(--color-primary-dark)] hover:text-[var(--color-primary-dark)]"
                    >
                      Đăng nhập
                    </Button>
                  </Link>
                </Space>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
