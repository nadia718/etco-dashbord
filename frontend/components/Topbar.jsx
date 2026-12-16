"use client";

import { ChevronDown, Menu } from "lucide-react";
import { useUser } from "@/components/UserContext";
import GlobalSearch from "@/components/GlobalSearch";
import NotificationBell from "@/components/NotificationBell";

// onMenuClick: opens the mobile menu (the hamburger button is only visible below the lg size)
export default function Topbar({ onMenuClick = () => { } }) {
    // The Topbar does not ask the server itself, it takes the user that AuthGuard already saved
    const user = useUser();

    return (
        <header className="flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:h-[84px] sm:px-8">
            <button
                onClick={onMenuClick}
                aria-label="Open menu"
                aria-controls="main-menu"
                className="rounded-lg p-2 text-slate-900 hover:bg-slate-100 lg:hidden"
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

                <img src="/users/admin.png" alt="Profile" className="ml-3 h-10 w-10 rounded-full sm:ml-6 sm:h-12 sm:w-12" />

                {/* The name and the role need room, so they only show from the sm size up */}
                <div className="ml-3 hidden sm:block">
                    <p className="font-semibold">{user ? user.name : "..."}</p>
                    <p className="text-xs capitalize text-slate-500">{user ? user.role : ""}</p>
                </div>

                <ChevronDown size={18} className="ml-4 hidden sm:block" />
            </div>
        </header>
    );
}