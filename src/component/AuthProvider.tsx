"use client";

import { auth, db } from "@/src/config/firebase";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext<{ user: User | null; role: string | null; loading: boolean}> ({
    user: null,
    role: null,
    loading: true,
});

export function AuthProvider({ children }: {children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [role, setRole] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        return onAuthStateChanged(auth, async (u) => {
            setUser(u);
            if (u) {
                const snapshot = await getDoc(doc(db, "userProfile", u.uid));
                setRole(snapshot.exists() ? snapshot.data().role ?? null : null);
            } else {
                setRole(null);
            }
            setLoading(false);
        });
    }, []);

    return <AuthContext.Provider value={{ user, role, loading }}> {children} </AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext);