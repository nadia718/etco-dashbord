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
        <main className="p-8 text-slate-900">
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Users</h1>
                    <p className="text-sm text-slate-600">Manage your team&apos;s accounts here.</p>
                </div>

                <div className="flex items-center gap-3">
                    <label className="flex h-11 w-72 items-center gap-3 rounded-lg border border-slate-200 bg-white px-4">
                        <Search size={18} className="text-slate-500" />
                        <input
                            value={search}
                            onChange={handleSearch}
                            placeholder="Search by name or email"
                            className="w-full bg-transparent text-sm outline-none"
                        />
                    </label>
                    <button
                        onClick={openAdd}
                        className="flex h-11 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white"
                    >
                        <Plus size={18} /> Add User
                    </button>
                </div>
            </div>

            {notice && <p className="mb-4 rounded-lg bg-green-100 px-4 py-2 text-sm font-semibold text-green-700">{notice}</p>}

            {showForm && (
                <form onSubmit={handleSubmit} className="mb-6 rounded-xl border border-slate-200/70 bg-white p-5 shadow-sm">
                    <h2 className="mb-4 text-lg font-bold">{editingId ? "Edit User" : "New User"}</h2>

                    <div className="grid grid-cols-3 gap-4">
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

            <div className="rounded-xl border border-slate-200/70 bg-white/80 p-5 shadow-sm">
                {loadError && <p className="py-6 text-sm text-red-600">{loadError}</p>}
                {!loadError && !result && <p className="py-6 text-sm text-slate-500">Loading...</p>}

                {result && result.items.length === 0 && (
                    <p className="py-6 text-sm text-slate-500">No users found.</p>
                )}

                {result && result.items.length > 0 && (
                    <table className="w-full text-left text-sm">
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
                )}

                {result && result.pages > 1 && (
                    <div className="mt-4 flex items-center justify-between text-sm">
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