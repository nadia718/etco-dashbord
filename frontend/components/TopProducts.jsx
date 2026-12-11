import { Tag, ArrowRight } from "lucide-react";

const products = [
    { name: "LED Moving Head Light", sold: "1,250", width: "73%", color: "bg-blue-600", image: "/products/light.png" },
    { name: "Stage Truss", sold: "980", width: "57%", color: "bg-violet-600", image: "/products/truss.png" },
    { name: "Sound System", sold: "760", width: "40%", color: "bg-emerald-600", image: "/products/sound.png" },
    { name: "LED Screen", sold: "620", width: "27%", color: "bg-orange-500", image: "/products/screen.png" },
];

export default function TopProducts() {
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

            {products.map((product) => (
                <div key={product.name} className="flex items-center gap-3 py-1.5 text-xs">
                    <img src={product.image} alt={product.name} className="h-8 w-12 rounded object-cover" />
                    <span className="flex-1 whitespace-nowrap font-bold">{product.name}</span>                    <span className="w-16 text-slate-500">{product.sold} sold</span>
                    <div className="h-1.5 w-24 rounded-full bg-slate-200">
                        <div className={`h-1.5 rounded-full ${product.color}`} style={{ width: product.width }}></div>
                    </div>
                </div>
            ))}
        </div>
    );
}