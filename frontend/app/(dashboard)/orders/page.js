"use client";

import { useEffect, useState } from "react";
import { Search, Eye, X } from "lucide-react";
import { api } from "@/lib/api";

// Each status has its own color (like the Recent Orders card)
const statusColors = {
    pending: "bg-orange-100 text-orange-600",
    processing: "bg-blue-100 text-blue-600",
    shipped: "bg-violet-100 text-violet-600",
    delivered: "bg-green-100 text-green-600",
    cancelled: "bg-red-100 text-red-600",
};

const statusOptions = ["pending", "processing", "shipped", "delivered", "cancelled"];

// Turns "2026-12-10 10:00:00" into "10 Dec 2026"
function formatDate(text) {
    return new Date(text.replace(" ", "T")).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

// w-full: on a phone every filter takes the full width. sm:w-auto: on a bigger screen it shrinks to its content
const inputClass = "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 sm:w-auto";

export default function OrdersPage() {
    // --- Filters ---
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [page, setPage] = useState(1);

    // --- The server's answer ---
    const [result, setResult] = useState(null); // null = still loading
    const [error, setError] = useState(false);

    // --- Detail drawer ---
    const [selectedId, setSelectedId] = useState(null); // null = drawer is closed
    const [detail, setDetail] = useState(null); // null = still loading
    const [detailError, setDetailError] = useState("");

    // --- Changing the status ---
    const [statusSaving, setStatusSaving] = useState(false);
    const [statusMessage, setStatusMessage] = useState(null); // { type: "success" | "error", text }
    const [confirmCancel, setConfirmCancel] = useState(false); // ask for confirmation before cancelling
    const [reload, setReload] = useState(0); // increase it to fetch the table again

    // When any filter or the page changes, fetch new orders from the server
    useEffect(() => {
        // Wait 400ms: if the user is still typing, do not send a request for every letter
        const timer = setTimeout(() => {
            // URLSearchParams: builds an address like ?page=1&status=pending by itself
            const params = new URLSearchParams({ page });
            if (search) params.set("search", search);
            if (status) params.set("status", status);
            if (dateFrom) params.set("date_from", dateFrom);
            if (dateTo) params.set("date_to", dateTo);

            api(`/api/orders?${params}`)
                .then((data) => {
                    if (data.success) {
                        setResult(data.data);
                        setError(false);
                    } else {
                        setError(true);
                    }
                })
                .catch(() => setError(true));
        }, 400);

        return () => clearTimeout(timer);
    }, [search, status, dateFrom, dateTo, page, reload]);

    // When an order is picked (selectedId changes), fetch its detail
    useEffect(() => {
        if (selectedId === null) return;

        api(`/api/orders/${selectedId}`)
            .then((data) => {
                if (data.success) setDetail(data.data);
                else setDetailError(data.message);
            })
            .catch(() => setDetailError("Could not connect to the server"));
    }, [selectedId]);

    // When View is pressed: clear the old detail, then pick the new order
    function openDetail(id) {
        setDetail(null);
        setDetailError("");
        setStatusMessage(null);
        setConfirmCancel(false);
        setSelectedId(id);
    }

    function closeDetail() {
        setSelectedId(null);
        setDetail(null);
        setDetailError("");
        setStatusMessage(null);
        setConfirmCancel(false);
    }

    // When one of the status buttons is pressed
    async function changeStatus(newStatus) {
        setStatusSaving(true);
        setStatusMessage(null);

        try {
            const data = await api(`/api/orders/${selectedId}/status`, {
                method: "PATCH",
                body: { status: newStatus },
            });

            if (!data.success) {
                setStatusMessage({ type: "error", text: data.message });
                return;
            }

            setStatusMessage({ type: "success", text: data.message });
            setConfirmCancel(false);

            // Fetch the drawer's detail again so the new status and the new buttons show up
            const fresh = await api(`/api/orders/${selectedId}`);
            if (fresh.success) setDetail(fresh.data);

            // Fetch the table behind it again too, with the new status
            setReload((n) => n + 1);
        } catch {
            setStatusMessage({ type: "error", text: "Could not connect to the server" });
        } finally {
            setStatusSaving(false);
        }
    }

    // As soon as a filter changes, go back to the first page
    function changeFilter(setter, value) {
        setter(value);
        setPage(1);
    }

    function clearFilters() {
        setSearch("");
        setStatus("");
        setDateFrom("");
        setDateTo("");
        setPage(1);
    }

    const hasFilters = search || status || dateFrom || dateTo;

    return (
        <main className="p-4 text-slate-900 sm:p-6 lg:p-8">
            <div className="mb-6">
                <h1 className="text-2xl font-bold sm:text-3xl">Orders</h1>
                <p className="text-sm text-slate-600">View and filter all your orders here.</p>
            </div>

            {/* Filters */}
            <div className="mb-6 flex flex-wrap items-end gap-4 rounded-xl border border-slate-200/70 bg-white p-4 shadow-sm sm:p-5">
                <label className="flex h-11 w-full items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 sm:w-72">
                    <Search size={18} className="shrink-0 text-slate-500" />
                    <input
                        value={search}
                        onChange={(e) => changeFilter(setSearch, e.target.value)}
                        placeholder="Customer or order number"
                        className="w-full bg-transparent text-sm outline-none"
                    />
                </label>

                <label className="block w-full text-sm sm:w-auto">
                    <span className="mb-1 block font-semibold text-slate-700">Status</span>
                    <select
                        value={status}
                        onChange={(e) => changeFilter(setStatus, e.target.value)}
                        className={`${inputClass} capitalize`}
                    >
                        <option value="">All</option>
                        {statusOptions.map((s) => (
                            <option key={s} value={s}>{s}</option>
                        ))}
                    </select>
                </label>

                <label className="block w-full text-sm sm:w-auto">
                    <span className="mb-1 block font-semibold text-slate-700">From (date)</span>
                    <input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => changeFilter(setDateFrom, e.target.value)}
                        className={inputClass}
                    />
                </label>

                <label className="block w-full text-sm sm:w-auto">
                    <span className="mb-1 block font-semibold text-slate-700">To (date)</span>
                    <input
                        type="date"
                        value={dateTo}
                        onChange={(e) => changeFilter(setDateTo, e.target.value)}
                        className={inputClass}
                    />
                </label>

                {hasFilters && (
                    <button
                        onClick={clearFilters}
                        className="h-11 w-full rounded-lg border border-slate-300 px-4 text-sm font-semibold sm:w-auto"
                    >
                        Clear filters
                    </button>
                )}
            </div>

            {/* Table */}
            <div className="rounded-xl border border-slate-200/70 bg-white/80 p-3 shadow-sm sm:p-5">
                {error && <p className="py-6 text-sm text-red-600">Could not load the data. Check the server or your login.</p>}
                {!error && !result && <p className="py-6 text-sm text-slate-500">Loading...</p>}

                {result && result.items.length === 0 && (
                    <p className="py-6 text-sm text-slate-500">
                        {hasFilters ? "No orders match these filters." : "There are no orders yet."}
                    </p>
                )}

                {result && result.items.length > 0 && (
                    // overflow-x-auto: on a small screen only the table scrolls sideways, not the whole page
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[640px] text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 text-slate-500">
                                    <th className="py-3 font-semibold">Order</th>
                                    <th className="py-3 font-semibold">Customer</th>
                                    <th className="py-3 font-semibold">Date</th>
                                    <th className="py-3 font-semibold">Total</th>
                                    <th className="py-3 font-semibold">Status</th>
                                    <th className="py-3 text-right font-semibold">Detail</th>
                                </tr>
                            </thead>
                            <tbody>
                                {result.items.map((order) => (
                                    <tr key={order.id} className="border-b border-slate-100">
                                        <td className="py-3 font-semibold">#{order.order_number}</td>
                                        <td className="py-3">{order.customer_name}</td>
                                        <td className="py-3 text-slate-500">{formatDate(order.created_at)}</td>
                                        <td className="py-3 font-semibold">${Number(order.total).toLocaleString()}</td>
                                        <td className="py-3">
                                            <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusColors[order.status]}`}>
                                                {order.status}
                                            </span>
                                        </td>
                                        <td className="py-3">
                                            <div className="flex justify-end">
                                                <button
                                                    onClick={() => openDetail(order.id)}
                                                    aria-label={`View details of ${order.order_number}`}
                                                    className="rounded-lg border border-slate-200 p-2 text-blue-600 hover:bg-blue-50"
                                                >
                                                    <Eye size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {result && result.pages > 1 && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                        <span className="text-slate-500">
                            Page {result.page} of {result.pages} ({result.total} orders)
                        </span>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setPage(page - 1)}
                                disabled={page <= 1}
                                className="rounded-lg border border-slate-200 px-4 py-2 disabled:opacity-40"
                            >
                                Previous
                            </button>
                            <button
                                onClick={() => setPage(page + 1)}
                                disabled={page >= result.pages}
                                className="rounded-lg border border-slate-200 px-4 py-2 disabled:opacity-40"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Detail drawer: opens from the right side (full width on a phone) */}
            {selectedId !== null && (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={closeDetail}>
                    <aside
                        role="dialog"
                        aria-modal="true"
                        aria-label="Order detail"
                        onClick={(e) => e.stopPropagation()}
                        className="h-full w-full max-w-md overflow-y-auto bg-white p-4 shadow-lg sm:p-6"
                    >
                        <div className="mb-5 flex items-center justify-between">
                            <h2 className="text-lg font-bold">Order Detail</h2>
                            <button
                                onClick={closeDetail}
                                aria-label="Close"
                                className="rounded-lg border border-slate-200 p-2"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {detailError && <p className="text-sm text-red-600">{detailError}</p>}
                        {!detail && !detailError && <p className="text-sm text-slate-500">Loading...</p>}

                        {detail && (
                            <div>
                                <p className="text-2xl font-bold">#{detail.order_number}</p>
                                <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusColors[detail.status]}`}>
                                    {detail.status}
                                </span>

                                <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
                                    <div>
                                        <dt className="text-slate-500">Customer</dt>
                                        <dd className="font-semibold">{detail.customer_name}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-slate-500">Date</dt>
                                        <dd className="font-semibold">{formatDate(detail.created_at)}</dd>
                                    </div>
                                </dl>

                                <h3 className="mb-2 mt-6 font-bold">Items</h3>
                                {detail.items.length === 0 && <p className="text-sm text-slate-500">This order has no items.</p>}

                                {detail.items.map((item) => (
                                    <div key={item.id} className="flex items-center justify-between gap-3 border-b border-slate-100 py-3 text-sm">
                                        <div className="min-w-0">
                                            <p className="font-semibold">{item.product_name}</p>
                                            <p className="text-xs text-slate-500">
                                                {item.sku} &middot; {item.quantity} x ${Number(item.unit_price).toLocaleString()}
                                            </p>
                                        </div>
                                        <p className="shrink-0 font-semibold">${Number(item.line_total).toLocaleString()}</p>
                                    </div>
                                ))}

                                <div className="mt-4 space-y-1 text-sm">
                                    <div className="flex justify-between text-slate-600">
                                        <span>Subtotal</span>
                                        <span>${Number(detail.subtotal).toLocaleString()}</span>
                                    </div>
                                    <div className="flex justify-between text-base font-bold">
                                        <span>Total</span>
                                        <span>${Number(detail.total).toLocaleString()}</span>
                                    </div>
                                </div>

                                {/* The part for changing the status */}
                                <div className="mt-8 border-t border-slate-200 pt-5">
                                    <h3 className="mb-3 font-bold">Change status</h3>

                                    {statusMessage && (
                                        <p
                                            className={`mb-3 rounded-lg px-3 py-2 text-sm ${statusMessage.type === "success"
                                                ? "bg-green-100 text-green-700"
                                                : "bg-red-100 text-red-700"
                                                }`}
                                        >
                                            {statusMessage.text}
                                        </p>
                                    )}

                                    {detail.next_statuses.length === 0 && (
                                        <p className="text-sm text-slate-500">This order&apos;s status can no longer be changed.</p>
                                    )}

                                    <div className="flex flex-wrap gap-2">
                                        {/* Every next status except cancelled becomes a button right away */}
                                        {detail.next_statuses
                                            .filter((s) => s !== "cancelled")
                                            .map((s) => (
                                                <button
                                                    key={s}
                                                    onClick={() => changeStatus(s)}
                                                    disabled={statusSaving}
                                                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold capitalize text-white disabled:opacity-60"
                                                >
                                                    Mark as {s}
                                                </button>
                                            ))}

                                        {detail.next_statuses.includes("cancelled") && !confirmCancel && (
                                            <button
                                                onClick={() => setConfirmCancel(true)}
                                                className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-600"
                                            >
                                                Cancel order
                                            </button>
                                        )}
                                    </div>

                                    {/* Ask before cancelling, because there is no way back from cancelled */}
                                    {confirmCancel && (
                                        <div className="mt-3 rounded-lg bg-red-50 p-3 text-sm">
                                            <p className="mb-2 text-red-700">
                                                Once cancelled, this order&apos;s status cannot be changed again. Are you sure?
                                            </p>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => changeStatus("cancelled")}
                                                    disabled={statusSaving}
                                                    className="rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white disabled:opacity-60"
                                                >
                                                    Yes, cancel it
                                                </button>
                                                <button
                                                    onClick={() => setConfirmCancel(false)}
                                                    className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold"
                                                >
                                                    Back
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </aside>
                </div>
            )}
        </main>
    );
}