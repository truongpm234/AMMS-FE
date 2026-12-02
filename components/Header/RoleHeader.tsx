"use client";

import React from "react";
import { Avatar, Dropdown } from "antd";
import { UserOutlined, SettingOutlined, LogoutOutlined } from "@ant-design/icons";
import NotificationPanel from "@/components/notifications/NotificationPanel";
import { useNotifications } from "@/hooks/useNotifications";
import envConfig from "@/lib/config";
import { ROLE_LABELS, ROLE_NAMES, normalizeRoleId } from "@/lib/roles";

interface RoleHeaderProps {
  userInfo?: {
    name: string;
    role: string;
    avatar?: string;
  };
  onLogout?: () => void;
  onNavigateToRequest?: (requestId: number, status?: string | null) => void;
  accessToken?: string;
  className?: string;
  theme?: "default" | "purple" | "blue" | "amber";
}

/*
 * URL hub SignalR — KHÔNG hardcode nữa.
 *
 * TRƯỚC ĐÂY: const HUB_URL = "https://mmes-sep490.onrender.com/hubs/realtime"
 * NAY     : ghép từ envConfig.NEXT_API_ENDPOINT (lib/config.ts).
 *           => Đổi BE bằng cách đổi .env.local, không sửa code.
 */
const HUB_URL = `${envConfig.NEXT_API_ENDPOINT}/hubs/realtime`;

export default function RoleHeader({
  userInfo,
  onLogout,
  onNavigateToRequest,
  accessToken,
  className = "",
  theme = "default",
}: RoleHeaderProps) {
  const [isVisible, setIsVisible] = React.useState(true);
  const [scrolled, setScrolled] = React.useState(false);
  const [localUser, setLocalUser] = React.useState<any>(null);

  React.useEffect(() => {
    const handleScroll = () => {
      setIsVisible(window.scrollY < 10);
      setScrolled(window.scrollY > 4);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });

    try {
      const stored = localStorage.getItem("user");
      if (stored) setLocalUser(JSON.parse(stored));
    } catch (err) { }

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);
  const {
    notifications,
    unreadCount,
    connected,
    markAsRead,
    markAllAsRead,
    clearAll,
  } = useNotifications({
    hubUrl: HUB_URL,
    /*
     * `role` phải là TÊN role dạng chuỗi (SignalR JoinByRole + API
     * Notification.staff-get-noti?role=). Trước đây lấy `userInfo.role` —
     * đó là NHÃN TIẾNG VIỆT ("Quản lý", "Quản trị viên") nên BE không khớp
     * được group nào và thông báo realtime không bao giờ tới.
     * Nay suy ra từ role_id thật trong localStorage qua ROLE_NAMES.
     */
    role: ROLE_NAMES[normalizeRoleId(localUser?.role_id)] ?? "",
    roleId: localUser?.role_id,
    userId: localUser?.user_id,
    accessToken,
    onNewNotification: (n) => {
      // Tích hợp toast tại đây, ví dụ với sonner:
      // toast.info(n.message, { description: n.title });
      console.log("[Notification]", n);
    },
  });

  /* Nhãn role hiển thị: ưu tiên role_id thật, fallback về prop của layout. */
  const roleLabel =
    ROLE_LABELS[normalizeRoleId(localUser?.role_id)] || userInfo?.role || "Công ty in ấn";

  const menuItems = [
    { key: "profile", label: "Hồ sơ cá nhân", icon: <UserOutlined /> },
    { key: "settings", label: "Cài đặt", icon: <SettingOutlined /> },
    { type: "divider" as const },
    { key: "logout", label: "Đăng xuất", icon: <LogoutOutlined />, danger: true, onClick: onLogout },
  ];

  const isPurple = theme === "purple";
  const isBlue = theme === "blue";
  const isAmber = theme === "amber";

  /*
   * Header = tầng điều hướng → dùng glass-strong (blur 24px) để nổi trên nội dung.
   * Chữ luôn đậm (slate-800) vì nền glass sáng — đảm bảo tương phản ≥ 4.5:1.
   * Màu theme chỉ còn ở avatar + hover, không tô nền header nữa.
   */
  const headerBgClass = "glass glass-strong rounded-none border-x-0 border-t-0 text-slate-800";

  return (
    <header
      className={`sticky top-0 z-40 w-full border-b
        px-6 py-3 flex justify-between items-center
        transition-all duration-500 ease-in-out
        ${isVisible ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0 pointer-events-none"}
        ${scrolled ? "shadow-[var(--glass-shadow-md)]" : ""}
        ${headerBgClass} ${className}`}
    >
      <div />

      <div className="flex items-center gap-6">
        <NotificationPanel
          notifications={notifications}
          unreadCount={unreadCount}
          connected={connected}
          onMarkAsRead={markAsRead}
          onMarkAllAsRead={markAllAsRead}
          onClearAll={clearAll}
          onNavigate={onNavigateToRequest}
          theme={theme}
        />

        <Dropdown menu={{ items: menuItems }} placement="bottomRight" arrow>
          <div className="flex items-center gap-3 cursor-pointer group py-1 px-2 rounded-lg transition-all duration-200 hover:bg-[rgba(12,60,139,0.06)]">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold leading-tight text-slate-800 transition-colors group-hover:text-[var(--color-primary)]">
                {localUser?.full_name || userInfo?.name || "Người dùng"}
              </p>
              <p className="text-[11px] uppercase tracking-wider font-medium mt-0.5 text-slate-500">
                {roleLabel}
              </p>
            </div>
            <Avatar
              size="default"
              src={userInfo?.avatar}
              icon={!userInfo?.avatar && <UserOutlined />}
              className={isPurple
                ? "bg-purple-800 text-white border border-purple-700"
                : isBlue
                  ? "bg-blue-800 text-white border border-blue-700"
                  : isAmber
                    ? "bg-amber-800 text-white border border-amber-700"
                    : "bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20"}
            />
          </div>
        </Dropdown>
      </div>
    </header>
  );
}