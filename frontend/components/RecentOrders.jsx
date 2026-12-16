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
        <div className="h-full rounded-xl border border-slate-200/70 bg-white/80 p-5 text-slate-900 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-3 text-lg font-bold">
                    <FaCartShopping className="text-blue-600" />
                    <span>Recent Orders</span>
                </h2>
                <span className="flex items-center gap-1 text-sm font-semibold text-blue-600">
                    View All <ArrowRight size={16} />
                </span>
            </div>

            {orders === null && <p className="py-6 text-sm text-slate-500">Loading...</p>}
            {orders && orders.length === 0 && <p className="py-6 text-sm text-slate-500">Koi order nahi mila</p>}

            {orders && orders.map((order) => (
                <div key={order.id} className="grid h-11 grid-cols-[85px_1fr_95px_90px_50px] items-center gap-2 border-b border-slate-100 text-[13px]">
                    <span className="text-slate-500">#{order.order_number}</span>
                    <span>{order.customer_name}</span>
                    <span className="whitespace-nowrap font-bold">$ {Number(order.total).toLocaleString()}</span>
                    <span className={`rounded-full py-1 text-center text-xs font-semibold capitalize ${colors[order.status]}`}>{order.status}</span>
                    <span className="text-right text-xs text-slate-500">{timeAgo(order.created_at)}</span>
                </div>
            ))}
        </div>
    );
}