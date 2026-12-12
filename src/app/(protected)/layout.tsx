"use client";

import { useAuth } from "@/src/component/AuthProvider";
import LoadingScreen from "@/src/component/LoadingScreen";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
    const { user, bannedUser, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && !user) router.replace(bannedUser ? "/" : "/login");
    }, [loading, user, bannedUser, router]);

    if (loading || !user) return <LoadingScreen/>;

    return <>{children}</>;
}
