"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AuthGuard({ children }) {
    const router = useRouter();
    const [checked, setChecked] = useState(false);

    useEffect(() => {
        fetch("http://localhost:8000/api/auth/me", { credentials: "include" })
            .then((res) => {
                if (res.status === 401) {
                    router.replace("/login");
                } else {
                    setChecked(true);
                }
            })
            .catch(() => router.replace("/login"));
    }, [router]);

    if (!checked) {
        return <div className="p-8 text-slate-600">Loading...</div>;
    }

    return children;
}