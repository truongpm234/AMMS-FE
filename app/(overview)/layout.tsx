import React, { Suspense } from "react";
import Loading from "./loading";
import Footer from "@/components/Footer/Footer";
import OverviewSidebar from "@/components/OverviewSidebar/OverviewSidebar";
import { App, ConfigProvider } from "antd";
import { antdTheme } from "@/lib/antdTheme";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ConfigProvider theme={antdTheme}>
      {/*
       * <App> BẮT BUỘC để Modal.confirm / message / notification dạng
       * static method nhận được theme của ConfigProvider.
       *
       * antd v6: static method render vào một React root RIÊNG, không nằm
       * trong cây component -> không đọc được ConfigProvider context.
       * Thiếu <App> thì Modal.confirm dùng theme MẶC ĐỊNH của antd
       * (contentBg trắng tinh, mask đen 0.45) chứ không dùng antdTheme,
       * và mọi token tuỳ biến (radius, màu, font) đều mất.
       */}
      <App>
        {/*
         * KHÔNG dùng overflow-hidden / overflow-x-clip ở đây.
         *
         * Lý do: nút thu gọn sidebar nằm trên mép phải sidebar và nhô ra
         * ngoài khung (translate-x-1/2). Mọi giá trị overflow khác visible
         * đều CẮT nút -> chỉ còn nửa vòng tròn.
         *
         * Cuộn ngang do khối trang trí (bg circle) đã được chặn ở cấp trang
         * bằng `overflow-hidden` trên wrapper của từng page, nên ở đây để
         * visible là an toàn.
         *
         * `min-w-0` cho vùng nội dung: trong flex container, flex item mặc
         * định có min-width:auto -> nội dung rộng (bảng, form) đẩy vùng này
         * rộng ra và ĐÈ LÊN sidebar. Đây chính là lỗi "sidebar bị ngắt/đè".
         */}
        <div className="app-canvas flex h-screen">
          <OverviewSidebar />
          <div className="flex-1 min-w-0 flex flex-col h-full overflow-y-auto relative">
            <main className="flex-1">
              <Suspense fallback={<Loading />}>{children}</Suspense>
            </main>
            <Footer />
          </div>
        </div>
      </App>
    </ConfigProvider>
  );
}
