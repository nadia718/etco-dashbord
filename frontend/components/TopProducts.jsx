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
        <div className="min-w-0 rounded-xl border border-slate-200/70 bg-white/80 p-4 text-slate-900 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-bold">
                    <Tag size={20} fill="currentColor" className="text-blue-600" />
                    <span>Top Products</span>
                </h2>
                <span className="flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold text-blue-600">
                    View All <ArrowRight size={16} />
                </span>
            </div>

            {products === null && <p className="py-6 text-sm text-slate-500">Loading...</p>}
            {products && products.length === 0 && <p className="py-6 text-sm text-slate-500">No products yet</p>}

            {products && products.map((product, index) => (
                <div key={product.id} className="flex items-center gap-2 py-1.5 text-xs sm:gap-3">
                    <img
                        src={images[product.name] || "/products/light.png"}
                        alt={product.name}
                        className="h-8 w-12 shrink-0 rounded object-cover"
                    />
                    <span className="min-w-0 flex-1 truncate font-bold" title={product.name}>
                        {product.name}
                    </span>
                    <span className="shrink-0 whitespace-nowrap text-slate-500 sm:w-16">
                        {Number(product.sold).toLocaleString()} sold
                    </span>
                    <div className="h-1.5 w-16 shrink-0 rounded-full bg-slate-200 sm:w-24">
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