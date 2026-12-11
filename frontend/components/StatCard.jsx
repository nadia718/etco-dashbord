export default function StatCard({ title, value, change, icon: Icon, color, bg }) {
    return (
        <div className={`flex h-[112px] items-center gap-5 rounded-xl border border-white bg-linear-to-br px-2 shadow-sm ${bg}`}>
            <div className={`flex h-[90px] w-[90px] shrink-0 items-center justify-center rounded-lg bg-linear-to-br text-white ${color}`}>
                <Icon size={42} />
            </div>
            <div className="flex-1 pr-2">
                <p className="text-2xl font-bold text-slate-900">{value}</p>
                <p className="text-sm text-slate-600">{title}</p>
                <p className="text-right text-xs font-bold text-green-600">↑ {change}</p>
            </div>
        </div>
    );
}