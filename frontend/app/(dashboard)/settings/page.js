"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useUser } from "@/components/UserContext";

export default function SettingsPage() {
    const user = useUser();
    const isAdmin = user?.role === "admin";

    const [form, setForm] = useState(null);
    const [loadError, setLoadError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState(null);

    async function loadSettings() {
        try {
            const result = await api("/api/settings");
            if (result.success) {
                setForm(result.data);
                setLoadError("");
            } else {
                setLoadError(result.message);
            }
        } catch {
            setLoadError("Could not connect to the server");
        }
    }

    useEffect(() => {
        loadSettings();
    }, []);

    useEffect(() => {
        if (!notice) return;
        const timer = setTimeout(() => setNotice(null), 4000);
        return () => clearTimeout(timer);
    }, [notice]);

    async function handleSave(e) {
        e.preventDefault();
        setSaving(true);
        setFieldErrors({});
        try {
            const result = await api("/api/settings", { method: "PATCH", body: form });
            if (!result.success) {
                if (result.status === 422 && result.data) setFieldErrors(result.data);
                else setNotice({ type: "error", text: result.message });
                return;
            }
            setForm(result.data);
            setNotice({ type: "success", text: result.message });
        } catch {
            setNotice({ type: "error", text: "Could not connect to the server" });
        } finally {
            setSaving(false);
        }
    }

    const inputClass = "w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 disabled:bg-slate-100";

    return (
        <main className="p-4 sm:p-6 lg:p-8">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Settings</h1>
                <p className="text-sm text-slate-600">
                    Dashboard preferences {!isAdmin && "(only an admin can change these)"}
                </p>
            </div>

            {notice && (
                <div className={`mb-4 max-w-xl rounded-lg px-4 py-3 text-sm ${notice.type === "success" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                    {notice.text}
                </div>
            )}

            <div className="max-w-xl rounded-2xl bg-white p-4 shadow-sm sm:p-6">
                {loadError ? (
                    <div className="py-8 text-center">
                        <p className="mb-3 text-red-600">{loadError}</p>
                        <button onClick={loadSettings} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-900">
                            Try again
                        </button>
                    </div>
                ) : !form ? (
                    <p className="py-8 text-center text-slate-500">Loading...</p>
                ) : (
                    <form onSubmit={handleSave} className="space-y-4">
                        <div>
                            <label htmlFor="company" className="mb-1 block text-sm font-semibold text-slate-700">Company name</label>
                            <input
                                id="company"
                                value={form.company_name}
                                disabled={!isAdmin}
                                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                                className={inputClass}
                            />
                            {fieldErrors.company_name && <p className="mt-1 text-sm text-red-600">{fieldErrors.company_name}</p>}
                        </div>

                        <div>
                            <label htmlFor="currency" className="mb-1 block text-sm font-semibold text-slate-700">Currency</label>
                            <select
                                id="currency"
                                value={form.currency}
                                disabled={!isAdmin}
                                onChange={(e) => setForm({ ...form, currency: e.target.value })}
                                className={inputClass}
                            >
                                {["PKR", "USD", "EUR", "GBP", "AED"].map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                            {fieldErrors.currency && <p className="mt-1 text-sm text-red-600">{fieldErrors.currency}</p>}
                        </div>

                        <div>
                            <label htmlFor="period" className="mb-1 block text-sm font-semibold text-slate-700">Default period (dashboard cards)</label>
                            <select
                                id="period"
                                value={form.default_period}
                                disabled={!isAdmin}
                                onChange={(e) => setForm({ ...form, default_period: e.target.value })}
                                className={inputClass}
                            >
                                <option value="7">Last 7 days</option>
                                <option value="30">Last 30 days</option>
                                <option value="90">Last 90 days</option>
                            </select>
                            {fieldErrors.default_period && <p className="mt-1 text-sm text-red-600">{fieldErrors.default_period}</p>}
                        </div>

                        {isAdmin && (
                            <button
                                type="submit"
                                disabled={saving}
                                className="w-full rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-60 sm:w-auto"
                            >
                                {saving ? "Saving..." : "Save"}
                            </button>
                        )}
                    </form>
                )}
            </div>
        </main>
    );
}