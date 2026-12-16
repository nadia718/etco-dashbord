"use client";

import { createContext, useContext } from "react";

// A shared "box" for the logged-in user. AuthGuard puts the user in it after the
// login is confirmed, and any component can read it with useUser().
// setUser is in the box too, so the Profile page can update the name and the
// Topbar shows the new name straight away.
export const UserContext = createContext({ user: null, setUser: () => { } });

// Use this when you only need the user
export function useUser() {
    return useContext(UserContext).user;
}

// Use this when you need the function that changes the user
export function useSetUser() {
    return useContext(UserContext).setUser;
}