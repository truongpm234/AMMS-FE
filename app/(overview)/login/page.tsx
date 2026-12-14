"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import {
  LoginBodyAlternative,
  LoginBodyAlternativeType,
} from "@/schemaValidations/auth.schema";
import { useAuth } from "@/lib/auth-context";
import { ROLE, ROLE_LOGIN_REDIRECTS } from "@/lib/roles";
import { GOOGLE_CLIENT_ID, GOOGLE_GSI_SCRIPT_SRC, isGoogleLoginConfigured } from "@/lib/googleAuth";
import authApiRequest from "@/apiRequests/auth";
import { setCookie } from "cookies-next";
import Image from "next/image";
import { jwtDecode } from "jwt-decode";
import Link from "next/link";
import { useCustomer, Customer } from "@/context/CustomerContext";



declare global {
  interface Window {
    google: any;
  }
}

type GoogleJwtPayload = {
  email: string;
  name: string;
  roleid: string; // 👈 claim BE đã set
  /*
   * BE phát claim "user_id" (JWTService.GenerateTokenForGoogle) và
   * ClaimTypes.NameIdentifier (map thành "nameid" trong JWT).
   * Khai báo optional vì token cũ có thể chưa có.
   */
  user_id?: string | number;
  nameid?: string | number;
  exp: number;
};


export default function LoginPage() {
  const [error, setError] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [loginMethod, setLoginMethod] = useState<"username" | "email">("username");
  const router = useRouter();
  const { login } = useAuth();
  const { login: customerLogin } = useCustomer();

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    setValue,
    clearErrors,
    watch,
    trigger,
    setFocus,
  } = useForm<LoginBodyAlternativeType>({
    resolver: zodResolver(LoginBodyAlternative),
    defaultValues: {
      username: "",
      email: "",
      password: "",
    },
    mode: "onChange",
  });

  const toggleLoginMethod = () => {
    const newMethod = loginMethod === "username" ? "email" : "username";

    // Clear field cũ và validation errors
    if (newMethod === "username") {
      setValue("email", "");
      clearErrors("email");
    } else {
      setValue("username", "");
      clearErrors("username");
    }

    setLoginMethod(newMethod);
  };

  // Xử lý khi form có lỗi validation
  useEffect(() => {
    if (errors.username || errors.email) {
      // Nếu có lỗi ở username hoặc email, focus vào field tương ứng
      if (loginMethod === "username" && errors.username) {
        setFocus("username");
      } else if (loginMethod === "email" && errors.email) {
        setFocus("email");
      }
    }
  }, [errors.username, errors.email, loginMethod, setFocus]);

  const onSubmit = async (data: LoginBodyAlternativeType) => {
    try {
      setIsLoading(true);
      setError("");

      // Tạo payload đúng format backend mong đợi
      // Giả sử backend mong đợi cả 2 field username và email (một trong hai có thể null)
      const payload = {
        username: loginMethod === "username" ? data.username : "string",
        email: loginMethod === "email" ? data.email : "string",
        password: data.password,
      };


      // Gửi request
      const response = await authApiRequest.login(payload);


      const { jwt, role_id, user_id, full_name } = response;

      /*
       * Lưu token cho middleware. `secure` khi HTTPS để token không bị gửi
       * qua kết nối http thường. Không dùng `httpOnly` được vì httpAxios ở
       * client cần đọc token để gắn header Authorization.
       */
      setCookie("token", jwt, {
        path: "/",
        sameSite: "lax",
        secure: window.location.protocol === "https:",
        maxAge: 120 * 60,
      });

      //  Lưu auth context
      login(jwt, {
        user_id,
        role_id,
        full_name,
      });

      /*
       * Redirect theo role.
       * TRƯỚC ĐÂY: switch/case 1,2,3,4,5,6,18 hardcode trong trang này
       * (và lặp lại y hệt ở management-login + proxy.ts).
       * NAY: dùng ROLE + ROLE_LOGIN_REDIRECTS từ lib/roles.ts
       * (nguồn sự thật duy nhất — đổi role chỉ sửa 1 file).
       */
      if (role_id === ROLE.CUSTOMER) {
        const mockCustomer: Customer = {
          id: `CUST-${user_id}`,
          phone: (loginMethod === "username" ? data.username : "0123456789") || "0123456789",
          name: (full_name as string) || "Customer",
          email: (loginMethod === "email" ? data.email : "") || "",
          createdAt: new Date().toISOString(),
          addresses: []
        };
        customerLogin(mockCustomer);
      }

      router.replace(ROLE_LOGIN_REDIRECTS[role_id] ?? "/");
    } catch (err: any) {
      console.error("Login error:", err);
      setIsLoading(false);

      let errorMessage = "Đăng nhập thất bại";

      // Xử lý lỗi mạng
      if (
        err.message?.includes("Network Error") ||
        err.code === "ERR_NETWORK"
      ) {
        errorMessage =
          "Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.";
      }
      // Xử lý lỗi từ server
      else if (err.response) {
        const serverError = err.response.data;
        const status = err.response.status;

        /*
         * BE.md mục 3.2 — lỗi nay là ProblemDetails (RFC 7807):
         *   { status, title, detail, error_code, trace_id }
         * => đọc `detail` (hoặc `title`) thay vì `message`.
         * `HttpError` do lib/httpAxios dựng đã có sẵn message đọc được,
         * nên ưu tiên err.message trước.
         */
        if (status === 401) {
          errorMessage =
            serverError?.detail ||
            serverError?.message ||
            "Tài khoản hoặc mật khẩu không chính xác";
        } else if (status === 429) {
          // Rate limit: auth 20 lần / 5 phút / IP (BE.md mục 2.4)
          errorMessage =
            serverError?.detail ||
            serverError?.title ||
            "Bạn đã thử quá nhiều lần. Vui lòng thử lại sau ít phút.";
        } else {
          errorMessage =
            serverError?.detail ||
            serverError?.message ||
            serverError?.title ||
            err.message ||
            `Lỗi server: ${status}`;
        }
      }

      setError(errorMessage);
    }
  };

  /* =========================
       GOOGLE LOGIN
       ========================= */

  useEffect(() => {
    if (document.getElementById("google-gsi")) return;

    const script = document.createElement("script");
    script.src = GOOGLE_GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.id = "google-gsi";
    document.body.appendChild(script);
  }, []);

  const handleCredentialResponse = async (response: any) => {
    try {
      setIsLoading(true);
      const res = await authApiRequest.loginWithGoogle(
        response.credential
      );

      /*
       * BE (commit 0febdc9) trả access_token dạng { result: "<jwt>" }.
       * Giữ tương thích cả 2 dạng: chuỗi thuần hoặc object có .result.
       */
      const rawToken: unknown = res?.access_token;
      const token: string =
        typeof rawToken === "string"
          ? rawToken
          : (rawToken as { result?: string } | undefined)?.result ?? "";
      if (typeof token !== "string" || !token) {
        throw new Error("Token không hợp lệ");
      }

      /*
       * BE ĐÃ trả user_id / role_id / full_name trực tiếp trong response.
       * Ưu tiên dùng chúng; chỉ decode JWT làm fallback cho BE cũ.
       * (Trước đây FE decode JWT và từng gán nhầm role_id vào user_id ->
       *  /order gọi getUserById(role_id) và lấy hồ sơ của NGƯỜI KHÁC.)
       */
      const decoded = jwtDecode<GoogleJwtPayload>(token);

      const role_id = Number(res?.role_id ?? decoded.roleid ?? 0);
      if (!role_id) {
        throw new Error("Không xác định được quyền người dùng");
      }

      const googleUserId = Number(
        res?.user_id ?? decoded.user_id ?? decoded.nameid ?? 0
      );

      // Lưu token (xem giải thích cờ `secure` ở nhánh đăng nhập thường)
      setCookie("token", token, {
        path: "/",
        sameSite: "lax",
        secure: window.location.protocol === "https:",
        maxAge: 120 * 60,
      });

      // Lưu auth context
      login(token, {
        user_id: Number.isFinite(googleUserId) ? googleUserId : 0,
        role_id,
        full_name: res?.full_name || res?.name || decoded.name,
      });

      // Redirect giống login thường — dùng mapping tập trung lib/roles.ts
      if (role_id === ROLE.CUSTOMER) {
        const googleMockCustomer: Customer = {
          id: `CUST-${googleUserId || role_id}`,
          /*
           * KHÔNG bịa SĐT "0123456789": số giả này lọt vào form đặt hàng và
           * vào đơn hàng thật. Để rỗng cho khách tự nhập (form vẫn cho sửa).
           */
          phone: "",
          name: res?.full_name || res?.name || decoded.name || "Customer",
          /*
           * Email lấy từ response BE (payload Google) — đây là nguồn đúng.
           * Trước đây lấy decoded.email, có thể undefined nếu JWT không có
           * claim email -> form hiện placeholder "email@example.com".
           */
          email: res?.email || decoded.email || "",
          createdAt: new Date().toISOString(),
          addresses: []
        };
        customerLogin(googleMockCustomer);
      }

      router.replace(ROLE_LOGIN_REDIRECTS[role_id] ?? "/");
    } catch (err) {
      console.error("Google login error:", err);
      setError("Đăng nhập Google thất bại");
      setIsLoading(false);
    }
  };



  const handleGoogleLogin = () => {
    if (!window.google) {
      setError("Đang tải Google, vui lòng thử lại sau giây lát.");
      return;
    }

    /*
     * Client ID KHÔNG còn hardcode — đọc từ NEXT_PUBLIC_GOOGLE_CLIENT_ID
     * (lib/googleAuth.ts). Nếu chưa khai báo thì không gọi GIS để tránh
     * lỗi "The given origin is not allowed...".
     */
    if (!isGoogleLoginConfigured()) {
      setError("Đăng nhập Google chưa được cấu hình.");
      return;
    }

    /*
     * GIS phản hồi chậm (tải iframe + chọn tài khoản). Nếu không bật loading
     * thì người dùng tưởng nút không ăn và bấm liên tục -> mở nhiều popup
     * chồng nhau. Bật isLoading ngay để disable nút + hiện spinner.
     * handleCredentialResponse sẽ tắt loading khi có kết quả; nếu người dùng
     * đóng popup (không có callback) thì tự tắt sau 60s để không kẹt nút.
     */
    setIsLoading(true);
    setError("");

    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: handleCredentialResponse,
      use_fedcm: false,
      auto_select: false,
      cancel_on_tap_outside: true,
    });
    window.google.accounts.id.prompt();

    // Lưới an toàn: nếu popup bị đóng mà không có callback nào chạy.
    window.setTimeout(() => setIsLoading(false), 60000);
  };



  return (

    <div className="min-h-screen mx-auto">
      {/* Decorative Elements */}
      <div className="absolute top-0 left-0 w-64 h-64 bg-blue-100 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob"></div>
      <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-100 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob animation-delay-2000"></div>
      <div className="absolute bottom-0 left-1/2 w-64 h-64 bg-sky-100 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob animation-delay-4000"></div>

      <div className="relative flex min-h-screen">
        {/* Left Panel - Graphics */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-dark to-primary-light p-12 flex-col justify-between">
          <Link href="/" className="flex items-center space-x-3">
            {/* <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
              <div className="w-6 h-6 bg-gradient-to-r from-blue-600 to-cyan-500 rounded-sm transform rotate-12"></div>
            </div> */}
            {/* <span className="text-white text-2xl font-bold">Print<span className="text-cyan-200">Pro</span></span> */}
          </Link>

          <div className="max-w-md">
            <h1 className="text-white text-4xl font-bold mb-6">
              Giải pháp in ấn chuyên nghiệp cho doanh nghiệp
            </h1>
            <p className="text-blue-100 text-lg">
              Đăng nhập để quản lý đơn hàng, thiết kế và theo dõi tiến độ in ấn của bạn
            </p>

            <div className="mt-12 grid grid-cols-2 gap-6">
              {/* <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                <div className="text-white font-semibold mb-2">In nhanh</div>
                <div className="text-blue-200 text-sm">Giao hàng 24h</div>
              </div> */}
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                <div className="text-white font-semibold mb-2">Chất lượng</div>
                <div className="text-blue-200 text-sm">Độ sắc nét cao</div>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-4 text-white/80">
            <div className="flex-1 h-px bg-white/30"></div>
            {/* <span>PrintPro © 2024</span> */}
            <div className="flex-1 h-px bg-white/30"></div>
          </div>
        </div>

        {/* Right Panel - Login Form */}
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="w-full max-w-md bg-white/80 backdrop-blur-sm rounded-2xl shadow-2xl p-8 border border-gray-100">
            <div className="text-center mb-8">
              {/* <div className="flex justify-center mb-4">
                <div className="w-16 h-16 bg-gradient-to-r from-blue-600 to-cyan-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
              </div> */}
              <h2 className="text-3xl font-bold text-gray-800">Đăng nhập</h2>
              <p className="text-gray-600 mt-2">Chào mừng trở lại Đại Phúc Hải</p>
              <div className="max-w-md w-full space-y-8">

                <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
                  <div className="rounded-md shadow-sm -space-y-px">
                    <div>
                      {loginMethod === "username" ? (
                        <>
                          <label htmlFor="username" className="sr-only">
                            Username
                          </label>
                          <input
                            {...register("username")}
                            id="username"
                            type="text"
                            autoComplete="username"
                            className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-[var(--color-primary)] focus:border-[var(--color-primary)] focus:z-10 sm:text-sm"
                            placeholder="Tên đăng nhập"
                            onFocus={() => clearErrors("username")}
                          />
                          {errors.username && (
                            <p className="text-red-500 text-sm mt-1">
                              {errors.username.message}
                            </p>
                          )}
                        </>
                      ) : (
                        <>
                          <label htmlFor="email" className="sr-only">
                            Email
                          </label>
                          <input
                            {...register("email")}
                            id="email"
                            type="email"
                            autoComplete="email"
                            className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-[var(--color-primary)] focus:border-[var(--color-primary)] focus:z-10 sm:text-sm"
                            placeholder="Email"
                            onFocus={() => clearErrors("email")}
                          />
                          {errors.email && (
                            <p className="text-red-500 text-sm mt-1">
                              {errors.email.message}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                    <div>
                      <label htmlFor="password" className="sr-only">
                        Mật khẩu
                      </label>
                      <input
                        {...register("password")}
                        id="password"
                        type="password"
                        autoComplete="current-password"
                        className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-[var(--color-primary)] focus:border-[var(--color-primary)] focus:z-10 sm:text-sm"
                        placeholder="Mật khẩu"
                        onFocus={() => clearErrors("password")}
                      />
                      {errors.password && (
                        <p className="text-red-500 text-sm mt-1">
                          {errors.password.message}
                        </p>
                      )}
                    </div>
                  </div>

                  {error && (
                    <div className="text-red-500 text-sm text-center p-2 bg-red-50 rounded-md">
                      {error}
                    </div>
                  )}

                  <div className="flex items-center justify-end">
                    {/* <button
                      type="button"
                      onClick={toggleLoginMethod}
                      className="text-sm text-[var(--color-primary)] hover:text-[var(--color-primary-dark)]"
                    >
                      {loginMethod === "username"
                        ? "↪ Đăng nhập bằng Email?"
                        : "↪ Đăng nhập bằng Username?"}
                    </button> */}

                    <a
                      href="/forgot-password"
                      className="text-sm text-[var(--color-primary)] hover:text-[var(--color-primary-dark)]"
                    >
                      Quên mật khẩu?
                    </a>
                  </div>

                  <div>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--color-primary)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {isLoading ? (
                        <>
                          <svg
                            className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                            ></circle>
                            <path
                              className="opacity-75"
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            ></path>
                          </svg>
                          Đang đăng nhập...
                        </>
                      ) : (
                        "Đăng nhập"
                      )}
                    </button>
                    <div className="mt-6">
                      <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                          <div className="w-full border-t border-gray-300" />
                        </div>
                        <div className="relative flex justify-center text-sm">
                          <span className="px-2 bg-gray-50 text-gray-500">Hoặc</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleGoogleLogin}
                        disabled={isLoading}
                        aria-busy={isLoading}
                        className="mt-6 w-full flex items-center justify-center gap-3 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                      >
                        {isLoading ? (
                          <>
                            <span
                              className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-gray-400 border-t-transparent"
                              aria-hidden="true"
                            />
                            Đang kết nối Google…
                          </>
                        ) : (
                          <>
                            <Image
                              src="https://www.svgrepo.com/show/475656/google-color.svg"
                              alt="Google"
                              width={20}
                              height={20}
                              priority
                            />
                            Đăng nhập bằng Google
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="text-center">
                    <p className="text-sm text-gray-600">
                      Chưa có tài khoản?{" "}
                      <a
                        href="/register"
                        className="font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-dark)]"
                      >
                        Đăng ký ngay
                      </a>
                    </p>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes blob {
          0% {
            transform: translate(0px, 0px) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
          100% {
            transform: translate(0px, 0px) scale(1);
          }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>

    </div>

  );
}
