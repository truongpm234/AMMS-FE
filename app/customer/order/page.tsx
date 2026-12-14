'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

/**
 * TRANG ĐÃ GỘP VÀO /order
 *
 * Trước đây có HAI trang đặt hàng gần như trùng nhau:
 *   - /order          : khách vãng lai, bắt buộc OTP email
 *   - /customer/order : khách đã đăng nhập, điền sẵn thông tin
 *
 * Hai trang lệch nhau về layout, validate và luồng địa chỉ -> sửa một bên
 * không sửa bên kia, gây lỗi khó lần. Nay gộp về một trang duy nhất là
 * /order, tự phân nhánh theo trạng thái đăng nhập:
 *
 *   - Khách vãng lai  -> phải xác thực OTP email, nhập địa chỉ bằng map.
 *   - Khách đã login  -> bỏ OTP, điền sẵn tên/SĐT/email, chọn địa chỉ đã lưu.
 *
 * Route này giữ lại chỉ để không vỡ link/bookmark cũ; mọi truy cập đều được
 * chuyển hướng sang /order.
 */
export default function CustomerOrderRedirectPage() {
  const router = useRouter()

  useEffect(() => {
    router.replace('/order')
  }, [router])

  return (
    <div className='min-h-screen flex items-center justify-center bg-gray-100'>
      <div className='text-center'>
        <div className='mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent' />
        <p className='text-gray-600'>Đang chuyển đến trang đặt in…</p>
      </div>
    </div>
  )
}
