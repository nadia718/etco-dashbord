"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Menu, User, Settings, LogOut } from "lucide-react";
import { useUser } from "@/components/UserContext";
import { api } from "@/lib/api";
import GlobalSearch from "@/components/GlobalSearch";
import NotificationBell from "@/components/NotificationBell";

// onMenuClick: opens the mobile menu (the hamburger button is only visible below the lg size)
export default function Topbar({ onMenuClick = () => { } }) {
    const router = useRouter();
    // The Topbar does not ask the server itself, it takes the user that AuthGuard already saved
    const user = useUser();

    const boxRef = useRef(null);
    const [menuOpen, setMenuOpen] = useState(false);

    // Close the profile menu when the user clicks outside it, or presses Escape
    useEffect(() => {
        function onClick(e) {
            if (boxRef.current && !boxRef.current.contains(e.target)) setMenuOpen(false);
        }
        function onKey(e) {
            if (e.key === "Escape") setMenuOpen(false);
        }
        document.addEventListener("mousedown", onClick);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onClick);
            document.removeEventListener("keydown", onKey);
        };
    }, []);

    function go(href) {
        setMenuOpen(false);
        router.push(href);
    }

    async function handleLogout() {
        setMenuOpen(false);
        try {
            await api("/api/auth/logout", { method: "POST" });
        } finally {
            router.replace("/login");
        }
    }

    const itemClass = "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-slate-900 hover:bg-slate-100";

    return (
        <header className="flex h-16 items-center gap-2 border-b border-slate-200 bg-white px-3 sm:h-[84px] sm:gap-3 sm:px-8">
            <button
                onClick={onMenuClick}
                aria-label="Open menu"
                aria-controls="main-menu"
                className="shrink-0 rounded-lg p-2 text-slate-900 hover:bg-slate-100 lg:hidden"
            >
                <Menu size={24} />
            </button>

            {/* flex-1 min-w-0: the search box takes the free space and can shrink on a small screen */}
            <div className="min-w-0 flex-1">
                <GlobalSearch />
            </div>

            <div className="flex shrink-0 items-center text-slate-900">
                <div className="border-r border-slate-200 pr-2 sm:pr-6">
                    <NotificationBell />
                </div>

                {/* Profile menu: the photo, the name and the arrow are one button */}
                <div ref={boxRef} className="relative ml-2 sm:ml-6">
                    <button
                        onClick={() => setMenuOpen(!menuOpen)}
                        aria-label="Profile menu"
                        aria-expanded={menuOpen}
                        className="flex items-center rounded-lg p-1 hover:bg-slate-100"
                    >
                        <img src="/users/admin.png" alt="" className="h-10 w-10 shrink-0 rounded-full sm:h-12 sm:w-12" />

                        {/* The name and the role need room, so they only show from the sm size up */}
                        <span className="ml-3 hidden text-left sm:block">
                            <span className="block max-w-[140px] truncate font-semibold">{user ? user.name : "..."}</span>
                            <span className="block text-xs capitalize text-slate-500">{user ? user.role : ""}</span>
                        </span>

                        <ChevronDown
                            size={18}
                            className={`ml-2 hidden transition-transform sm:block ${menuOpen ? "rotate-180" : ""}`}
                        />
                    </button>

                    {menuOpen && (
                        <div className="absolute right-0 top-14 z-50 w-52 rounded-xl border border-slate-200 bg-white p-2 shadow-lg sm:top-16">
                            {/* On a phone the name is hidden in the bar, so it is shown here */}
                            <div className="mb-1 border-b border-slate-100 px-3 pb-2 pt-1 sm:hidden">
                                <p className="truncate text-sm font-semibold">{user ? user.name : "..."}</p>
                                <p className="text-xs capitalize text-slate-500">{user ? user.role : ""}</p>
                            </div>

                            <button onClick={() => go("/profile")} className={itemClass}>
                                <User size={16} /> Profile
                            </button>
                            <button onClick={() => go("/settings")} className={itemClass}>
                                <Settings size={16} /> Settings
                            </button>
                            <button onClick={handleLogout} className={`${itemClass} text-red-600`}>
                                <LogOut size={16} /> Logout
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}