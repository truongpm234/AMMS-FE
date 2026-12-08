import {
  FiLogOut,
  FiShoppingCart,
  FiPackage,
  FiList,
  FiUsers,
  FiBarChart2,
  FiSettings,
  FiHome,
  FiDollarSign,
  FiUser,
  FiCalendar,
  FiFileText,
  FiCreditCard,
} from "react-icons/fi";
import { LuLayoutDashboard } from "react-icons/lu";
import { FaSuitcase, FaUserPlus, FaWarehouse } from "react-icons/fa";
import { MdDashboard } from "react-icons/md";
import { NavItem } from "./Sidebar";
import { TbTruckDelivery, TbPackageExport } from "react-icons/tb";

// Preset cho Designer
export const designerNavItems: NavItem[] = [
  {
    path: "/requests",
    label: "Yêu cầu đã duyệt",
    icon: FiList,
    basePath: "/designer",
  },
  {
    path: "/",
    label: "Đăng xuất",
    icon: FiLogOut,
    isLogout: true,
  },
];

// Preset cho Consultant
export const consultantNavItems: NavItem[] = [
  {
    path: "/",
    label: "Tạo đơn hàng",
    icon: FiShoppingCart,
    basePath: "/consultant",
  },
  {
    path: "/requests",
    label: "Danh sách yêu cầu",
    icon: FiList,
    basePath: "/consultant",
  },
  {
    path: "/delivery",
    label: "Vận chuyển",
    icon: TbTruckDelivery,
    basePath: "/consultant",
  },
  {
    path: "/production-tracking",
    label: "Tiến độ sản xuất",
    icon: FiBarChart2,
    basePath: "/consultant",
  },
  {
    path: "/",
    label: "Đăng xuất",
    icon: FiLogOut,
    isLogout: true,
  },
];

// Preset cho Admin
export const adminNavItems: NavItem[] = [
  {
    path: "/dashboard",
    label: "Tổng quan",
    icon: MdDashboard,
    basePath: "/admin",
  },
  {
    path: "/",
    label: "Quản lý user",
    icon: LuLayoutDashboard,
    basePath: "/admin",
    // exact: true,
  },
  {
    path: "/statistics",
    label: "Thống kê",
    icon: FiBarChart2,
    basePath: "/admin",
  },
  {
    path: "/base-configs",
    label: "Cấu hình nguyên liệu",
    icon: FiSettings,
    basePath: "/admin",
  },
  {
    path: "/formula",
    label: "Công thức",
    icon: FiSettings,
    basePath: "/admin",
  },
  {
    path: "/production-calendars",
    label: "Cấu hình ngày nghỉ",
    icon: FiCalendar,
    basePath: "/admin",
  },
  /*
   * Instruction.md mục 7.10 / 7.11 — tính năng BE mới (chỉ admin):
   *   /api/AuditLogs       — nhật ký thao tác (auto-ghi mọi POST/PUT/DELETE)
   *   /api/Payments/paged  — danh sách thanh toán
   *   /api/StockMoves/*    — lịch sử nhập/xuất kho
   */
  {
    path: "/audit-logs",
    label: "Nhật ký hệ thống",
    icon: FiFileText,
    basePath: "/admin",
  },
  {
    path: "/payments",
    label: "Thanh toán",
    icon: FiCreditCard,
    basePath: "/admin",
  },
  {
    path: "/grouping-config",
    label: "Cấu hình ghép nhóm",
    icon: FiSettings,
    basePath: "/admin",
  },
  {
    path: "/",
    label: "Đăng xuất",
    icon: FiLogOut,
    isLogout: true,
  },
];

// Preset cho Staff
export const staffNavItems: NavItem[] = [
  {
    path: "/",
    label: "Lịch Sản Xuất",
    icon: FiCalendar,
    basePath: "/staff",
  },
  {
    path: "/finish-production",
    label: "Đã hoàn thành sản xuất",
    icon: FaSuitcase,
    basePath: "/staff",
  },
  {
    path: "/",
    label: "Đăng xuất",
    icon: FiLogOut,
    isLogout: true,
  },
];

export const productionsManagerNavItems: NavItem[] = [
  {
    path: "/schedule",
    label: "Lịch sản xuất",
    icon: FiCalendar,
    basePath: "/productions-manager",
    // exact: true,
  },
  {
    path: "/",
    label: "Lệnh SX đã lên lịch",
    icon: FiCalendar,
    basePath: "/productions-manager",
  },
  {
    path: "/finish-production",
    label: "Lệnh SX đã hoàn thành sản xuất",
    icon: FaSuitcase,
    basePath: "/productions-manager",
  },
  {
    path: "/tasks",
    label: "Tổng quan các công đoạn",
    icon: FiList,
    basePath: "/productions-manager",
  },
  {
    path: "/",
    label: "Đăng xuất",
    icon: FiLogOut,
    isLogout: true,
  },
];

// Preset cho Warehouse
export const warehouseNavItems: NavItem[] = [
  {
    path: "/dashboard",
    label: "Tổng quan",
    icon: MdDashboard,
    basePath: "/warehouse",
  }, {
    path: "/inventory",
    label: "Nhập kho",
    icon: FaWarehouse,
    basePath: "/warehouse",
  },
  {
    path: "/export",
    label: "Xuất kho",
    icon: TbPackageExport,
    basePath: "/warehouse",
  },
  {
    path: "/stock",
    label: "Tồn kho NVL",
    icon: FiPackage,
    basePath: "/warehouse",
  },
  {
    // Instruction.md mục 7.8 — GET /api/StockMoves/paged (lịch sử IN/OUT/RETURN)
    path: "/stock-moves",
    label: "Lịch sử nhập / xuất",
    icon: FiList,
    basePath: "/warehouse",
  },
  {
    path: "/subproducts",
    label: "Tồn kho bán thành phẩm",
    icon: FiPackage,
    basePath: "/warehouse",
  },
  // {
  //   path: "/purchase",
  //   label: "Đặt nguyên vật liệu",
  //   icon: FiList,
  //   basePath: "/warehouse",
  // },
  {
    path: "/delivery",
    label: "Vận chuyển",
    icon: TbTruckDelivery,
    basePath: "/warehouse",
  },
  {
    path: "/",
    label: "Đăng xuất",
    icon: FiLogOut,
    isLogout: true,
  },
];

export const materialsNavItems: NavItem[] = [
  {
    path: "",
    label: "Đặt mua nguyên vật liệu",
    icon: FaWarehouse,
    basePath: "/materials-manager",
  },
  {
    path: "/",
    label: "Đăng xuất",
    icon: FiLogOut,
    isLogout: true,
  },
]
  ;

// Preset cho General Manager
export const generalManagerNavItems: NavItem[] = [
  {
    path: "",
    label: "Tổng quan",
    icon: LuLayoutDashboard,
    basePath: "/general-manager",
    exact: true,
  },
    {
    path: "/production-approval",
    label: "Quản lý sản xuất",
    icon: FiList,
    basePath: "/general-manager",
  },
    {
    path: "/orders",
    label: "Danh sách đơn hàng",
    icon: FiList,
    basePath: "/general-manager",
  },
  {
    path: "/materials",
    label: "Quản lý nguyên vật liệu",
    icon: FaWarehouse,
    basePath: "/general-manager",
  },
  {
    path: "/machines",
    label: "Quản lý máy móc",
    icon: FiSettings,
    basePath: "/general-manager",
  },


  {
    path: "/purchase",
    label: "Nhập Nguyên Vật Liệu",
    icon: FiShoppingCart,
    basePath: "/general-manager",
  },
  {
    path: "/import-receipt",
    label: "Nhập kho thành phẩm",
    icon: FiPackage,
    basePath: "/general-manager",
  },
  {
    path: "/subproducts-import",
    label: "Nhập kho bán thành phẩm",
    icon: FiPackage,
    basePath: "/general-manager",
  },
  {
    path: "/",
    label: "Đăng xuất",
    icon: FiLogOut,
    isLogout: true,
  },
];

//Peset cho manager
export const managerNavItems: NavItem[] = [
  {
    path: "",
    label: "Dashboard",
    icon: LuLayoutDashboard,
    basePath: "/manager",
    // exact: true,
  },
  {
    path: "/orders",
    label: "Danh sách đơn hàng",
    icon: FiPackage,
    basePath: "/manager",
  },
  // {
  //   path: "/requests-processing",
  //   label: "Yêu cầu cần được duyệt",
  //   icon: FiList,
  //   basePath: "/manager",
  // },
  {
    path: "/requests",
    label: "Danh sách yêu cầu",
    icon: FiList,
    basePath: "/manager",
  },
  {
    path: "/production-method",
    label: "Phương thức sản xuất",
    icon: FiSettings,
    basePath: "/manager",
  },
  {
    path: "/",
    label: "Đăng xuất",
    icon: FiLogOut,
    isLogout: true,
  },
];
// Preset cho Customer
export const customerNavItems: NavItem[] = [
  {
    path: "/profile",
    label: "Hồ sơ của tôi",
    icon: FiUser,
    basePath: "/customer",
    exact: true,
  },
  {
    path: "/orders",
    label: "Đơn hàng của tôi",
    icon: FiPackage,
    basePath: "/customer",
  },
  {
    path: "/look-up",
    label: "Lịch sử giao dịch",
    icon: FiList,
    basePath: "/customer",
  },
  {
    path: "/",
    label: "Đăng xuất",
    icon: FiLogOut,
    isLogout: true,
  },
];
