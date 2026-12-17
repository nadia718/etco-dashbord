"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

// A password box with an eye button that shows or hides the password
// It takes the same inputs as a normal <input>: id, value, onChange, autoComplete, required
export default function PasswordInput({ id, value, onChange, autoComplete, required = false }) {
    // false = the password is hidden (dots), true = the password is visible (text)
    const [visible, setVisible] = useState(false);

    return (
        <div className="relative">
            <input
                id={id}
                type={visible ? "text" : "password"}
                autoComplete={autoComplete}
                value={value}
                onChange={onChange}
                required={required}
                className="w-full rounded-lg border border-slate-300 py-2 pl-3 pr-12 text-slate-900"
            />
            {/* type="button": without it, pressing the eye would also submit the form */}
            {/* p-2 + an 18px icon = a 34px button, big enough for a finger */}
            <button
                type="button"
                onClick={() => setVisible(!visible)}
                aria-label={visible ? "Hide password" : "Show password"}
                aria-pressed={visible}
                className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-2 text-slate-500 hover:text-slate-800"
            >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
        </div>
    );
}