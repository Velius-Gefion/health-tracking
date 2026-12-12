"use client";

import { auth, db } from "@/src/config/firebase";
import { getUserRole, getUserRoleId } from "@/src/features/userRole";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { createContext, useContext, useEffect, useState } from "react";

const initialAuth = {
    user: null,
    isAdmin: false,
    loading: true,
};

type AuthState = { user: User | null; isAdmin: boolean; loading: boolean };

const AuthContext = createContext<AuthState>(initialAuth);

export function AuthProvider({ children }: {children: React.ReactNode }) {
    const [state, setState] = useState<AuthState>(initialAuth);

    useEffect(() => {
        let authChange = 0;
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            const change = ++authChange;
            setState({ user, isAdmin: false, loading: Boolean(user) });
            if (!user) return;

            let isAdmin = false;
            try {
                const profile = await getDoc(doc(db, "userProfile", user.uid));
                const roleId = getUserRoleId(profile.data()?.role_id);
                if (roleId) isAdmin = (await getUserRole(roleId)).code === "admin";
            } catch (error) {
                console.error("Unable to load user role", error);
            }

            if (change === authChange) setState({ user, isAdmin, loading: false });
        });

        return () => {
            authChange++;
            unsubscribe();
        };
    }, []);

    return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
