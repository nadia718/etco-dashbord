"use client";

import { useEffect, useState } from "react";
import { Search, Plus, Pencil } from "lucide-react";
import { api } from "@/lib/api";

const emptyForm = { name: "", email: "", password: "", role: "staff", status: "active" };

const roleColors = {
    admin: "bg-violet-100 text-violet-600",
    staff: "bg-blue-100 text-blue-600",
};

const statusColors = {
    active: "bg-green-100 text-green-600",
    disabled: "bg-slate-200 text-slate-600",
};

function formatDate(text) {
    return new Date(text.replace(" ", "T")).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function Field({ label, error, children }) {
    return (
        <label className="block text-sm">
            <span className="mb-1 block font-semibold text-slate-700">{label}</span>
            {children}
            {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
        </label>
    );
}

const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-500 disabled:bg-slate-100 disabled:text-slate-500";

export default function UsersPage() {
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [result, setResult] = useState(null);
    const [loadError, setLoadError] = useState("");
    const [reload, setReload] = useState(0);

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null); // null = new user, number = editing
    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState({});
    const [formMessage, setFormMessage] = useState("");
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState("");

    // When the search or the page changes, fetch the list of users
    useEffect(() => {
        const timer = setTimeout(() => {
            api(`/api/users?search=${encodeURIComponent(search)}&page=${page}`)
                .then((data) => {
                    if (data.success) {
                        setResult(data.data);
                        setLoadError("");
                    } else if (data.status === 403) {
                        // Logged in, but not an admin
                        setLoadError("Only an admin is allowed to see this page.");
                    } else {
                        setLoadError("Could not load the data. Check the server or your login.");
                    }
                })
                .catch(() => setLoadError("Could not connect to the server"));
        }, 400);

        return () => clearTimeout(timer);
    }, [search, page, reload]);

    function showNotice(text) {
        setNotice(text);
        setTimeout(() => setNotice(""), 3000);
    }

    function handleSearch(e) {
        setSearch(e.target.value);
        setPage(1);
    }

    function updateField(e) {
        setForm({ ...form, [e.target.name]: e.target.value });
    }

    function openAdd() {
        setEditingId(null);
        setForm(emptyForm);
        setErrors({});
        setFormMessage("");
        setShowForm(true);
    }

    function openEdit(user) {
        setEditingId(user.id);
        setForm({ name: user.name, email: user.email, password: "", role: user.role, status: user.status });
        setErrors({});
        setFormMessage("");
        setShowForm(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setSaving(true);
        setErrors({});
        setFormMessage("");

        const editing = editingId !== null;

        try {
            // PATCH when editing (change only some things), POST when adding
            const data = await api(editing ? `/api/users/${editingId}` : "/api/users", {
                method: editing ? "PATCH" : "POST",
                body: form,
            });

            if (!data.success) {
                setErrors(data.data || {});
                setFormMessage(data.message);
                return;
            }

            setShowForm(false);
            setForm(emptyForm);
            setEditingId(null);
            setReload((n) => n + 1);
            showNotice(editing ? "User updated" : "User created");
        } catch {
            setFormMessage("Could not connect to the server");
        } finally {
            setSaving(false);
        }
    }

    return (
        <main className="p-4 text-slate-900 sm:p-6 lg:p-8">
            {/* Top part: on a phone or tablet the title is above, and the search and button are below it */}
            <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <h1 className="text-2xl font-bold sm:text-3xl">Users</h1>
                    <p className="text-sm text-slate-600">Manage your team&apos;s accounts here.</p>
                </div>

                <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto">
                    <label className="flex h-11 w-full items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 sm:flex-1 lg:w-72 lg:flex-none">
                        <Search size={18} className="shrink-0 text-slate-500" />
                        <input
                            value={search}
                            onChange={handleSearch}
                            placeholder="Search by name or email"
                            className="w-full bg-transparent text-sm outline-none"
                        />
                    </label>
                    <button
                        onClick={openAdd}
                        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white sm:w-auto"
                    >
                        <Plus size={18} /> Add User
                    </button>
                </div>
            </div>

            {notice && <p className="mb-4 rounded-lg bg-green-100 px-4 py-2 text-sm font-semibold text-green-700">{notice}</p>}

            {showForm && (
                <form onSubmit={handleSubmit} className="mb-6 rounded-xl border border-slate-200/70 bg-white p-4 shadow-sm sm:p-5">
                    <h2 className="mb-4 text-lg font-bold">{editingId ? "Edit User" : "New User"}</h2>

                    {/* 1 column on a phone, 2 on a tablet, 3 on a laptop */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <Field label="Name" error={errors.name}>
                            <input name="name" value={form.name} onChange={updateField} className={inputClass} />
                        </Field>

                        {/* The email cannot be changed when editing, so it is disabled */}
                        <Field label="Email" error={errors.email}>
                            <input
                                name="email"
                                type="email"
                                value={form.email}
                                onChange={updateField}
                                disabled={editingId !== null}
                                className={inputClass}
                            />
                        </Field>

                        {/* The password is only asked for when creating a new user */}
                        {editingId === null && (
                            <Field label="Password (at least 8 characters)" error={errors.password}>
                                <input
                                    name="password"
                                    type="password"
                                    value={form.password}
                                    onChange={updateField}
                                    autoComplete="new-password"
                                    className={inputClass}
                                />
                            </Field>
                        )}

                        <Field label="Role" error={errors.role}>
                            <select name="role" value={form.role} onChange={updateField} className={inputClass}>
                                <option value="staff">Staff</option>
                                <option value="admin">Admin</option>
                            </select>
                        </Field>

                        <Field label="Status" error={errors.status}>
                            <select name="status" value={form.status} onChange={updateField} className={inputClass}>
                                <option value="active">Active</option>
                                <option value="disabled">Disabled</option>
                            </select>
                        </Field>
                    </div>

                    {formMessage && <p className="mt-4 text-sm text-red-600">{formMessage}</p>}

                    <div className="mt-4 flex gap-3">
                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
                        >
                            {saving ? "Please wait..." : "Save"}
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowForm(false)}
                            className="rounded-lg border border-slate-300 px-5 py-2 text-sm font-semibold"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            <div className="rounded-xl border border-slate-200/70 bg-white/80 p-3 shadow-sm sm:p-5">
                {loadError && <p className="py-6 text-sm text-red-600">{loadError}</p>}
                {!loadError && !result && <p className="py-6 text-sm text-slate-500">Loading...</p>}

                {result && result.items.length === 0 && (
                    <p className="py-6 text-sm text-slate-500">No users found.</p>
                )}

                {result && result.items.length > 0 && (
                    // overflow-x-auto: on a small screen only the table scrolls sideways, not the whole page
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[720px] text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 text-slate-500">
                                    <th className="py-3 font-semibold">Name</th>
                                    <th className="py-3 font-semibold">Email</th>
                                    <th className="py-3 font-semibold">Role</th>
                                    <th className="py-3 font-semibold">Status</th>
                                    <th className="py-3 font-semibold">Joined</th>
                                    <th className="py-3 text-right font-semibold">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {result.items.map((user) => (
                                    <tr key={user.id} className="border-b border-slate-100">
                                        <td className="py-3 font-semibold">{user.name}</td>
                                        <td className="py-3 text-slate-500">{user.email}</td>
                                        <td className="py-3">
                                            <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${roleColors[user.role]}`}>
                                                {user.role}
                                            </span>
                                        </td>
                                        <td className="py-3">
                                            <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusColors[user.status]}`}>
                                                {user.status}
                                            </span>
                                        </td>
                                        <td className="py-3 text-slate-500">{formatDate(user.created_at)}</td>
                                        <td className="py-3">
                                            <div className="flex justify-end">
                                                <button
                                                    onClick={() => openEdit(user)}
                                                    aria-label={`Edit ${user.name}`}
                                                    className="rounded-lg border border-slate-200 p-2 text-blue-600 hover:bg-blue-50"
                                                >
                                                    <Pencil size={16} />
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
                            Page {result.page} of {result.pages} ({result.total} users)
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
        </main>
    );
}