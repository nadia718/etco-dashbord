"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { FaHouse, FaBox, FaTableCellsLarge, FaCartShopping, FaUserGroup, FaChartSimple, FaGear, FaUser, FaArrowRightFromBracket, FaClockRotateLeft } from "react-icons/fa6";
import { api } from "@/lib/api";
import { useUser } from "@/components/UserContext";

// Items with adminOnly: true are only visible to an admin
// Items with pendingBadge: true show the number of pending orders in a red badge
const menu = [
    { name: "Dashboard", href: "/", icon: FaHouse },
    { name: "Products", href: "/products", icon: FaBox },
    { name: "Categories", href: "/categories", icon: FaTableCellsLarge },
    { name: "Orders", href: "/orders", icon: FaCartShopping, pendingBadge: true },
    { name: "Users", href: "/users", icon: FaUserGroup, adminOnly: true },
    { name: "Reports", href: "/reports", icon: FaChartSimple },
    { name: "Activity", href: "/activity", icon: FaClockRotateLeft },
    { name: "Settings", href: "/settings", icon: FaGear },
    { name: "Profile", href: "/profile", icon: FaUser },
];

export default function Sidebar() {
    const pathname = usePathname();
    const router = useRouter();
    const user = useUser();

    // How many orders are still pending (0 until the answer arrives)
    const [pending, setPending] = useState(0);

    // Ask the API for the number, and ask again every time the user opens another page
    useEffect(() => {
        // If the user moves on before the answer arrives, the old answer is ignored
        let cancelled = false;

        api("/api/orders/pending-count")
            .then((result) => {
                if (!cancelled && result.success) setPending(result.data.pending);
            })
            .catch(() => {
                // The badge is only a small extra, so on an error we simply keep the old number
            });

        return () => {
            cancelled = true;
        };
    }, [pathname]);

    // Hide the adminOnly items from staff
    const visibleMenu = menu.filter((item) => !item.adminOnly || user?.role === "admin");

    async function handleLogout() {
        await api("/api/auth/logout", { method: "POST" });
        router.replace("/login");
    }

    return (
        <aside className="w-60 shrink-0 min-h-screen bg-[#1a263a] text-slate-200">
            <img src="/brand/logo.png" alt="ETCO" className="mt-6 mb-8 ml-5 w-40" />

            {visibleMenu.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                const badge = item.pendingBadge ? pending : 0;
                return (
                    <Link key={item.name} href={item.href}
                        className={`flex h-[50px] items-center gap-6 rounded-r-xl px-6 text-sm ${active ? "bg-blue-600 text-white" : "hover:bg-white/10"}`}>
                        <Icon size={20} />
                        <span className="flex-1">{item.name}</span>
                        {badge > 0 && <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs text-white">{badge}</span>}
                    </Link>
                );
            })}
            <button
                onClick={handleLogout}
                className="flex h-[50px] w-full items-center gap-6 rounded-r-xl px-6 text-sm hover:bg-white/10"
            >
                <FaArrowRightFromBracket size={20} />
                <span className="flex-1 text-left">Logout</span>
            </button>

            <div className="mx-[18px] mt-6 h-[232px] overflow-hidden rounded-xl border border-blue-300/20 text-center">
                <img src="/brand/rocket-card.png" alt="" className="w-full" />
                <p className="mt-3 font-bold text-white">Upgrade to Pro</p>
                <p className="mt-1 text-[13px] leading-[17px]">Get more features &amp;<br />better support!</p>
                <button className="mt-3 h-9 w-[124px] rounded-lg bg-blue-600 text-xs font-bold text-white">Upgrade Now</button>
            </div>
        </aside>
    );
}