export default function StatCard({ title, value, growth, icon: Icon, color, bg }) {
    // growth is a number (percent change) or null when there is nothing to compare with
    const hasGrowth = typeof growth === "number";
    const isUp = hasGrowth && growth >= 0;

    return (
        <div className={`flex min-h-[96px] items-center gap-3 rounded-xl border border-white bg-linear-to-br px-2 py-2 shadow-sm sm:min-h-[112px] sm:gap-5 ${bg}`}>
            <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-linear-to-br text-white sm:h-[90px] sm:w-[90px] ${color}`}>
                <Icon className="h-7 w-7 sm:h-[42px] sm:w-[42px]" />
            </div>
            <div className="min-w-0 flex-1 pr-2">
                <p className="truncate text-xl font-bold text-slate-900 sm:text-2xl" title={String(value)}>{value}</p>
                <p className="truncate text-xs text-slate-600 sm:text-sm">{title}</p>
                {hasGrowth ? (
                    <p className={`whitespace-nowrap text-right text-xs font-bold ${isUp ? "text-green-600" : "text-red-600"}`}>
                        {isUp ? "↑" : "↓"} {Math.abs(growth)}%
                    </p>
                ) : (
                    <p className="text-right text-xs font-bold text-slate-400">-</p>
                )}
            </div>
        </div>
    );
}