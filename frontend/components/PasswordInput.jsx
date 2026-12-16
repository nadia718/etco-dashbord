"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

// A password box with an eye button that shows or hides the password
// It takes the same inputs as a normal <input>: id, value, onChange, autoComplete
export default function PasswordInput({ id, value, onChange, autoComplete }) {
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
                className="w-full rounded-lg border border-slate-300 py-2 pl-3 pr-11 text-slate-900"
            />
            {/* type="button": without it, pressing the eye would also submit the form */}
            <button
                type="button"
                onClick={() => setVisible(!visible)}
                aria-label={visible ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
            >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
        </div>
    );
}