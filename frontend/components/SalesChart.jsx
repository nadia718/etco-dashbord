"use client";

import { useEffect, useState } from "react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { ChartColumn, ChevronDown } from "lucide-react";
import { api } from "@/lib/api";

export default function SalesChart() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api("/api/dashboard/sales-overview")
            .then((result) => setData(result.success ? result.data : []))
            .catch(() => setData([]))
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="h-full rounded-xl border border-slate-200/70 bg-white/80 p-5 text-slate-900 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-3 text-lg font-bold">
                    <ChartColumn size={24} strokeWidth={4} className="text-blue-600" />
                    <span>Sales Overview</span>
                </h2>
                <button className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-1.5 text-sm">
                    This Year <ChevronDown size={16} />
                </button>
            </div>

            {loading && <p className="py-20 text-center text-sm text-slate-500">Loading...</p>}

            {!loading && (
                <ResponsiveContainer width="100%" height={210}>
                    <AreaChart data={data} margin={{ left: -20, right: 10 }}>
                        <defs>
                            <linearGradient id="blueFade" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#2563eb" stopOpacity={0.4} />
                                <stop offset="100%" stopColor="#2563eb" stopOpacity={0.03} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid stroke="#e8ecf5" />
                        <XAxis dataKey="month" tickLine={false} tick={{ fontSize: 12 }} />
                        <YAxis
                            domain={[0, "auto"]}
                            tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)}
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 12 }}
                        />
                        <Tooltip />
                        <Area
                            type="monotone"
                            dataKey="sales"
                            stroke="#2563eb"
                            strokeWidth={2.5}
                            fill="url(#blueFade)"
                            dot={{ r: 5, fill: "#2563eb", stroke: "#fff", strokeWidth: 2 }}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            )}
        </div>
    );
}