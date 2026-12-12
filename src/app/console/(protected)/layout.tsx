"use client";

import { useAuth } from "@/src/component/AuthProvider";
import LoadingScreen from "@/src/component/LoadingScreen";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
    const { isAdmin } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!isAdmin) router.replace("/console");
    }, [isAdmin, router]);

    if (!isAdmin) return <LoadingScreen />;

    return <>{children}</>;
}
