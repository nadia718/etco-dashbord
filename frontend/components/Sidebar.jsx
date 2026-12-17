"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { X } from "lucide-react";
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
    { name: "Activity", href: "/activity", icon: FaClockRotateLeft, adminOnly: true },
    { name: "Settings", href: "/settings", icon: FaGear },
    { name: "Profile", href: "/profile", icon: FaUser },
];

// open: is the mobile menu open?   onClose: closes it (does nothing visible on a large screen)
export default function Sidebar({ open = false, onClose = () => { } }) {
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

    // While the mobile menu is open:
    //  - the Escape key closes it
    //  - the page behind it cannot scroll
    //  - if the screen becomes large (a tablet is rotated), it closes by itself
    useEffect(() => {
        if (!open) return;

        function onKey(e) {
            if (e.key === "Escape") onClose();
        }
        const large = window.matchMedia("(min-width: 1024px)");

        document.addEventListener("keydown", onKey);
        large.addEventListener("change", onClose);
        document.body.style.overflow = "hidden";

        return () => {
            document.removeEventListener("keydown", onKey);
            large.removeEventListener("change", onClose);
            document.body.style.overflow = "";
        };
    }, [open, onClose]);

    // Hide the adminOnly items from staff
    const visibleMenu = menu.filter((item) => !item.adminOnly || user?.role === "admin");

    async function handleLogout() {
        onClose();
        try {
            await api("/api/auth/logout", { method: "POST" });
        } finally {
            // Even if the request fails, go to the login page (AuthGuard will check again)
            router.replace("/login");
        }
    }

    return (
        <>
            {/* Dark layer behind the open menu (phones and tablets only). Pressing it closes the menu */}
            {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={onClose} aria-hidden="true" />}

            {/*
              Phones and tablets: a fixed panel that slides in from the left.
              When it is closed it is "invisible", so the Tab key cannot reach the hidden links.
              Large screens (lg): a sidebar next to the page that stays in place while the page scrolls.
            */}
            <aside
                id="main-menu"
                className={`fixed inset-y-0 left-0 z-40 w-60 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden bg-[#1a263a] text-slate-200 transition-[transform,visibility] duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 lg:visible ${open ? "translate-x-0" : "invisible -translate-x-full"}`}
            >
                <div className="flex items-center justify-between pr-4">
                    <img src="/brand/logo.png" alt="ETCO" className="mt-6 mb-8 ml-5 w-40" />
                    <button
                        onClick={onClose}
                        aria-label="Close menu"
                        className="rounded-lg p-2 text-slate-200 hover:bg-white/10 lg:hidden"
                    >
                        <X size={22} />
                    </button>
                </div>

                <nav aria-label="Main menu">
                    {visibleMenu.map((item) => {
                        const Icon = item.icon;
                        const active = pathname === item.href;
                        const badge = item.pendingBadge ? pending : 0;
                        return (
                            <Link
                                key={item.name}
                                href={item.href}
                                onClick={onClose}
                                aria-current={active ? "page" : undefined}
                                className={`flex h-[50px] items-center gap-6 rounded-r-xl px-6 text-sm ${active ? "bg-blue-600 text-white" : "hover:bg-white/10"}`}
                            >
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
                </nav>

                <div className="mx-[18px] mb-6 mt-6 h-[232px] overflow-hidden rounded-xl border border-blue-300/20 text-center">
                    <img src="/brand/rocket-card.png" alt="" className="w-full" />
                    <p className="mt-3 font-bold text-white">Upgrade to Pro</p>
                    <p className="mt-1 text-[13px] leading-[17px]">Get more features &amp;<br />better support!</p>
                    <button className="mt-3 h-9 w-[124px] rounded-lg bg-blue-600 text-xs font-bold text-white">Upgrade Now</button>
                </div>
            </aside>
        </>
    );
}