"use client";

import { Users, ArrowRight } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area } from "recharts";

const photos = [1, 2, 3, 4, 5, 6];
const growth = [10, 22, 18, 38, 24, 36, 42].map((value) => ({ value }));

export default function OurUsers() {
    return (
        <div className="rounded-xl border border-slate-200/70 bg-white/80 p-5 text-slate-900 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-bold">
                    <Users size={20} className="text-blue-600" />
                    <span>Our Users</span>
                </h2>
                <span className="flex items-center gap-1 text-sm font-semibold text-blue-600">
                    View All <ArrowRight size={16} />
                </span>
            </div>

            <div className="flex items-center">
                {photos.map((n) => (
                    <img key={n} src={`/users/user${n}.png`} alt={`User ${n}`} className="-mr-1 h-12 w-12 rounded-full border-2 border-white" />
                ))}
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-sm font-bold">+50</span>
            </div>

            <div className="mt-4 flex items-end gap-3">
                <div>
                    <p className="text-sm text-slate-500">Total Users</p>
                    <p className="text-2xl font-bold">5,432</p>
                </div>
                <span className="mb-1 rounded-full bg-green-100 px-2 py-1 text-xs font-bold text-green-600">↑ 8.2%</span>
                <div className="h-14 min-w-0 flex-1">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={growth}>
                           <Area type="monotone" dataKey="value" stroke="#059669" strokeWidth={2} fill="#d1fae5" dot={{ r: 3, fill: "#059669" }} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}