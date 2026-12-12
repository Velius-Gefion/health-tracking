"use client";

import { useAuth } from "@/src/component/AuthProvider";
import LoadingScreen from "@/src/component/LoadingScreen";
import Sidebar from "@/src/component/SideBar";
import { useTheme } from "@/src/component/ThemeProvider";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
    const { user, bannedUser, canAccessConsole, loading } = useAuth();
    const router = useRouter();
    const { dark, toggleTheme } = useTheme();

    useEffect(() => {
        if (loading) return;
        if (!user) router.replace(bannedUser ? "/" : "/login");
        else if (!canAccessConsole) router.replace("/");
    }, [loading, user, bannedUser, canAccessConsole, router]);

    return (
        <div className="flex min-h-dvh">
            {loading || !user || !canAccessConsole ? <LoadingScreen /> : (
                <>
                    <Sidebar dark={dark} onToggleTheme={toggleTheme} />
                    <div className="min-w-0 flex-1">{children}</div>
                </>
            )}
        </div>
    );
}
