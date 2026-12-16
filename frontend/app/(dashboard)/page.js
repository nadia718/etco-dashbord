import { Suspense } from "react";
import DashboardOverview from "@/components/DashboardOverview";
import SalesChart from "@/components/SalesChart";
import RecentOrders from "@/components/RecentOrders";
import TopProducts from "@/components/TopProducts";
import WebsiteAnalytics from "@/components/WebsiteAnalytics";
import OurUsers from "@/components/OurUsers";
import RecentActivity from "@/components/RecentActivity";

export default function DashboardPage() {
  return (
    <main className="p-8">
      {/* Heading, period dropdown and the 4 stat cards (this part needs the browser, so it is a client component) */}
      <DashboardOverview />

      <div className="mt-4 grid grid-cols-5 gap-4">
        <div className="col-span-3">
          <Suspense><SalesChart /></Suspense>
        </div>
        <div className="col-span-2">
          <RecentOrders />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-4">
        <TopProducts />
        <Suspense><WebsiteAnalytics /></Suspense>
        <Suspense><OurUsers /></Suspense>
      </div>

      <div className="mt-4">
        <RecentActivity />
      </div>
    </main>
  );
}