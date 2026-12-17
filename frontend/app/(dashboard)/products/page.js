"use client";

import { useEffect, useState } from "react";
import { Search, Plus, Pencil, Trash2 } from "lucide-react";
import { api } from "@/lib/api";

const emptyForm = { name: "", sku: "", category_id: "", price: "", stock: "0", status: "active" };

const statusColors = {
    active: "bg-green-100 text-green-600",
    inactive: "bg-slate-200 text-slate-600",
};

function Field({ label, error, children }) {
    return (
        <label className="block text-sm">
            <span className="mb-1 block font-semibold text-slate-700">{label}</span>
            {children}
            {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
        </label>
    );
}

const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-500";

export default function ProductsPage() {
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(false);
    const [reload, setReload] = useState(0);

    const [categories, setCategories] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null); // null = new product, number = editing
    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState({});
    const [formMessage, setFormMessage] = useState("");
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState("");

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteError, setDeleteError] = useState("");
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            api(`/api/products?search=${encodeURIComponent(search)}&page=${page}`)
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
    }, [search, page, reload]);

    useEffect(() => {
        api("/api/categories")
            .then((data) => setCategories(data.success ? data.data : []))
            .catch(() => setCategories([]));
    }, []);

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

    // When "Add Product" is pressed: an empty form
    function openAdd() {
        setEditingId(null);
        setForm(emptyForm);
        setErrors({});
        setFormMessage("");
        setShowForm(true);
    }

    // When "Edit" is pressed: fill the form with that row's information
    function openEdit(product) {
        setEditingId(product.id);
        setForm({
            name: product.name,
            sku: product.sku,
            category_id: String(product.category_id),
            price: product.price,
            stock: String(product.stock),
            status: product.status,
        });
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
            const data = await api(editing ? `/api/products/${editingId}` : "/api/products", {
                method: editing ? "PUT" : "POST",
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
            if (!editing) {
                setSearch("");
                setPage(1);
            }
            setReload((n) => n + 1);
            showNotice(editing ? "Product updated" : "Product created");
        } catch {
            setFormMessage("Could not connect to the server");
        } finally {
            setSaving(false);
        }
    }

    async function confirmDelete() {
        setDeleting(true);
        setDeleteError("");

        try {
            const data = await api(`/api/products/${deleteTarget.id}`, { method: "DELETE" });

            if (!data.success) {
                setDeleteError(data.message);
                return;
            }

            setDeleteTarget(null);
            setReload((n) => n + 1);
            showNotice("Product deleted");
        } catch {
            setDeleteError("Could not connect to the server");
        } finally {
            setDeleting(false);
        }
    }

    return (
        <main className="p-4 text-slate-900 sm:p-6 lg:p-8">
            {/* Top part: on a phone or tablet the title is above, and the search and button are below it */}
            <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <h1 className="text-2xl font-bold sm:text-3xl">Products</h1>
                    <p className="text-sm text-slate-600">View all your products here.</p>
                </div>

                <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto">
                    <label className="flex h-11 w-full items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 sm:flex-1 lg:w-80 lg:flex-none">
                        <Search size={18} className="shrink-0 text-slate-500" />
                        <input
                            value={search}
                            onChange={handleSearch}
                            placeholder="Search by name or SKU"
                            className="w-full bg-transparent text-sm outline-none"
                        />
                    </label>
                    <button
                        onClick={openAdd}
                        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white sm:w-auto"
                    >
                        <Plus size={18} /> Add Product
                    </button>
                </div>
            </div>

            {notice && <p className="mb-4 rounded-lg bg-green-100 px-4 py-2 text-sm font-semibold text-green-700">{notice}</p>}

            {showForm && (
                <form onSubmit={handleSubmit} className="mb-6 rounded-xl border border-slate-200/70 bg-white p-4 shadow-sm sm:p-5">
                    <h2 className="mb-4 text-lg font-bold">{editingId ? "Edit Product" : "New Product"}</h2>

                    {/* 1 column on a phone, 2 on a tablet, 3 on a laptop */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <Field label="Name" error={errors.name}>
                            <input name="name" value={form.name} onChange={updateField} className={inputClass} />
                        </Field>
                        <Field label="SKU" error={errors.sku}>
                            <input name="sku" value={form.sku} onChange={updateField} className={inputClass} />
                        </Field>
                        <Field label="Category" error={errors.category_id}>
                            <select name="category_id" value={form.category_id} onChange={updateField} className={inputClass}>
                                <option value="">Choose...</option>
                                {categories.map((c) => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Price ($)" error={errors.price}>
                            <input name="price" type="number" step="0.01" value={form.price} onChange={updateField} className={inputClass} />
                        </Field>
                        <Field label="Stock" error={errors.stock}>
                            <input name="stock" type="number" value={form.stock} onChange={updateField} className={inputClass} />
                        </Field>
                        <Field label="Status" error={errors.status}>
                            <select name="status" value={form.status} onChange={updateField} className={inputClass}>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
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
                {error && <p className="py-6 text-sm text-red-600">Could not load the data. Check the server or your login.</p>}
                {!error && !result && <p className="py-6 text-sm text-slate-500">Loading...</p>}

                {result && result.items.length === 0 && (
                    <p className="py-6 text-sm text-slate-500">No products found.</p>
                )}

                {result && result.items.length > 0 && (
                    // overflow-x-auto: on a small screen only the table scrolls sideways, not the whole page
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[720px] text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 text-slate-500">
                                    <th className="py-3 font-semibold">Name</th>
                                    <th className="py-3 font-semibold">SKU</th>
                                    <th className="py-3 font-semibold">Category</th>
                                    <th className="py-3 font-semibold">Price</th>
                                    <th className="py-3 font-semibold">Stock</th>
                                    <th className="py-3 font-semibold">Status</th>
                                    <th className="py-3 text-right font-semibold">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {result.items.map((product) => (
                                    <tr key={product.id} className="border-b border-slate-100">
                                        <td className="py-3 font-semibold">{product.name}</td>
                                        <td className="py-3 text-slate-500">{product.sku}</td>
                                        <td className="py-3">{product.category}</td>
                                        <td className="py-3">${Number(product.price).toLocaleString()}</td>
                                        <td className="py-3">{product.stock}</td>
                                        <td className="py-3">
                                            <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusColors[product.status]}`}>
                                                {product.status}
                                            </span>
                                        </td>
                                        <td className="py-3">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => openEdit(product)}
                                                    aria-label={`Edit ${product.name}`}
                                                    className="rounded-lg border border-slate-200 p-2 text-blue-600 hover:bg-blue-50"
                                                >
                                                    <Pencil size={16} />
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        setDeleteError("");
                                                        setDeleteTarget(product);
                                                    }}
                                                    aria-label={`Delete ${product.name}`}
                                                    className="rounded-lg border border-slate-200 p-2 text-red-600 hover:bg-red-50"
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

                {result && result.pages > 1 && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                        <span className="text-slate-500">
                            Page {result.page} of {result.pages} ({result.total} products)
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

            {deleteTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
                        <h3 className="text-lg font-bold">Delete this product?</h3>
                        <p className="mt-2 text-sm text-slate-600">
                            &quot;{deleteTarget.name}&quot; will be removed permanently.
                        </p>
                        {deleteError && <p className="mt-3 text-sm text-red-600">{deleteError}</p>}
                        <div className="mt-5 flex justify-end gap-3">
                            <button
                                onClick={() => setDeleteTarget(null)}
                                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmDelete}
                                disabled={deleting}
                                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                            >
                                {deleting ? "Please wait..." : "Delete"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}