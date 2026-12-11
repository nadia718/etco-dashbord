"use client";

import { useEffect, useState } from "react";
import { Search, Bell, ChevronDown } from "lucide-react";

export default function Topbar() {
    const [user, setUser] = useState(null);

    useEffect(() => {
        fetch("http://localhost:8000/api/auth/me", { credentials: "include" })
            .then((res) => res.json())
            .then((result) => {
                if (result.success) setUser(result.data);
            });
    }, []);

    return (
        <header className="flex h-[84px] items-center justify-between border-b border-slate-200 bg-white px-8">
            <div className="flex h-12 w-[490px] items-center gap-4 rounded-lg bg-indigo-50 px-5">
                <Search size={20} className="text-slate-500" />
                <input type="text" placeholder="Search anything..." className="w-full bg-transparent text-slate-900 outline-none" />
            </div>

            <div className="flex items-center text-slate-900">
                <div className="relative border-r border-slate-200 pr-8">
                    <Bell size={24} className="text-slate-600" />
                    <span className="absolute -top-3 right-6 rounded-full bg-red-500 px-1.5 text-xs text-white">3</span>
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