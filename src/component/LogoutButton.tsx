"use client";

import { auth } from "@/src/config/firebase";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

export default function LogoutButton({ children = "Logout", className }: { children?: ReactNode; className?: string }) {
    const router = useRouter();

    async function logout() {
        try {
            await signOut(auth);
            router.replace("/");
        } catch (error) {
            console.error(error);
        }
    }

    return <button type="button" onClick={logout} className={className}>{children}</button>;
}
