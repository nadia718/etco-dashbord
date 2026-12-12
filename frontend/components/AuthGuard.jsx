"use client";
import { api } from "@/lib/api";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AuthGuard({ children }) {
    const router = useRouter();
    const [checked, setChecked] = useState(false);

    useEffect(() => {
        api("/api/auth/me")
            .then((result) => {
                if (result.success) {
                    setChecked(true);
                } else {
                    router.replace("/login");
                }
            })
            .catch(() => router.replace("/login"));
    }, [router]);

    if (!checked) {
        return <div className="p-8 text-slate-600">Loading...</div>;
    }

    return children;
}