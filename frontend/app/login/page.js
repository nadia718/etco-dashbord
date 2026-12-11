"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const res = await fetch("http://localhost:8000/api/auth/login", {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password }),
            });
            const result = await res.json();

            if (!result.success) {
                setError(result.message);
                return;
            }

            router.push("/");
        } catch {
            setError("Server se rabta nahi ho saka");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="flex min-h-screen w-full items-center justify-center bg-slate-100 p-4">
            <form
                onSubmit={handleSubmit}
                className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-md"
            >
                <h1 className="mb-1 text-2xl font-bold text-slate-900">Login</h1>
                <p className="mb-6 text-sm text-slate-500">
                    Apne account mein sign in karein
                </p>

                <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">
                    Email
                </label>
                <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                    required
                />

                <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">
                    Password
                </label>
                <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                    required
                />

                {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-lg bg-blue-600 py-2 font-semibold text-white disabled:opacity-60"
                >
                    {loading ? "Please wait..." : "Sign in"}
                </button>
            </form>
        </div>
    );
}