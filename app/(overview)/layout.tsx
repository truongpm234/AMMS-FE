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
        <div className="app-canvas flex h-screen overflow-hidden">
          <OverviewSidebar />
          <div className="flex-1 flex flex-col h-full overflow-y-auto relative w-full">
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
