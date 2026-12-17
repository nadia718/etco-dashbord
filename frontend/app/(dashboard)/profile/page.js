"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useUser, useSetUser } from "@/components/UserContext";
import PasswordInput from "@/components/PasswordInput";

// Empty password form: this is also used to clear the form after a successful change
const emptyPasswordForm = { current_password: "", new_password: "", confirm_password: "" };

export default function ProfilePage() {
    const user = useUser();       // the logged-in user (id, name, email, role)
    const setUser = useSetUser(); // changes the user in the shared box, so the Topbar updates too

    // --- Name form ---
    // AuthGuard only shows this page after the user is known, so we can start with the real name.
    // (No useEffect is needed to copy it into the box.)
    const [name, setName] = useState(user ? user.name : "");
    const [nameErrors, setNameErrors] = useState({}); // like { name: "Name is required" }
    const [savingName, setSavingName] = useState(false);

    // --- Password form ---
    const [passwordForm, setPasswordForm] = useState(emptyPasswordForm);
    const [passwordErrors, setPasswordErrors] = useState({});
    const [savingPassword, setSavingPassword] = useState(false);

    // --- Message shown at the top (shared by both forms) ---
    const [notice, setNotice] = useState(null); // { type: "success" | "error", text: "..." }

    // The message disappears by itself after 4 seconds
    useEffect(() => {
        if (!notice) return;
        const timer = setTimeout(() => setNotice(null), 4000);
        return () => clearTimeout(timer);
    }, [notice]);

    async function handleSaveName(e) {
        e.preventDefault();
        setSavingName(true);
        setNameErrors({});

        try {
            const result = await api("/api/profile", { method: "PATCH", body: { name } });

            if (!result.success) {
                if (result.status === 422 && result.data) {
                    setNameErrors(result.data); // the error shows under the field
                } else {
                    setNotice({ type: "error", text: result.message });
                }
                return;
            }

            // Update the shared user, so the new name shows in the Topbar at once
            setUser({ ...user, name: result.data.name });
            setNotice({ type: "success", text: result.message });
        } catch {
            setNotice({ type: "error", text: "Could not connect to the server" });
        } finally {
            setSavingName(false);
        }
    }

    async function handleChangePassword(e) {
        e.preventDefault();
        setSavingPassword(true);
        setPasswordErrors({});

        try {
            const result = await api("/api/profile/password", { method: "POST", body: passwordForm });

            if (!result.success) {
                if (result.status === 422 && result.data) {
                    setPasswordErrors(result.data); // each field's error shows under that field
                } else {
                    setNotice({ type: "error", text: result.message });
                }
                return;
            }

            // Clear the three boxes, so the passwords do not stay on the screen
            setPasswordForm(emptyPasswordForm);
            setNotice({ type: "success", text: result.message });
        } catch {
            setNotice({ type: "error", text: "Could not connect to the server" });
        } finally {
            setSavingPassword(false);
        }
    }

    if (!user) {
        return <main className="p-4 text-slate-500 sm:p-6 lg:p-8">Loading...</main>;
    }

    return (
        <main className="p-4 sm:p-6 lg:p-8">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Profile</h1>
                <p className="text-sm text-slate-600">Manage your own account</p>
            </div>

            {/* Success or error message */}
            {notice && (
                <div
                    className={`mb-4 max-w-2xl rounded-lg px-4 py-3 text-sm ${notice.type === "success" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                        }`}
                >
                    {notice.text}
                </div>
            )}

            {/* Name form */}
            <form onSubmit={handleSaveName} className="mb-6 max-w-2xl rounded-2xl bg-white p-4 shadow-sm sm:p-6">
                <h2 className="mb-4 text-lg font-bold text-slate-900">Your details</h2>

                {/* 1 column on a phone, 2 columns from a small tablet up */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label htmlFor="profile-email" className="mb-1 block text-sm font-semibold text-slate-700">
                            Email
                        </label>
                        <input
                            id="profile-email"
                            value={user.email}
                            readOnly
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-500"
                        />
                    </div>

                    <div>
                        <label htmlFor="profile-role" className="mb-1 block text-sm font-semibold text-slate-700">
                            Role
                        </label>
                        <input
                            id="profile-role"
                            value={user.role}
                            readOnly
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 capitalize text-slate-500"
                        />
                    </div>

                    <div className="sm:col-span-2">
                        <label htmlFor="profile-name" className="mb-1 block text-sm font-semibold text-slate-700">
                            Name
                        </label>
                        <input
                            id="profile-name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                        />
                        {nameErrors.name && <p className="mt-1 text-sm text-red-600">{nameErrors.name}</p>}
                    </div>
                </div>

                <div className="mt-4">
                    <button
                        type="submit"
                        disabled={savingName}
                        className="w-full rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-60 sm:w-auto"
                    >
                        {savingName ? "Saving..." : "Save name"}
                    </button>
                </div>
            </form>

            {/* Password form */}
            <form onSubmit={handleChangePassword} className="max-w-2xl rounded-2xl bg-white p-4 shadow-sm sm:p-6">
                <h2 className="mb-4 text-lg font-bold text-slate-900">Change password</h2>

                {/*
                  Hidden username field. Browsers and password managers look for a username
                  next to a password box. Without this, Chrome may put the email into the
                  wrong place (for example the search box in the Topbar).
                */}
                <input
                    type="text"
                    name="username"
                    autoComplete="username"
                    value={user.email}
                    readOnly
                    tabIndex={-1}
                    aria-hidden="true"
                    className="sr-only"
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                        <label htmlFor="current-password" className="mb-1 block text-sm font-semibold text-slate-700">
                            Current password
                        </label>
                        <PasswordInput
                            id="current-password"
                            autoComplete="current-password"
                            value={passwordForm.current_password}
                            onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })}
                        />
                        {passwordErrors.current_password && (
                            <p className="mt-1 text-sm text-red-600">{passwordErrors.current_password}</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="new-password" className="mb-1 block text-sm font-semibold text-slate-700">
                            New password
                        </label>
                        <PasswordInput
                            id="new-password"
                            autoComplete="new-password"
                            value={passwordForm.new_password}
                            onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
                        />
                        {passwordErrors.new_password && (
                            <p className="mt-1 text-sm text-red-600">{passwordErrors.new_password}</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="confirm-password" className="mb-1 block text-sm font-semibold text-slate-700">
                            Confirm new password
                        </label>
                        <PasswordInput
                            id="confirm-password"
                            autoComplete="new-password"
                            value={passwordForm.confirm_password}
                            onChange={(e) => setPasswordForm({ ...passwordForm, confirm_password: e.target.value })}
                        />
                        {passwordErrors.confirm_password && (
                            <p className="mt-1 text-sm text-red-600">{passwordErrors.confirm_password}</p>
                        )}
                    </div>
                </div>

                <div className="mt-4">
                    <button
                        type="submit"
                        disabled={savingPassword}
                        className="w-full rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-60 sm:w-auto"
                    >
                        {savingPassword ? "Saving..." : "Change password"}
                    </button>
                </div>
            </form>
        </main>
    );
}