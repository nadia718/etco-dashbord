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
    const [editingId, setEditingId] = useState(null); // null = naya product, number = edit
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

    // "Add Product" dabane par: khali form
    function openAdd() {
        setEditingId(null);
        setForm(emptyForm);
        setErrors({});
        setFormMessage("");
        setShowForm(true);
    }

    // "Edit" dabane par: us row ki maloomat form mein bhar do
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
            showNotice(editing ? "Product update ho gaya" : "Product ban gaya");
        } catch {
            setFormMessage("Server se rabta nahi ho saka");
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
            showNotice("Product delete ho gaya");
        } catch {
            setDeleteError("Server se rabta nahi ho saka");
        } finally {
            setDeleting(false);
        }
    }

    return (
        <main className="p-8 text-slate-900">
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Products</h1>
                    <p className="text-sm text-slate-600">Apne saare products yahan dekhein.</p>
                </div>

                <div className="flex items-center gap-3">
                    <label className="flex h-11 w-80 items-center gap-3 rounded-lg border border-slate-200 bg-white px-4">
                        <Search size={18} className="text-slate-500" />
                        <input
                            value={search}
                            onChange={handleSearch}
                            placeholder="Name ya SKU se search karein"
                            className="w-full bg-transparent text-sm outline-none"
                        />
                    </label>
                    <button
                        onClick={openAdd}
                        className="flex h-11 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white"
                    >
                        <Plus size={18} /> Add Product
                    </button>
                </div>
            </div>

            {notice && <p className="mb-4 rounded-lg bg-green-100 px-4 py-2 text-sm font-semibold text-green-700">{notice}</p>}

            {showForm && (
                <form onSubmit={handleSubmit} className="mb-6 rounded-xl border border-slate-200/70 bg-white p-5 shadow-sm">
                    <h2 className="mb-4 text-lg font-bold">{editingId ? "Product Edit Karein" : "Naya Product"}</h2>

                    <div className="grid grid-cols-3 gap-4">
                        <Field label="Name" error={errors.name}>
                            <input name="name" value={form.name} onChange={updateField} className={inputClass} />
                        </Field>
                        <Field label="SKU" error={errors.sku}>
                            <input name="sku" value={form.sku} onChange={updateField} className={inputClass} />
                        </Field>
                        <Field label="Category" error={errors.category_id}>
                            <select name="category_id" value={form.category_id} onChange={updateField} className={inputClass}>
                                <option value="">Chunein...</option>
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

            <div className="rounded-xl border border-slate-200/70 bg-white/80 p-5 shadow-sm">
                {error && <p className="py-6 text-sm text-red-600">Data nahi aa saka. Server ya login check karein.</p>}
                {!error && !result && <p className="py-6 text-sm text-slate-500">Loading...</p>}

                {result && result.items.length === 0 && (
                    <p className="py-6 text-sm text-slate-500">Koi product nahi mila.</p>
                )}

                {result && result.items.length > 0 && (
                    <table className="w-full text-left text-sm">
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
                                                aria-label={`${product.name} edit karein`}
                                                className="rounded-lg border border-slate-200 p-2 text-blue-600 hover:bg-blue-50"
                                            >
                                                <Pencil size={16} />
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setDeleteError("");
                                                    setDeleteTarget(product);
                                                }}
                                                aria-label={`${product.name} delete karein`}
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
                )}

                {result && result.pages > 1 && (
                    <div className="mt-4 flex items-center justify-between text-sm">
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
                        <h3 className="text-lg font-bold">Product delete karein?</h3>
                        <p className="mt-2 text-sm text-slate-600">
                            &quot;{deleteTarget.name}&quot; hamesha ke liye hat jayega.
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