"use client";

import { auth, db } from "@/src/config/firebase";
import { getUserRole, getUserRoleId } from "@/src/features/userRole";
import { isUserBanned } from "@/src/features/userStatus";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { createContext, useContext, useEffect, useState } from "react";

const signedOut = {
    user: null,
    bannedUser: null,
    roleCode: null,
    profileName: null,
    loading: false,
};

const initialAuth = { ...signedOut, loading: true };

type AuthState = { user: User | null; bannedUser: User | null; roleCode: string | null; profileName: string | null; loading: boolean };

const AuthContext = createContext<AuthState>(initialAuth);

export function AuthProvider({ children }: {children: React.ReactNode }) {
    const [state, setState] = useState<AuthState>(initialAuth);

    useEffect(() => {
        let authChange = 0;
        let unsubscribeProfile: (() => void) | undefined;
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            const change = ++authChange;
            unsubscribeProfile?.();
            unsubscribeProfile = undefined;
            setState(user ? initialAuth : signedOut);
            if (!user) return;

            let profileChange = 0;
            unsubscribeProfile = onSnapshot(doc(db, "userProfile", user.uid), async (snapshot) => {
                const version = ++profileChange;
                const profile = snapshot.data();
                const current = () => authChange === change && profileChange === version;
                try {
                    const banned = await isUserBanned(profile);
                    if (!current()) return;
                    if (banned) {
                        setState({ ...signedOut, bannedUser: user });
                        return;
                    }
                } catch (error) {
                    console.error("Unable to check account status", error);
                    if (current()) setState(signedOut);
                    return;
                }

                let roleCode: string | null = null;
                try {
                    const roleId = getUserRoleId(profile?.role_id);
                    if (roleId) roleCode = (await getUserRole(roleId)).code;
                } catch (error) {
                    console.error("Unable to load user role", error);
                }
                const profileName = typeof profile?.name === "string" ? profile.name.trim() || null : null;
                if (current()) setState({ ...signedOut, user, roleCode, profileName });
            }, (error) => {
                profileChange++;
                console.error("Unable to watch account status", error);
                if (authChange === change) setState(signedOut);
            });
        });

        return () => {
            authChange++;
            unsubscribeProfile?.();
            unsubscribe();
        };
    }, []);

    return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const { user, bannedUser, roleCode, profileName, loading } = useContext(AuthContext);
    const isAdmin = roleCode === "admin";
    return { user, bannedUser, profileName, loading, isAdmin, canAccessConsole: isAdmin || roleCode === "manager" };
}
