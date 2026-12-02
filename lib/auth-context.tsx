"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { deleteCookie } from 'cookies-next';

interface User {
  user_id: number;
  role_id: number;
  full_name: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (token: string, userData: User) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    /*
     * Đọc token/user từ localStorage khi mount. Đây là đồng bộ với hệ thống
     * ngoài (browser storage) — đúng trường hợp useEffect được dùng, không thể
     * chuyển sang giá trị khởi tạo useState vì localStorage không tồn tại lúc
     * server render (Next.js SSR sẽ lỗi ReferenceError).
     */
    /* eslint-disable react-hooks/set-state-in-effect */
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }

    setIsLoading(false);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const login = (newToken: string, userData: User) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    deleteCookie('token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        logout,
        isAuthenticated: !!token,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

/**
 * Xoá SẠCH mọi dấu vết đăng nhập khỏi trình duyệt.
 *
 * VÌ SAO CẦN HÀM NÀY:
 *   Trước đây mỗi layout role tự viết 3 dòng xoá token/user/cookie. Chỉ cần
 *   một layout quên một dòng là user "đăng xuất" xong vẫn còn token ->
 *   middleware vẫn cho vào trang nội bộ. Gom về một chỗ để không thể lệch.
 *
 * LƯU Ý: KHÔNG xoá `sep490_customers_db` — đó là dữ liệu demo của khách
 * hàng, không phải phiên đăng nhập.
 */
export function clearAuthStorage() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  } catch {
    /* localStorage có thể bị chặn (chế độ riêng tư) — bỏ qua */
  }
  // Xoá cookie token (middleware đọc cookie này để chặn route).
  document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT";
}