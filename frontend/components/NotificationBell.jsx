"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { api } from "@/lib/api";
import { timeAgo } from "@/lib/activity";

export default function NotificationBell() {
    const router = useRouter();
    const boxRef = useRef(null);
    const [data, setData] = useState(null);
    const [open, setOpen] = useState(false);

    // Load now, and again every 60 seconds
    useEffect(() => {
        let cancelled = false;
        function load() {
            api("/api/notifications")
                .then((result) => {
                    if (!cancelled && result.success) setData(result.data);
                })
                .catch(() => { });
        }
        load();
        const timer = setInterval(load, 60000);
        return () => {
            cancelled = true;
            clearInterval(timer);
        };
    }, []);

    // Close the box when the user clicks or touches anywhere outside it
    useEffect(() => {
        function onClick(e) {
            if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
        }
        document.addEventListener("mousedown", onClick);
        document.addEventListener("touchstart", onClick);
        return () => {
            document.removeEventListener("mousedown", onClick);
            document.removeEventListener("touchstart", onClick);
        };
    }, []);

    function go(href) {
        setOpen(false);
        router.push(href);
    }

    const count = data?.count || 0;
    const empty = data && data.pending_orders.length === 0 && data.low_stock.length === 0;

    return (
        <div ref={boxRef} className="relative" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
            {/* p-2.5 + a 24px icon = a 44px button, the smallest comfortable size for a finger */}
            <button
                onClick={() => setOpen(!open)}
                aria-label={`Notifications (${count})`}
                aria-expanded={open}
                className="relative p-2.5 text-slate-900"
            >
                <Bell size={24} />
                {count > 0 && (
                    <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white">
                        {count > 99 ? "99+" : count}
                    </span>
                )}
            </button>

            {open && (
                // Phone: a fixed box with a 16px gap on both sides (so it can never go off the screen)
                // From the sm size up: a normal 320px box under the bell
                <div className="fixed inset-x-4 top-[72px] z-50 max-h-[70vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-80">
                    <p className="px-3 py-2 text-sm font-bold text-slate-900">Notifications</p>

                    {!data && <p className="p-3 text-sm text-slate-500">Loading...</p>}
                    {empty && <p className="p-3 text-sm text-slate-500">You are all caught up</p>}

                    {data && data.pending_orders.length > 0 && (
                        <div className="mb-1">
                            <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase text-slate-400">
                                Pending orders ({data.pending_count})
                            </p>
                            {data.pending_orders.map((o) => (
                                <button
                                    key={o.id}
                                    onClick={() => go(`/orders?search=${encodeURIComponent(o.order_number)}`)}
                                    className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100"
                                >
                                    {/* min-w-0 + truncate: a long customer name is cut with "..." and does not push the time out of the box */}
                                    <span className="min-w-0">
                                        <span className="block font-semibold text-slate-900">{o.order_number}</span>
                                        <span className="block truncate text-xs text-slate-500">{o.customer_name}</span>
                                    </span>
                                    <span className="shrink-0 text-xs text-slate-500">{timeAgo(o.created_at)}</span>
                                </button>
                            ))}
                        </div>
                    )}

                    {data && data.low_stock.length > 0 && (
                        <div>
                            <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase text-slate-400">
                                Low stock ({data.low_stock_count})
                            </p>
                            {data.low_stock.map((p) => (
                                <button
                                    key={p.id}
                                    onClick={() => go(`/products?search=${encodeURIComponent(p.sku)}`)}
                                    className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100"
                                >
                                    <span className="min-w-0 truncate font-semibold text-slate-900">{p.name}</span>
                                    <span className={`shrink-0 text-xs font-bold ${p.stock === 0 ? "text-red-600" : "text-orange-600"}`}>
                                        {p.stock === 0 ? "Out of stock" : `${p.stock} left`}
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}