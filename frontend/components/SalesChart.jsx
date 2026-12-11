"use client";

import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { ChartColumn, ChevronDown } from "lucide-react";

// x = design mein har point ki jagah
const data = [[336, 15], [388, 22], [462, 38], [544, 28], [655, 39], [735, 54], [817, 42], [897, 54], [984, 69]]
    .map(([x, k]) => ({ x, sales: k * 1000 }));
const months = { 365: "Jan", 454: "Feb", 543: "Mar", 634: "Apr", 720: "May", 808: "Jun", 895: "Jul", 983: "Aug" };

export default function SalesChart() {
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

            <ResponsiveContainer width="100%" height={210}>
                <AreaChart data={data} margin={{ left: -20, right: 10 }}>
                    <defs>
                        <linearGradient id="blueFade" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#2563eb" stopOpacity={0.4} />
                            <stop offset="100%" stopColor="#2563eb" stopOpacity={0.03} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#e8ecf5" />
                    <XAxis dataKey="x" type="number" domain={[336, 984]} ticks={Object.keys(months).map(Number)}
                        interval={0} tickFormatter={(x) => months[x]} tickLine={false} tick={{ fontSize: 12 }} />
                    <YAxis ticks={[0, 20000, 40000, 60000, 80000]} domain={[0, 80000]}
                        tickFormatter={(v) => (v ? `${v / 1000}k` : "0")} axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                    <Tooltip labelFormatter={() => ""} />
                    <Area type="monotone" dataKey="sales" stroke="#2563eb" strokeWidth={2.5} fill="url(#blueFade)"
                        dot={{ r: 5, fill: "#2563eb", stroke: "#fff", strokeWidth: 2 }} />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}