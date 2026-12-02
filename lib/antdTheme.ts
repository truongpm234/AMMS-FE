import type { ThemeConfig } from "antd";

/**
 * Theme antd dùng chung cho toàn app — nguồn sự thật duy nhất.
 *
 * Vì sao tập trung ở đây thay vì sửa className từng <Table>/<Modal>:
 *  - 46 file dùng <Table>, 23 file dùng <Modal> → sửa tay không bền
 *  - antd v6 dùng CSS-in-JS, ghi đè bằng selector `.ant-*` dễ vỡ khi nâng version
 *  - ConfigProvider token là cách antd khuyến nghị (skill mục 12, ưu tiên #1)
 *
 * Quy tắc MES: bảng/form là tầng DỮ LIỆU → phẳng, không glass.
 * Chỉ Modal/Drawer được trong suốt để class .glass bên ngoài tự lo nền.
 */
export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: "#0C3C8B",
    colorSuccess: "#10b981",
    colorError: "#ef4444",
    colorWarning: "#EEBC21",
    colorText: "#0f172a",
    colorTextSecondary: "#475569",
    colorBorder: "#e2e8f0",
    colorBgContainer: "#ffffff",
    borderRadius: 12,
    fontFamily: "var(--font-inter), system-ui, sans-serif",
    fontSize: 14,
  },
  components: {
    Table: {
      headerBg: "#f8fafc",
      headerColor: "#334155",
      headerSplitColor: "transparent",
      rowHoverBg: "rgba(12, 60, 139, 0.03)",
      borderColor: "#e2e8f0",
      cellPaddingBlock: 12,
    },
    Modal: {
      // Để .glass / .glass-strong bên ngoài tự lo nền — nếu không antd phủ trắng đè lên
      contentBg: "transparent",
      headerBg: "transparent",
      footerBg: "transparent",
    },
    Card: {
      bodyPadding: 20,
    },
    Input: {
      activeBorderColor: "#0C3C8B",
      hoverBorderColor: "#608BC1",
      activeShadow: "0 0 0 2px rgba(12, 60, 139, 0.12)",
    },
    Select: {
      optionSelectedBg: "rgba(12, 60, 139, 0.08)",
    },
    Pagination: {
      itemActiveBg: "rgba(12, 60, 139, 0.08)",
    },
  },
};

/**
 * Theme riêng theo role — chỉ đổi màu chủ đạo, kế thừa toàn bộ phần còn lại.
 * Dùng: <ConfigProvider theme={roleTheme("#581c87")}>
 */
export function roleTheme(colorPrimary: string): ThemeConfig {
  return {
    ...antdTheme,
    token: { ...antdTheme.token, colorPrimary },
  };
}
