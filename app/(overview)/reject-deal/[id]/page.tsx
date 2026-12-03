'use client'

import { otpsApi } from '@/apiRequests/otps'
import { requestOrderApi } from '@/apiRequests/request'
import {
  CloseCircleOutlined,
  MailOutlined
} from '@ant-design/icons'
import {
  Button,
  Card,
  Input,
  message,
  Select,
  Space,
  Typography
} from 'antd'
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import RejectDealSuccess from '../confirm'
import axios from '@/apiRequests/axios'
import { getErrorMessage } from "@/lib/httpAxios";

const { Title, Text } = Typography
const { TextArea } = Input

/*
 * Particle trang trí nền. Tạo SAU khi mount (useEffect) chứ không gọi
 * Math.random() trực tiếp trong JSX: giá trị random khác nhau giữa lần render
 * SSR trên server và lần hydrate ở client -> React báo hydration mismatch,
 * đồng thời vị trí particle nhảy loạn sau mỗi lần re-render.
 */
const PARTICLE_COUNT = 12

type Particle = {
  left: string
  top: string
  animationDelay: string
  animationDuration: string
  fontSize: string
}

function createParticles(count: number): Particle[] {
  return Array.from({ length: count }, () => ({
    left: `${10 + Math.random() * 80}%`,
    top: `${10 + Math.random() * 80}%`,
    animationDelay: `${Math.random() * 3}s`,
    animationDuration: `${4 + Math.random() * 2}s`,
    fontSize: `${12 + Math.random() * 16}px`,
  }))
}

function RejectDealContent() {
  const router = useRouter();
  const params = useParams();
  const orderId = params.id as string;
  // const searchParams = useSearchParams();
  // const orderId = searchParams.get('id');
  // const token = searchParams.get('token');

  /*
   * Khởi tạo lazy: chỉ sinh particle khi chạy ở client.
   * - Trên server `typeof window === "undefined"` -> trả [] -> HTML SSR ổn định.
   * - Ở client, initializer chạy đúng 1 lần trước lần render đầu -> không cần
   *   setState trong useEffect (tránh cascading render và hydration mismatch).
   */
  const [particles] = useState<Particle[]>(() =>
    typeof window === "undefined" ? [] : createParticles(PARTICLE_COUNT)
  );

  const [selectedReason, setSelectedReason] = useState("");
  const [otherReason, setOtherReason] = useState("");
  /*
   * BE.md mục 4.19 / 11b: OTP đã chuyển từ SMS (Twilio) sang EMAIL (Resend).
   * => Ô nhập đổi từ "số điện thoại" thành "email" và gọi
   *    /api/Otps/send-otp + /api/Otps/verify-otp (khuyến nghị của BE).
   *    Biến vẫn đặt tên `email` cho rõ nghĩa.
   */
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");

  // Loading states
  const [loading, setLoading] = useState(false);
  const [loadingOtp, setLoadingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSendOtp = async () => {
    if (!email) {
      message.warning("Vui lòng nhập email");
      return;
    }
    try {
      setLoadingOtp(true);
      // Gửi OTP qua EMAIL (BE đã bỏ SMS/Twilio)
      await otpsApi.sendOtp({ email });
      setOtpSent(true);
      message.success("Mã OTP đã được gửi tới email!");
    } catch (err: any) {
      message.error(
        err?.message || err.response?.data?.detail || "Gửi OTP thất bại"
      );
    } finally {
      setLoadingOtp(false);
    }
  };

  const handleRejectDeal = async () => {
    if (!orderId) {
      message.error("Không tìm thấy mã đơn hàng");
      return;
    }
    if (!email || !otp) {
      message.error("Vui lòng nhập đầy đủ thông tin xác thực");
      return;
    }
    const finalReason = selectedReason === "Lý do khác" ? otherReason : selectedReason;

    if (!finalReason) {
      message.error("Vui lòng chọn hoặc nhập lý do từ chối");
      return;
    }

    try {
      setLoading(true);
      const bodyResquest = {
        order_request_id: Number(orderId),
        // token: token || "",
        reason: finalReason,
        // field tên là phone nhưng giá trị phải là email vì OTP gửi qua email
        phone: email,
        otp
      }
      await requestOrderApi.rejectDeal(bodyResquest);
      //await axios.post("https://localhost:7109/api/Requests/reject", bodyResquest);
      message.success("Đã từ chối đơn hàng thành công");
      setIsSuccess(true);
      // router.push("/");
    } catch (err: any) {
      message.error(getErrorMessage(err, "Từ chối thất bại"));
    } finally {
      setLoading(false);
    }
  };

  if (isSuccess) {
    return <RejectDealSuccess />
  }

  return (
    <div className="min-h-screen bg-primary-dark flex items-center justify-center p-4 overflow-hidden relative">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-20 -left-20 w-72 h-72 bg-gray-200 rounded-full opacity-30 animate-pulse" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-slate-200 rounded-full opacity-30 animate-pulse" style={{ animationDelay: '0.5s' }} />
        <div className="absolute top-1/2 left-10 w-40 h-40 bg-zinc-200 rounded-full opacity-20 animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      {/* Floating particles */}
      <div className="absolute inset-0 pointer-events-none">
        {particles.map((p, i) => (
          <div
            key={i}
            className="absolute animate-float text-gray-300 opacity-40"
            style={p}
          >
            ✕
          </div>
        ))}
      </div>

      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-8">
          <Title level={2} style={{ color: '#cf1322', textTransform: 'uppercase' }}>
            Xác Nhận Từ Chối
          </Title>
          <Text type="secondary" style={{ color: 'white' }}>
            Vui lòng xác thực và cung cấp lý do để từ chối đơn hàng
          </Text>
        </div>

        <Card className="shadow-lg rounded-xl border-t-4 border-red-500">
          <div className="mb-6 bg-red-50 p-4 rounded-lg border border-red-100 flex items-center gap-3">
            <div>
              <Text type="secondary" className="block text-xs uppercase font-semibold">Mã đơn hàng: {orderId || "---"}</Text>
            </div>
          </div>

          <div className="space-y-6">
            {/* Email Input — OTP nay gửi qua email (BE đã bỏ SMS) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-2">
                <Input
                  size="large"
                  placeholder="Nhập email nhận OTP"
                  prefix={<MailOutlined className="text-gray-400" />}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={otpSent}
                />
                <Button
                  size="large"
                  type="primary"
                  onClick={handleSendOtp}
                  loading={loadingOtp}
                  disabled={otpSent || !email}
                >
                  {otpSent ? "Đã gửi" : "Gửi OTP"}
                </Button>
              </div>
            </div>

            {/* OTP Input */}
            {otpSent && (
              <div className="animate-fade-in">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mã OTP <span className="text-red-500">*</span>
                </label>
                <div className="flex justify-center mb-2">
                  <Input.OTP
                    length={6}
                    onChange={(value) => setOtp(value)}
                  />
                </div>
                <Text type="secondary" className="text-xs block text-center">
                  Nhập mã 6 số đã được gửi tới điện thoại của bạn
                </Text>
              </div>
            )}

            {/* Reason Select */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Lý do từ chối <span className="text-red-500">*</span>
              </label>
              <Space direction="vertical" className="w-full">
                <Select
                  size="large"
                  value={selectedReason}
                  disabled={!otpSent}
                  onChange={(e) => setSelectedReason(e)}
                  placeholder="Chọn lý do từ chối..."
                  className="w-full"
                  status={!selectedReason && otpSent ? "warning" : ""}
                >
                  <Select.Option value="Ngày giao quá gấp">Ngày giao quá gấp</Select.Option>
                  <Select.Option value="Giá không hợp lý">Giá không hợp lý</Select.Option>
                  <Select.Option value="Thay đổi kích thước, số lượng">Thay đổi kích thước, số lượng</Select.Option>
                  <Select.Option value="Lý do khác">Lý do khác</Select.Option>
                </Select>

                {selectedReason === "Lý do khác" && (
                  <TextArea
                    rows={3}
                    value={otherReason}
                    onChange={(e) => setOtherReason(e.target.value)}
                    placeholder="Nhập chi tiết lý do..."
                    className="mt-2"
                  />
                )}
              </Space>
            </div>
          </div>

          <div className="mt-8 flex gap-3">
            <Button
              size="large"
              className="flex-1"
              onClick={() => router.push("/")}
            >
              Hủy bỏ
            </Button>
            <Button
              size="large"
              type="primary"
              danger
              className="flex-1"
              icon={<CloseCircleOutlined />}
              disabled={!otpSent || !otp || !selectedReason || (selectedReason === "Lý do khác" && !otherReason)}
              loading={loading}
              onClick={handleRejectDeal}
            >
              Xác nhận từ chối
            </Button>
          </div>
        </Card>
      </div>
      <style jsx global>{`
        @keyframes float {
          0%, 100% {
            transform: translateY(0) rotate(0deg);
          }
          50% {
            transform: translateY(-20px) rotate(180deg);
          }
        }
        
        .animate-float {
          animation: float 5s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}

export default function RejectDealPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <RejectDealContent />
    </Suspense>
  );
}
