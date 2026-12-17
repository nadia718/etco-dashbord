import { Suspense } from "react";
import DashboardOverview from "@/components/DashboardOverview";
import SalesChart from "@/components/SalesChart";
import RecentOrders from "@/components/RecentOrders";
import TopProducts from "@/components/TopProducts";
import WebsiteAnalytics from "@/components/WebsiteAnalytics";
import OurUsers from "@/components/OurUsers";
import RecentActivity from "@/components/RecentActivity";

// How the layout changes with the screen width (Tailwind sizes):
//   phone (below md)   : one column, everything stacked
//   tablet (md)        : two columns for the three small cards
//   large screen (xl)  : the original design (5 columns and 3 columns)
export default function DashboardPage() {
  return (
    <main className="p-4 sm:p-6 lg:p-8">
      {/* Heading, period dropdown and the 4 stat cards (this part needs the browser, so it is a client component) */}
      <DashboardOverview />

      {/* Chart and Recent Orders: stacked until xl, then 3 parts + 2 parts of a 5-column row */}
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-5">
        <div className="min-w-0 xl:col-span-3">
          <Suspense><SalesChart /></Suspense>
        </div>
        <div className="min-w-0 xl:col-span-2">
          <RecentOrders />
        </div>
      </div>

      {/* Three small cards: 1 column on a phone, 2 on a tablet, 3 on a large screen */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="min-w-0 [&>div]:h-full">
          <TopProducts />
        </div>
        <div className="min-w-0 [&>div]:h-full">
          <Suspense><WebsiteAnalytics /></Suspense>
        </div>
        {/* On a tablet the third card takes the whole second row, so there is no empty gap */}
        <div className="min-w-0 md:col-span-2 xl:col-span-1 [&>div]:h-full">
          <Suspense><OurUsers /></Suspense>
        </div>
      </div>

      <div className="mt-4">
        <RecentActivity />
      </div>
    </main>
  );
}