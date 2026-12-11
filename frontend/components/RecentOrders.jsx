import { ArrowRight } from "lucide-react";
import { FaCartShopping } from "react-icons/fa6";
const orders = [
    { id: "#ORD-1001", name: "Ahmed Khan", price: "$1,250", status: "Pending", time: "2h ago" },
    { id: "#ORD-1002", name: "Sara Ali", price: "$980", status: "Delivered", time: "4h ago" },
    { id: "#ORD-1003", name: "Usman Tariq", price: "$2,150", status: "Processing", time: "6h ago" },
    { id: "#ORD-1004", name: "Fatima Noor", price: "$780", status: "Shipped", time: "8h ago" },
    { id: "#ORD-1005", name: "Hassan Raza", price: "$1,320", status: "Delivered", time: "1d ago" },
];

const colors = {
    Pending: "bg-orange-100 text-orange-600",
    Delivered: "bg-green-100 text-green-600",
    Processing: "bg-blue-100 text-blue-600",
    Shipped: "bg-violet-100 text-violet-600",
};

export default function RecentOrders() {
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

            {orders.map((order) => (
                <div key={order.id} className="grid h-11 grid-cols-[85px_1fr_60px_90px_50px] items-center gap-2 border-b border-slate-100 text-[13px]">
                    <span className="text-slate-500">{order.id}</span>
                    <span>{order.name}</span>
                    <span className="font-bold">{order.price}</span>
                    <span className={`rounded-full py-1 text-center text-xs font-semibold ${colors[order.status]}`}>{order.status}</span>
                    <span className="text-right text-xs text-slate-500">{order.time}</span>
                </div>
            ))}
        </div>
    );
}