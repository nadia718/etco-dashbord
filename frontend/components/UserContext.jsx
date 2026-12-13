"use client";

import { createContext, useContext } from "react";

// A shared "box": AuthGuard puts the logged-in user in here,
// and any component can read it by calling useUser().
// setUser is included too, so after the Profile page changes the name,
// the Topbar can show the new name right away.
export const UserContext = createContext({ user: null, setUser: () => { } });

// Use this when you only need the user
export function useUser() {
    return useContext(UserContext).user;
}

// Use this when you need the function that changes the user
export function useSetUser() {
    return useContext(UserContext).setUser;
}