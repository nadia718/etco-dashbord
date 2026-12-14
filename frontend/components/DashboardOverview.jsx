"use client";

import { useState } from "react";
import { ChartColumn, Calendar, ChevronDown } from "lucide-react";
import DashboardStats from "@/components/DashboardStats";

// The periods the user can choose from. The backend accepts only 7, 30 and 90
const PERIODS = [
    { days: 7, label: "Last 7 Days" },
    { days: 30, label: "Last 30 Days" },
    { days: 90, label: "Last 90 Days" },
];

export default function DashboardOverview() {
    // The chosen period lives here, so both the dropdown and the cards can use it
    const [days, setDays] = useState(30);

    return (
        <>
            <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <ChartColumn size={44} strokeWidth={4} className="text-blue-600" />
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
                        <p className="text-sm text-slate-600">Welcome back, Admin! Here&apos;s what&apos;s happening today.</p>
                    </div>
                </div>

                <div className="relative">
                    <Calendar size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-700" />
                    <select
                        value={days}
                        onChange={(event) => setDays(Number(event.target.value))}
                        aria-label="Choose a period"
                        className="cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white py-2 pl-11 pr-10 text-sm font-semibold text-slate-700"
                    >
                        {PERIODS.map((period) => (
                            <option key={period.days} value={period.days}>
                                {period.label}
                            </option>
                        ))}
                    </select>
                    <ChevronDown size={16} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-700" />
                </div>
            </div>

            <DashboardStats days={days} />
        </>
    );
}