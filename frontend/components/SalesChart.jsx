"use client";

import { useEffect, useState } from "react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { ChartColumn, ChevronDown } from "lucide-react";
import { api } from "@/lib/api";

export default function SalesChart() {
    // The backend allows only this year and last year
    const thisYear = new Date().getFullYear();
    const years = [
        { value: thisYear, label: "This Year" },
        { value: thisYear - 1, label: "Last Year" },
    ];

    const [year, setYear] = useState(thisYear);
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);

    // true when the screen is narrower than 640px (Tailwind's "sm" breakpoint)
    const [isMobile, setIsMobile] = useState(false);

    // Watch the screen width, so the chart can use smaller sizes on a phone
    useEffect(() => {
        const query = window.matchMedia("(max-width: 639px)");
        setIsMobile(query.matches);

        function onChange(event) {
            setIsMobile(event.matches);
        }
        query.addEventListener("change", onChange);
        return () => query.removeEventListener("change", onChange);
    }, []);

    // Runs once at the start, and again every time "year" changes
    useEffect(() => {
        // If the year changes before the answer arrives, the old answer must be ignored
        let cancelled = false;

        api(`/api/dashboard/sales-overview?year=${year}`)
            .then((result) => {
                if (!cancelled) setData(result.success ? result.data : []);
            })
            .catch(() => {
                if (!cancelled) setData([]);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [year]);

    return (
        <div className="h-full rounded-xl border border-slate-200/70 bg-white/80 p-4 text-slate-900 shadow-sm sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-base font-bold sm:gap-3 sm:text-lg">
                    <ChartColumn size={22} strokeWidth={4} className="text-blue-600" />
                    <span>Sales Overview</span>
                </h2>

                <div className="relative">
                    <select
                        value={year}
                        onChange={(event) => setYear(Number(event.target.value))}
                        aria-label="Choose a year"
                        className="cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white py-1.5 pl-3 pr-9 text-sm"
                    >
                        {years.map((item) => (
                            <option key={item.value} value={item.value}>
                                {item.label}
                            </option>
                        ))}
                    </select>
                    <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
            </div>

            {loading && <p className="py-20 text-center text-sm text-slate-500">Loading...</p>}

            {!loading && (
                <ResponsiveContainer width="100%" height={isMobile ? 180 : 210}>
                    <AreaChart data={data} margin={{ left: isMobile ? -25 : -20, right: 10 }}>
                        <defs>
                            <linearGradient id="blueFade" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#2563eb" stopOpacity={0.4} />
                                <stop offset="100%" stopColor="#2563eb" stopOpacity={0.03} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid stroke="#e8ecf5" />
                        <XAxis
                            dataKey="month"
                            tickLine={false}
                            tick={{ fontSize: isMobile ? 10 : 12 }}
                            interval={isMobile ? "preserveStartEnd" : 0}
                            minTickGap={isMobile ? 12 : 5}
                        />
                        <YAxis
                            domain={[0, "auto"]}
                            tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)}
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: isMobile ? 10 : 12 }}
                        />
                        <Tooltip />
                        <Area
                            type="monotone"
                            dataKey="sales"
                            stroke="#2563eb"
                            strokeWidth={isMobile ? 2 : 2.5}
                            fill="url(#blueFade)"
                            dot={{ r: isMobile ? 3 : 5, fill: "#2563eb", stroke: "#fff", strokeWidth: 2 }}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            )}
        </div>
    );
}