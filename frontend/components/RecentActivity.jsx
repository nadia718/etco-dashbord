"use client";

import { useEffect, useState } from "react";
import { FaClockRotateLeft } from "react-icons/fa6";
import { api } from "@/lib/api";
import { describeAction, timeAgo } from "@/lib/activity";

export default function RecentActivity() {
    const [items, setItems] = useState(null);

    useEffect(() => {
        api("/api/dashboard/recent-activity")
            .then((result) => setItems(result.success ? result.data : []))
            .catch(() => setItems([]));
    }, []);

    return (
        <div className="h-full rounded-xl border border-slate-200/70 bg-white/80 p-4 text-slate-900 shadow-sm sm:p-5">
            <h2 className="mb-3 flex items-center gap-3 text-lg font-bold">
                <FaClockRotateLeft className="shrink-0 text-blue-600" />
                <span>Latest Activity</span>
            </h2>

            {items === null && <p className="py-6 text-sm text-slate-500">Loading...</p>}
            {items && items.length === 0 && <p className="py-6 text-sm text-slate-500">No activity yet</p>}

            {items && items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 border-b border-slate-100 py-3 text-[13px]">
                    {/* min-w-0: lets this side shrink, so a long text wraps inside the card and does not push the time out */}
                    <div className="min-w-0">
                        <p className="break-words font-semibold">{describeAction(item.action, item.entity_type, item.entity_id)}</p>
                        <p className="truncate text-xs text-slate-500">by {item.user_name || "Removed user"}</p>
                    </div>
                    {/* shrink-0: the time keeps its full size */}
                    <span className="shrink-0 text-xs text-slate-500">{timeAgo(item.created_at)}</span>
                </div>
            ))}
        </div>
    );
}