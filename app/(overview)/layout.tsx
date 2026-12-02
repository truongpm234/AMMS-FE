import React, { Suspense } from "react";
import Loading from "./loading";
import Footer from "@/components/Footer/Footer";
import OverviewSidebar from "@/components/OverviewSidebar/OverviewSidebar";
import { ConfigProvider } from "antd";
import { antdTheme } from "@/lib/antdTheme";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ConfigProvider theme={antdTheme}>
      <div className="app-canvas flex h-screen overflow-hidden">
        <OverviewSidebar />
        <div className="flex-1 flex flex-col h-full overflow-y-auto relative w-full">
          <main className="flex-1">
            <Suspense fallback={<Loading />}>{children}</Suspense>
          </main>
          <Footer />
        </div>
      </div>
    </ConfigProvider>
  );
}
