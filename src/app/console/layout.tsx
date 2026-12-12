"use client";

import { useAuth } from "@/src/component/AuthProvider";
import LoadingScreen from "@/src/component/LoadingScreen";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
    const { user, bannedUser, canAccessConsole, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (loading) return;
        if (!user) router.replace(bannedUser ? "/" : "/login");
        else if (!canAccessConsole) router.replace("/");
    }, [loading, user, bannedUser, canAccessConsole, router]);

    if (loading || !user || !canAccessConsole) return <LoadingScreen />;

    return <>{children}</>;
}
