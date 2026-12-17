"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { api } from "@/lib/api";

// Empty form: this is what you see when you press Add
const emptyForm = { name: "", description: "" };

export default function CategoriesPage() {
    // --- The table's data ---
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    // --- The form ---
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null); // null = new category, number = editing
    const [form, setForm] = useState(emptyForm);
    const [fieldErrors, setFieldErrors] = useState({}); // like { name: "Name is required" }
    const [saving, setSaving] = useState(false);

    // --- Delete and messages ---
    const [toDelete, setToDelete] = useState(null); // the category that is about to be deleted
    const [notice, setNotice] = useState(null); // { type: "success" | "error", text: "..." }

    // Ask the server for the list of categories
    async function loadCategories() {
        try {
            const result = await api("/api/categories");
            if (result.success) {
                setCategories(result.data);
                setLoadError("");
            } else {
                setLoadError(result.message);
            }
        } catch {
            setLoadError("Could not connect to the server");
        } finally {
            setLoading(false);
        }
    }

    // Load the list once, as soon as the page opens
    useEffect(() => {
        loadCategories();
    }, []);

    // The message disappears by itself after 4 seconds
    useEffect(() => {
        if (!notice) return;
        const timer = setTimeout(() => setNotice(null), 4000);
        return () => clearTimeout(timer);
    }, [notice]);

    function openAdd() {
        setEditingId(null);
        setForm(emptyForm);
        setFieldErrors({});
        setShowForm(true);
    }

    function openEdit(category) {
        setEditingId(category.id);
        setForm({ name: category.name, description: category.description || "" });
        setFieldErrors({});
        setShowForm(true);
    }

    function closeForm() {
        setShowForm(false);
        setEditingId(null);
        setFieldErrors({});
    }

    // When Save is pressed: if there is an editingId use PUT (change), otherwise POST (create)
    async function handleSave(e) {
        e.preventDefault();
        setSaving(true);
        setFieldErrors({});

        try {
            const result = editingId
                ? await api(`/api/categories/${editingId}`, { method: "PUT", body: form })
                : await api("/api/categories", { method: "POST", body: form });

            if (!result.success) {
                if (result.status === 422 && result.data) {
                    setFieldErrors(result.data); // each field's error shows under that field
                } else {
                    setNotice({ type: "error", text: result.message });
                }
                return;
            }

            setNotice({ type: "success", text: result.message });
            closeForm();
            loadCategories(); // load the table again so the new data shows up
        } catch {
            setNotice({ type: "error", text: "Could not connect to the server" });
        } finally {
            setSaving(false);
        }
    }

    // When "Delete" is pressed in the dialog
    async function handleDelete() {
        try {
            const result = await api(`/api/categories/${toDelete.id}`, { method: "DELETE" });
            setNotice({ type: result.success ? "success" : "error", text: result.message });
            if (result.success) loadCategories();
        } catch {
            setNotice({ type: "error", text: "Could not connect to the server" });
        } finally {
            setToDelete(null);
        }
    }

    return (
        <main className="p-4 sm:p-6 lg:p-8">
            {/* Top part: the title and the Add button. Phone: stacked. From sm up: side by side */}
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Categories</h1>
                    <p className="text-sm text-slate-600">Organize your products into groups</p>
                </div>
                <button
                    onClick={openAdd}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white sm:w-auto"
                >
                    <Plus size={18} /> Add Category
                </button>
            </div>

            {/* Success or error message */}
            {notice && (
                <div
                    className={`mb-4 rounded-lg px-4 py-3 text-sm ${notice.type === "success" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                        }`}
                >
                    {notice.text}
                </div>
            )}

            {/* Add / Edit form */}
            {showForm && (
                <form onSubmit={handleSave} className="mb-6 rounded-2xl bg-white p-4 shadow-sm sm:p-6">
                    <h2 className="mb-4 text-lg font-bold text-slate-900">
                        {editingId ? "Edit Category" : "New Category"}
                    </h2>

                    {/* One column on a phone, two columns from sm up */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="cat-name" className="mb-1 block text-sm font-semibold text-slate-700">
                                Name
                            </label>
                            <input
                                id="cat-name"
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                className="h-11 w-full rounded-lg border border-slate-300 px-3 text-slate-900"
                            />
                            {fieldErrors.name && <p className="mt-1 text-sm text-red-600">{fieldErrors.name}</p>}
                        </div>

                        <div>
                            <label htmlFor="cat-desc" className="mb-1 block text-sm font-semibold text-slate-700">
                                Description
                            </label>
                            <input
                                id="cat-desc"
                                value={form.description}
                                onChange={(e) => setForm({ ...form, description: e.target.value })}
                                className="h-11 w-full rounded-lg border border-slate-300 px-3 text-slate-900"
                            />
                            {fieldErrors.description && (
                                <p className="mt-1 text-sm text-red-600">{fieldErrors.description}</p>
                            )}
                        </div>
                    </div>

                    <div className="mt-4 flex gap-3">
                        <button
                            type="submit"
                            disabled={saving}
                            className="h-11 flex-1 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white disabled:opacity-60 sm:flex-none"
                        >
                            {saving ? "Saving..." : "Save"}
                        </button>
                        <button
                            type="button"
                            onClick={closeForm}
                            className="h-11 flex-1 rounded-lg border border-slate-300 px-5 text-sm font-semibold text-slate-900 sm:flex-none"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {/* Table: four states, loading / error / empty / data */}
            <div className="rounded-2xl bg-white p-4 shadow-sm sm:p-6">
                {loading ? (
                    <p className="py-8 text-center text-slate-500">Loading...</p>
                ) : loadError ? (
                    <div className="py-8 text-center">
                        <p className="mb-3 text-red-600">{loadError}</p>
                        <button
                            onClick={loadCategories}
                            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-900"
                        >
                            Try again
                        </button>
                    </div>
                ) : categories.length === 0 ? (
                    <p className="py-8 text-center text-slate-500">
                        There are no categories yet. Press &quot;Add Category&quot; above.
                    </p>
                ) : (
                    // overflow-x-auto: if the table is ever wider than the screen, it scrolls inside this box
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 text-slate-600">
                                    <th className="py-3 pr-3 font-semibold">Name</th>
                                    {/* Slug: hidden on a phone. Description: hidden below md (a phone shows it under the name) */}
                                    <th className="hidden py-3 pr-3 font-semibold sm:table-cell">Slug</th>
                                    <th className="hidden py-3 pr-3 font-semibold md:table-cell">Description</th>
                                    <th className="py-3 pr-3 font-semibold">Products</th>
                                    <th className="py-3 text-right font-semibold">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {categories.map((category) => (
                                    <tr key={category.id} className="border-b border-slate-100 text-slate-900">
                                        <td className="py-4 pr-3">
                                            <span className="font-semibold">{category.name}</span>
                                            {/* On a small screen the description moves here, under the name */}
                                            {category.description && (
                                                <span className="mt-0.5 block text-xs text-slate-500 md:hidden">{category.description}</span>
                                            )}
                                        </td>
                                        <td className="hidden py-4 pr-3 text-slate-500 sm:table-cell">{category.slug}</td>
                                        <td className="hidden py-4 pr-3 text-slate-600 md:table-cell">{category.description || "-"}</td>
                                        <td className="py-4 pr-3">{category.products_count}</td>
                                        <td className="py-4">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => openEdit(category)}
                                                    aria-label={`Edit ${category.name}`}
                                                    className="rounded-lg border border-blue-200 p-2.5 text-blue-600 sm:p-2"
                                                >
                                                    <Pencil size={16} />
                                                </button>
                                                <button
                                                    onClick={() => setToDelete(category)}
                                                    aria-label={`Delete ${category.name}`}
                                                    className="rounded-lg border border-red-200 p-2.5 text-red-600 sm:p-2"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Dialog that asks for confirmation before deleting (p-4: keeps a gap from the screen edge on a phone) */}
            {toDelete && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
                    <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-lg sm:p-6">
                        <h2 className="mb-2 text-lg font-bold text-slate-900">Delete this category?</h2>
                        <p className="mb-6 text-sm text-slate-600">
                            &quot;{toDelete.name}&quot; will be removed permanently.
                        </p>
                        {/* Phone: stacked buttons (Delete on top). From sm up: side by side on the right */}
                        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <button
                                onClick={() => setToDelete(null)}
                                className="h-11 rounded-lg border border-slate-300 px-5 text-sm font-semibold text-slate-900"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleDelete}
                                className="h-11 rounded-lg bg-red-600 px-5 text-sm font-semibold text-white"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}