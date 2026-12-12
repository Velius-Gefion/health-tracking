"use client";

import { useAuth } from "@/src/component/AuthProvider";
import LoadingScreen from "@/src/component/LoadingScreen";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
    const { user, isAdmin, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (loading) return;
        if (!loading && !user) router.replace("/login");
        else if (!isAdmin) router.replace("/");
    }, [loading, user, isAdmin, router]);

    if (loading || !isAdmin) return <LoadingScreen/>;

    return <>{children}</>;
}
