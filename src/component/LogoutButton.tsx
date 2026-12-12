"use client";

import { auth } from "@/src/config/firebase";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";

export default function LogoutButton() {
    const router = useRouter();

    async function logout() {
        try {
            await signOut(auth);
            router.replace("/");
        } catch (error) {
            console.error(error);
        }
    }

    return <button type="button" onClick={logout}>Logout</button>;
}
