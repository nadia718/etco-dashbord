import { Suspense } from "react";
import { ChartColumn, Calendar, ChevronDown } from "lucide-react";
import DashboardStats from "@/components/DashboardStats";
import SalesChart from "@/components/SalesChart";
import RecentOrders from "@/components/RecentOrders";
import TopProducts from "@/components/TopProducts";
import WebsiteAnalytics from "@/components/WebsiteAnalytics";
import OurUsers from "@/components/OurUsers";

export default function DashboardPage() {
  return (
    <main className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <ChartColumn size={44} strokeWidth={4} className="text-blue-600" />
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
            <p className="text-sm text-slate-600">Welcome back, Admin! Here&apos;s what&apos;s happening today.</p>
          </div>
        </div>

        <button className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700">
          <Calendar size={16} />
          Last 30 Days
          <ChevronDown size={16} />
        </button>
      </div>

      <DashboardStats />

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
    </main>
  );
}