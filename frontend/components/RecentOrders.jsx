"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { FaCartShopping } from "react-icons/fa6";
import { api } from "@/lib/api";

const colors = {
    pending: "bg-orange-100 text-orange-600",
    delivered: "bg-green-100 text-green-600",
    processing: "bg-blue-100 text-blue-600",
    shipped: "bg-violet-100 text-violet-600",
    cancelled: "bg-red-100 text-red-600",
};

function timeAgo(dateText) {
    const minutes = Math.floor((Date.now() - new Date(dateText.replace(" ", "T")).getTime()) / 60000);
    if (minutes < 60) return `${Math.max(minutes, 1)}m ago`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
    return `${Math.floor(minutes / 1440)}d ago`;
}

export default function RecentOrders() {
    const [orders, setOrders] = useState(null);

    useEffect(() => {
        api("/api/dashboard/recent-orders")
            .then((result) => setOrders(result.success ? result.data : []))
            .catch(() => setOrders([]));
    }, []);

    return (
        <div className="h-full rounded-xl border border-slate-200/70 bg-white/80 p-4 text-slate-900 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-3 text-lg font-bold">
                    <FaCartShopping className="shrink-0 text-blue-600" />
                    <span>Recent Orders</span>
                </h2>
                <span className="flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold text-blue-600">
                    View All <ArrowRight size={16} />
                </span>
            </div>

            {orders === null && <p className="py-6 text-sm text-slate-500">Loading...</p>}
            {orders && orders.length === 0 && <p className="py-6 text-sm text-slate-500">No orders found</p>}

            {orders && orders.map((order) => (
                // Phone: 2 columns and 2 lines (number + customer + total, then status + time)
                // From a small tablet up: one line with 5 fixed columns, like before
                <div
                    key={order.id}
                    className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 border-b border-slate-100 py-3 text-[13px] sm:h-11 sm:grid-cols-[85px_1fr_95px_90px_50px] sm:gap-2 sm:py-0"
                >
                    {/* sm:contents: from a tablet up this wrapper disappears, so its two spans become columns 1 and 2 of the grid */}
                    <div className="flex min-w-0 items-baseline gap-2 sm:contents">
                        <span className="shrink-0 text-slate-500">#{order.order_number}</span>
                        <span className="min-w-0 truncate">{order.customer_name}</span>
                    </div>
                    <span className="whitespace-nowrap text-right font-bold sm:text-left">$ {Number(order.total).toLocaleString()}</span>
                    <span className={`justify-self-start rounded-full px-3 py-1 text-center text-xs font-semibold capitalize sm:justify-self-stretch sm:px-0 ${colors[order.status]}`}>
                        {order.status}
                    </span>
                    <span className="text-right text-xs text-slate-500">{timeAgo(order.created_at)}</span>
                </div>
            ))}
        </div>
    );
}