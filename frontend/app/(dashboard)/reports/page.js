"use client";

import { useEffect, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { Download } from "lucide-react";
import { api } from "@/lib/api";

const statusColors = {
    pending: "bg-orange-100 text-orange-600",
    processing: "bg-blue-100 text-blue-600",
    shipped: "bg-violet-100 text-violet-600",
    delivered: "bg-green-100 text-green-600",
    cancelled: "bg-red-100 text-red-600",
};

const money = (n) => `$${Number(n).toLocaleString()}`;

// w-full: on a phone every filter takes the full width. sm:w-auto: on a bigger screen it shrinks to its content
const inputClass = "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 sm:w-auto";

function SummaryCard({ title, value }) {
    return (
        <div className="rounded-xl border border-slate-200/70 bg-white p-4 shadow-sm sm:p-5">
            <p className="text-sm text-slate-500">{title}</p>
            <p className="mt-1 text-xl font-bold sm:text-2xl">{value}</p>
        </div>
    );
}

export default function ReportsPage() {
    // An empty date means: the backend uses its own default (from 1 January of this year until today)
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [group, setGroup] = useState("month");

    const [result, setResult] = useState(null);
    const [errors, setErrors] = useState({});
    const [loadError, setLoadError] = useState("");

    // When any filter changes, fetch a new report
    useEffect(() => {
        const params = new URLSearchParams({ group });
        if (from) params.set("from", from);
        if (to) params.set("to", to);

        api(`/api/reports/sales?${params}`)
            .then((data) => {
                if (data.success) {
                    setResult(data.data);
                    setErrors({});
                    setLoadError("");
                } else if (data.status === 422 && data.data) {
                    setErrors(data.data); // invalid date: the error shows under that field
                } else {
                    setLoadError("Could not load the report. Check the server or your login.");
                }
            })
            .catch(() => setLoadError("Could not connect to the server"));
    }, [from, to, group]);

    // Build a CSV file and download it (it opens in Excel)
    function downloadCsv() {
        const rows = [
            ["Period", "Orders", "Sales"],
            ...result.series.map((r) => [r.period, r.orders, r.sales]),
        ];
        const csv = rows.map((r) => r.join(",")).join("\n");

        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = `sales-${result.from}-to-${result.to}.csv`;
        link.click();

        URL.revokeObjectURL(url);
    }

    return (
        <main className="p-4 text-slate-900 sm:p-6 lg:p-8">
            {/* Top part: on a phone the title is above and the button is below it */}
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold sm:text-3xl">Reports</h1>
                    <p className="text-sm text-slate-600">
                        {result ? `Figures from ${result.from} to ${result.to}` : "View your sales by date."}
                    </p>
                </div>

                <button
                    onClick={downloadCsv}
                    disabled={!result || result.series.length === 0}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold disabled:opacity-40 sm:w-auto"
                >
                    <Download size={18} /> Download CSV
                </button>
            </div>

            {/* Filters */}
            <div className="mb-6 flex flex-wrap items-start gap-4 rounded-xl border border-slate-200/70 bg-white p-4 shadow-sm sm:p-5">
                <label className="block w-full text-sm sm:w-auto">
                    <span className="mb-1 block font-semibold text-slate-700">From (date)</span>
                    <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputClass} />
                    {errors.from && <span className="mt-1 block text-xs text-red-600">{errors.from}</span>}
                </label>

                <label className="block w-full text-sm sm:w-auto">
                    <span className="mb-1 block font-semibold text-slate-700">To (date)</span>
                    <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputClass} />
                    {errors.to && <span className="mt-1 block max-w-xs text-xs text-red-600">{errors.to}</span>}
                </label>

                <label className="block w-full text-sm sm:w-auto">
                    <span className="mb-1 block font-semibold text-slate-700">Group</span>
                    <select value={group} onChange={(e) => setGroup(e.target.value)} className={inputClass}>
                        <option value="month">By month</option>
                        <option value="day">By day</option>
                    </select>
                </label>

                {(from || to) && (
                    // sm:mt-6 lines the button up with the boxes (which have a label above them) only when the filters are in one row
                    <button
                        onClick={() => {
                            setFrom("");
                            setTo("");
                        }}
                        className="h-11 w-full rounded-lg border border-slate-300 px-4 text-sm font-semibold sm:mt-6 sm:w-auto"
                    >
                        Clear dates
                    </button>
                )}
            </div>

            {loadError && <p className="py-6 text-sm text-red-600">{loadError}</p>}
            {!loadError && !result && <p className="py-6 text-sm text-slate-500">Loading...</p>}

            {result && (
                <>
                    {/* The four numbers: 2 per row on a phone and a tablet, 4 on a laptop */}
                    <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                        <SummaryCard title="Total Orders" value={result.summary.orders.toLocaleString()} />
                        <SummaryCard title="Revenue" value={money(result.summary.revenue)} />
                        <SummaryCard title="Average Order" value={money(result.summary.average_order)} />
                        <SummaryCard title="Cancelled" value={result.summary.cancelled.toLocaleString()} />
                    </div>

                    {/* Chart */}
                    <div className="mb-6 rounded-xl border border-slate-200/70 bg-white p-3 shadow-sm sm:p-5">
                        <h2 className="mb-4 text-lg font-bold">Sales</h2>

                        {result.series.length === 0 ? (
                            <p className="py-10 text-center text-sm text-slate-500">There were no sales in this period.</p>
                        ) : (
                            <ResponsiveContainer width="100%" height={260}>
                                <BarChart data={result.series} margin={{ left: -10, right: 10 }}>
                                    <CartesianGrid stroke="#e8ecf5" vertical={false} />
                                    {/* minTickGap: when there is little space (a phone, or "By day"), some labels are skipped so they do not overlap */}
                                    <XAxis dataKey="period" tickLine={false} tick={{ fontSize: 12 }} minTickGap={16} />
                                    <YAxis
                                        tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)}
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 12 }}
                                    />
                                    <Tooltip formatter={(value) => money(value)} />
                                    <Bar dataKey="sales" name="Sales" fill="#2563eb" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>

                    {/* Table by status */}
                    <div className="rounded-xl border border-slate-200/70 bg-white/80 p-3 shadow-sm sm:p-5">
                        <h2 className="mb-2 text-lg font-bold">By status</h2>

                        {result.by_status.length === 0 ? (
                            <p className="py-4 text-sm text-slate-500">There are no orders in this period.</p>
                        ) : (
                            // overflow-x-auto: if the screen is very narrow, only the table scrolls sideways
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-slate-200 text-slate-500">
                                            <th className="py-3 font-semibold">Status</th>
                                            <th className="py-3 font-semibold">Orders</th>
                                            <th className="py-3 text-right font-semibold">Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {result.by_status.map((row) => (
                                            <tr key={row.status} className="border-b border-slate-100">
                                                <td className="py-3">
                                                    <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusColors[row.status]}`}>
                                                        {row.status}
                                                    </span>
                                                </td>
                                                <td className="py-3">{row.orders}</td>
                                                <td className="py-3 text-right font-semibold">{money(row.total)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </>
            )}
        </main>
    );
}