"use client";

import { ChevronDown } from "lucide-react";
import { useUser } from "@/components/UserContext";
import GlobalSearch from "@/components/GlobalSearch";
import NotificationBell from "@/components/NotificationBell";

export default function Topbar() {
    // Topbar khud server se nahi poochta, AuthGuard ka rakha hua user le leta hai
    const user = useUser();

    return (
        <header className="flex h-[84px] items-center justify-between border-b border-slate-200 bg-white px-8">
            <GlobalSearch />

            <div className="flex items-center text-slate-900">
                <div className="border-r border-slate-200 pr-6">
                    <NotificationBell />
                </div>

                <img src="/users/admin.png" alt="Profile" className="ml-6 h-12 w-12 rounded-full" />

                <div className="ml-3">
                    <p className="font-semibold">{user ? user.name : "..."}</p>
                    <p className="text-xs capitalize text-slate-500">{user ? user.role : ""}</p>
                </div>

                <ChevronDown size={18} className="ml-4" />
            </div>
        </header>
    );
}