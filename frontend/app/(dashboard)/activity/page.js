"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { describeAction, timeAgo } from "@/lib/activity";

const types = ["product", "category", "order", "user", "settings"];

export default function ActivityPage() {
    const [data, setData] = useState(null); // { items, total, page, pages }
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [entityType, setEntityType] = useState("");
    const [page, setPage] = useState(1);

    async function load() {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page });
            if (entityType) params.set("entity_type", entityType);
            const result = await api(`/api/activity?${params}`);
            if (result.success) {
                setData(result.data);
                setError("");
            } else {
                setError(result.message);
            }
        } catch {
            setError("Could not connect to the server");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, entityType]);

    return (
        <main className="p-4 sm:p-6 lg:p-8">
            {/* Phone: the title and the filter are stacked. From sm up: side by side */}
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Activity Log</h1>
                    <p className="text-sm text-slate-600">Who did what, and when (admin only)</p>
                </div>
                <select
                    value={entityType}
                    onChange={(e) => { setEntityType(e.target.value); setPage(1); }}
                    aria-label="Filter by type"
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 sm:w-auto"
                >
                    <option value="">All types</option>
                    {types.map((t) => (
                        <option key={t} value={t} className="capitalize">{t}</option>
                    ))}
                </select>
            </div>

            <div className="rounded-2xl bg-white p-4 shadow-sm sm:p-6">
                {loading && !data ? (
                    <p className="py-8 text-center text-slate-500">Loading...</p>
                ) : error ? (
                    <div className="py-8 text-center">
                        <p className="mb-3 text-red-600">{error}</p>
                        <button onClick={load} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-900">
                            Try again
                        </button>
                    </div>
                ) : data.items.length === 0 ? (
                    <p className="py-8 text-center text-slate-500">No activity found.</p>
                ) : (
                    <>
                        {/* overflow-x-auto: if the table is ever wider than the screen, it scrolls inside this box */}
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 text-slate-600">
                                        <th className="py-3 pr-3 font-semibold">User</th>
                                        <th className="py-3 pr-3 font-semibold">Action</th>
                                        {/* The Type column is hidden on a phone (the action already says it) */}
                                        <th className="hidden py-3 pr-3 font-semibold sm:table-cell">Type</th>
                                        <th className="py-3 text-right font-semibold">When</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.items.map((item) => (
                                        <tr key={item.id} className="border-b border-slate-100 text-slate-900">
                                            <td className="py-3 pr-3 font-semibold">{item.user_name || "Removed user"}</td>
                                            <td className="py-3 pr-3">{describeAction(item.action, item.entity_type, item.entity_id)}</td>
                                            <td className="hidden py-3 pr-3 capitalize text-slate-500 sm:table-cell">{item.entity_type}</td>
                                            <td className="whitespace-nowrap py-3 text-right text-slate-500" title={item.created_at}>
                                                {timeAgo(item.created_at)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Phone: the text and the buttons are stacked. From sm up: side by side */}
                        <div className="mt-4 flex flex-col gap-3 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
                            <span>{data.total} entries, page {data.page} of {Math.max(data.pages, 1)}</span>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setPage(page - 1)}
                                    disabled={page <= 1}
                                    className="h-11 flex-1 rounded-lg border border-slate-300 px-4 font-semibold text-slate-900 disabled:opacity-40 sm:h-auto sm:flex-none sm:py-2"
                                >
                                    Previous
                                </button>
                                <button
                                    onClick={() => setPage(page + 1)}
                                    disabled={page >= data.pages}
                                    className="h-11 flex-1 rounded-lg border border-slate-300 px-4 font-semibold text-slate-900 disabled:opacity-40 sm:h-auto sm:flex-none sm:py-2"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </main>
    );
}