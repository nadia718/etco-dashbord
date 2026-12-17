"use client";

import { Globe, ArrowRight } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

const data = [
    { name: "Desktop", value: 52, color: "#2563eb" },
    { name: "Mobile", value: 38, color: "#059669" },
    { name: "Tablet", value: 10, color: "#f59e0b" },
];

export default function WebsiteAnalytics() {
    return (
        <div className="min-w-0 rounded-xl border border-slate-200/70 bg-white/80 p-4 text-slate-900 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-bold">
                    <Globe size={20} />
                    <span>Website Analytics</span>
                </h2>
                <span className="flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold text-blue-600">
                    View Details <ArrowRight size={16} />
                </span>
            </div>

            {/* Phone: chart on top, legend below. From the sm size up: side by side */}
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
                {/* The box keeps a square shape, and the chart fills it */}
                <div className="relative aspect-square w-[140px] shrink-0 sm:w-[160px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={data}
                                dataKey="value"
                                innerRadius="68%"
                                outerRadius="98%"
                                startAngle={90}
                                endAngle={-270}
                                stroke="none"
                            >
                                {data.map((item) => (
                                    <Cell key={item.name} fill={item.color} />
                                ))}
                            </Pie>
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <p className="text-xl font-bold sm:text-2xl">78%</p>
                        <p className="text-[11px] text-slate-500 sm:text-xs">Total Traffic</p>
                    </div>
                </div>

                <div className="w-full min-w-0 flex-1 space-y-3 text-sm">
                    {data.map((item) => (
                        <div key={item.name} className="flex items-center gap-3">
                            <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: item.color }}></span>
                            <span className="min-w-0 flex-1 truncate">{item.name}</span>
                            <b>{item.value}%</b>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}