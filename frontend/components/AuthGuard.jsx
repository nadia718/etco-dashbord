"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { UserContext } from "@/components/UserContext";

export default function AuthGuard({ children }) {
    const router = useRouter();
    const [user, setUser] = useState(null); // null = still checking

    useEffect(() => {
        api("/api/auth/me")
            .then((result) => {
                if (result.success) {
                    setUser(result.data);
                } else {
                    router.replace("/login");
                }
            })
            .catch(() => router.replace("/login"));
    }, [router]);

    // Do not show the dashboard until the server confirms the login
    if (!user) {
        return <div className="p-8 text-slate-600">Loading...</div>;
    }

    // Confirmed: put the user (and setUser, which changes it) into the "shared box"
    return <UserContext.Provider value={{ user, setUser }}>{children}</UserContext.Provider>;
}