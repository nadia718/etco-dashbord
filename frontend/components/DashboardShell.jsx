"use client";

import { useCallback, useState } from "react";
import Sidebar from "@/components/Sidebar";
import Topbar from "@/components/Topbar";

// The frame of every dashboard page: the sidebar on the left, the top bar and the page on the right.
// It holds one piece of state: is the mobile menu open? The Topbar (hamburger button)
// opens it, and the Sidebar (backdrop, Escape key, links) closes it.
export default function DashboardShell({ children }) {
    const [menuOpen, setMenuOpen] = useState(false);

    // useCallback keeps the same function between renders, so the Sidebar's effects do not restart every time
    const closeMenu = useCallback(() => setMenuOpen(false), []);

    return (
        <div className="flex">
            <Sidebar open={menuOpen} onClose={closeMenu} />

            {/* min-w-0: lets this column shrink, so a wide table scrolls inside itself and does not stretch the whole page */}
            <div className="min-h-screen min-w-0 flex-1 bg-slate-100">
                <Topbar onMenuClick={() => setMenuOpen(true)} />
                {children}
            </div>
        </div>
    );
}
