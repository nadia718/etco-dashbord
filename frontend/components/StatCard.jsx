export default function StatCard({ title, value, growth, icon: Icon, color, bg }) {
    // growth is a number (percent change) or null when there is nothing to compare with
    const hasGrowth = typeof growth === "number";
    const isUp = hasGrowth && growth >= 0;

    return (
        <div className={`flex h-[112px] items-center gap-5 rounded-xl border border-white bg-linear-to-br px-2 shadow-sm ${bg}`}>
            <div className={`flex h-[90px] w-[90px] shrink-0 items-center justify-center rounded-lg bg-linear-to-br text-white ${color}`}>
                <Icon size={42} />
            </div>
            <div className="flex-1 pr-2">
                <p className="text-2xl font-bold text-slate-900">{value}</p>
                <p className="text-sm text-slate-600">{title}</p>
                {hasGrowth ? (
                    <p className={`text-right text-xs font-bold ${isUp ? "text-green-600" : "text-red-600"}`}>
                        {isUp ? "↑" : "↓"} {Math.abs(growth)}%
                    </p>
                ) : (
                    <p className="text-right text-xs font-bold text-slate-400">-</p>
                )}
            </div>
        </div>
    );
}