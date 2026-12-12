"use client";

import { useEffect, useState } from "react";
import { Tag, ArrowRight } from "lucide-react";
import { api } from "@/lib/api";

const images = {
    "LED Moving Head Light": "/products/light.png",
    "Stage Truss": "/products/truss.png",
    "Sound System": "/products/sound.png",
    "LED Screen": "/products/screen.png",
};

const barColors = ["bg-blue-600", "bg-violet-600", "bg-emerald-600", "bg-orange-500"];

export default function TopProducts() {
    const [products, setProducts] = useState(null);

    useEffect(() => {
        api("/api/dashboard/top-products")
            .then((result) => setProducts(result.success ? result.data : []))
            .catch(() => setProducts([]));
    }, []);

    const maxSold = products ? Math.max(...products.map((p) => Number(p.sold)), 1) : 1;

    return (
        <div className="rounded-xl border border-slate-200/70 bg-white/80 p-5 text-slate-900 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-bold">
                    <Tag size={20} fill="currentColor" className="text-blue-600" />
                    <span>Top Products</span>
                </h2>
                <span className="flex items-center gap-1 text-sm font-semibold text-blue-600">
                    View All <ArrowRight size={16} />
                </span>
            </div>

            {products === null && <p className="py-6 text-sm text-slate-500">Loading...</p>}

            {products && products.map((product, index) => (
                <div key={product.id} className="flex items-center gap-3 py-1.5 text-xs">
                    <img src={images[product.name] || "/products/light.png"} alt={product.name} className="h-8 w-12 rounded object-cover" />
                    <span className="flex-1 whitespace-nowrap font-bold">{product.name}</span>
                    <span className="w-16 text-slate-500">{Number(product.sold).toLocaleString()} sold</span>
                    <div className="h-1.5 w-24 rounded-full bg-slate-200">
                        <div
                            className={`h-1.5 rounded-full ${barColors[index % barColors.length]}`}
                            style={{ width: `${(Number(product.sold) / maxSold) * 100}%` }}
                        ></div>
                    </div>
                </div>
            ))}
        </div>
    );
}