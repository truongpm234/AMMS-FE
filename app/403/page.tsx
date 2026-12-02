"use client";

import { Button, Result } from "antd";
import { useRouter } from "next/navigation";
import { ArrowLeftOutlined, HomeOutlined, LoginOutlined } from "@ant-design/icons";
import { useAuth } from "@/lib/auth-context";
import { getDashboardForRole } from "@/lib/roles";

export default function ForbiddenPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();

  /*
   * Trước đây trang 403 luôn hiện "Đăng nhập Nội bộ" — kể cả khi người dùng
   * ĐÃ đăng nhập (chỉ sai quyền). Bấm vào đó đá họ về trang login, càng rối.
   * Nay: đã đăng nhập -> đưa về dashboard đúng role của họ.
   */
  const homeHref = isAuthenticated ? getDashboardForRole(user?.role_id) : "/";

  return (
    <div className="app-canvas flex min-h-screen items-center justify-center p-4">
      <div className="glass glass-strong glass-edge relative w-full max-w-lg p-8">
        <Result
          status="403"
          title="403"
          subTitle={
            <span className="text-base text-slate-600">
              {isAuthenticated
                ? "Tài khoản của bạn không có quyền truy cập trang này. Hãy quay về trang làm việc của bạn."
                : "Xin lỗi, bạn không có quyền truy cập vào trang này hoặc phiên đăng nhập của bạn đã hết hạn."}
            </span>
          }
          extra={
            <div className="mt-8 flex flex-col justify-center gap-4 sm:flex-row">
              {isAuthenticated ? (
                <Button
                  type="primary"
                  icon={<HomeOutlined />}
                  size="large"
                  onClick={() => router.push(homeHref)}
                  className="w-full sm:w-auto"
                >
                  Về trang làm việc
                </Button>
              ) : (
                <Button
                  type="primary"
                  icon={<LoginOutlined />}
                  size="large"
                  onClick={() => router.push("/management-login")}
                  className="w-full sm:w-auto"
                >
                  Đăng nhập Nội bộ
                </Button>
              )}
              <Button
                icon={<ArrowLeftOutlined />}
                size="large"
                onClick={() => router.push("/")}
                className="w-full sm:w-auto"
              >
                Về Trang chủ
              </Button>
            </div>
          }
        />
      </div>
    </div>
  );
}
