"use client";

import { Globe, ArrowRight } from "lucide-react";
import { PieChart, Pie, Cell } from "recharts";

const data = [
    { name: "Desktop", value: 52, color: "#2563eb" },
    { name: "Mobile", value: 38, color: "#059669" },
    { name: "Tablet", value: 10, color: "#f59e0b" },
];

export default function WebsiteAnalytics() {
    return (
        <div className="rounded-xl border border-slate-200/70 bg-white/80 p-5 text-slate-900 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-bold">
                    <Globe size={20} />
                    <span>Website Analytics</span>
                </h2>
                <span className="flex items-center gap-1 text-sm font-semibold text-blue-600">
                    View Details <ArrowRight size={16} />
                </span>
            </div>

            <div className="flex items-center gap-6">
                <div className="relative">
                    <PieChart width={160} height={160}>
                        <Pie data={data} dataKey="value" innerRadius={55} outerRadius={78} startAngle={90} endAngle={-270} stroke="none">
                            {data.map((item) => (
                                <Cell key={item.name} fill={item.color} />
                            ))}
                        </Pie>
                    </PieChart>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <p className="text-2xl font-bold">78%</p>
                        <p className="text-xs text-slate-500">Total Traffic</p>
                    </div>
                </div>

                <div className="flex-1 space-y-3 text-sm">
                    {data.map((item) => (
                        <div key={item.name} className="flex items-center gap-3">
                            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }}></span>
                            <span className="flex-1">{item.name}</span>
                            <b>{item.value}%</b>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}