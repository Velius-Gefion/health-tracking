"use client";

import { useAuth } from "@/src/component/AuthProvider";
import LoadingScreen from "@/src/component/LoadingScreen";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
    const { user, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && !user) router.replace("/login");
    }, [loading, user, router]);

    if (loading || !user) return <LoadingScreen/>;

    return <>{children}</>;
}