"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { api } from "@/lib/api";

export default function GlobalSearch() {
    const router = useRouter();
    const boxRef = useRef(null);
    const [text, setText] = useState("");
    const [results, setResults] = useState(null);
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    // Wait 300ms after the last key press, then ask the server (so we do not call it on every letter)
    useEffect(() => {
        const q = text.trim();
        if (q.length < 2) {
            setResults(null);
            return;
        }
        let cancelled = false;
        setLoading(true);
        const timer = setTimeout(() => {
            api(`/api/search?q=${encodeURIComponent(q)}`)
                .then((result) => {
                    if (!cancelled && result.success) setResults(result.data);
                })
                .catch(() => { })
                .finally(() => {
                    if (!cancelled) setLoading(false);
                });
        }, 300);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [text]);

    // Close the box when the user clicks or touches anywhere outside it
    useEffect(() => {
        function onClick(e) {
            if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
        }
        document.addEventListener("mousedown", onClick);
        document.addEventListener("touchstart", onClick);
        return () => {
            document.removeEventListener("mousedown", onClick);
            document.removeEventListener("touchstart", onClick);
        };
    }, []);

    function go(href) {
        setOpen(false);
        setText("");
        setResults(null);
        router.push(href);
    }

    // Each group: title, and its rows as { key, label, sub, href }
    const groups = results
        ? [
            { title: "Products", rows: results.products.map((p) => ({ key: p.id, label: p.name, sub: p.sku, href: `/products?search=${encodeURIComponent(p.sku)}` })) },
            { title: "Orders", rows: results.orders.map((o) => ({ key: o.id, label: o.order_number, sub: o.customer_name, href: `/orders?search=${encodeURIComponent(o.order_number)}` })) },
            { title: "Categories", rows: results.categories.map((c) => ({ key: c.id, label: c.name, sub: "", href: "/categories" })) },
            { title: "Users", rows: results.users.map((u) => ({ key: u.id, label: u.name, sub: u.email, href: `/users?search=${encodeURIComponent(u.email)}` })) },
        ].filter((g) => g.rows.length > 0)
        : [];

    return (
        // w-full max-w-[490px]: as wide as the space allows, but never wider than 490px
        <div ref={boxRef} className="relative w-full max-w-[490px]">
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
            {/* text-base on a phone: a font smaller than 16px makes iPhones zoom the page when the box is tapped */}
            <input
                value={text}
                onChange={(e) => { setText(e.target.value); setOpen(true); }}
                onFocus={() => setOpen(true)}
                onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
                placeholder="Search anything..."
                aria-label="Search"
                className="h-11 w-full rounded-lg bg-indigo-50 pl-11 pr-4 text-base text-slate-900 outline-none placeholder:text-slate-500 sm:h-12 sm:text-sm"
            />

            {open && text.trim().length >= 2 && (
                // top-full mt-2: the list always starts just under the box, whatever the box height is
                <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-lg sm:max-h-96">
                    {loading && !results && <p className="p-3 text-sm text-slate-500">Searching...</p>}
                    {results && groups.length === 0 && <p className="p-3 text-sm text-slate-500">Nothing found</p>}

                    {groups.map((group) => (
                        <div key={group.title} className="mb-1">
                            <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase text-slate-400">{group.title}</p>
                            {group.rows.map((row) => (
                                <button
                                    key={row.key}
                                    onClick={() => go(row.href)}
                                    className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100"
                                >
                                    {/* min-w-0 + truncate: a long name or email is cut with "..." and does not push the list wider */}
                                    <span className="min-w-0 truncate font-semibold text-slate-900">{row.label}</span>
                                    <span className="min-w-0 max-w-[50%] shrink-0 truncate text-xs text-slate-500">{row.sub}</span>
                                </button>
                            ))}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}