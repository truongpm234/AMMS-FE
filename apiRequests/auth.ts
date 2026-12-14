import http from "@/lib/httpAxios";
import {
  LoginBodyAlternativeType,
  LoginBodyType,
  LoginResType,
  RegisterResType,
} from "@/schemaValidations/auth.schema";
import axios from "axios";


/**
 * Response của POST /login-with-google (BE commit 0febdc9).
 *
 * BE ĐÃ thêm user_id / role_id / full_name vào response. Trước đây FE phải
 * decode JWT để đoán user_id (và từng gán nhầm role_id -> lấy hồ sơ người
 * khác). Nay dùng thẳng field trong response, chỉ fallback về JWT nếu BE cũ.
 *
 * user_id / role_id có thể null trên lý thuyết, nhưng BE trả 500 thay vì 200
 * khi không tạo được user, nên nhận 200 thì luôn có giá trị.
 */
export type GoogleLoginRes = {
  access_token: string;
  user_id?: number | null;
  role_id?: number | null;
  email: string;
  name: string;
  full_name?: string | null;
  avatar?: string | null;
};

interface RegisterBodyType {
  user_name: string;
  email: string;
  password: string;
  phone_number: string;
  full_name: string;
}

interface UserInfoResponse {
  user_id: number,
  username: string,
  password_hash: string,
  email: string,
  address: string[],
  full_name: string,
  role_id: number,
  is_active: boolean,
  phone_number: string,
  created_at: string,
  productions: any[],
  purchases: any[],
  role: any,
  stock_moves: any[],
  assigned_order_requests: any[]
}

const authApiRequest = {
  login: (body: LoginBodyAlternativeType) =>
    http.post<LoginResType>("/login", {
      user_name: body.username || "",
      email: body.email || "",
      password: body.password,
    }),
  register: (otp: string, body: RegisterBodyType) =>
    http.post("/register?otp=" + otp, body),
  loginWithGoogle: (id_token: string) =>
    http.post<GoogleLoginRes>("/login-with-google", {
      id_token,
    }),

  getUserById: (user_id: number) =>
    http.get<UserInfoResponse>(`/get-user-by-id/${user_id}`),

  updateProfile: (body: { full_name: string, phone_number: string, email: string }) =>
    http.put(`/update-profile`, body),

  addAddress: (body: { address: string }) =>
    http.post(`/api/User/add-address`, body),
};

export default authApiRequest;
