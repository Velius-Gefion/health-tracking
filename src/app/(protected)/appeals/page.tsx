"use client";

import AppealList from "@/src/component/AppealList";
import { useAuth } from "@/src/component/AuthProvider";
import NavBar from "@/src/component/NavBar";

export default function YourAppeals() {
    const { user } = useAuth();

    return (
        <div className="min-h-dvh bg-teal-50/60 text-slate-950">
            <NavBar />
            <main className="mx-auto max-w-3xl space-y-4 px-5 py-10">
                <h1 className="text-2xl font-semibold">Your appeals</h1>
                {user && <AppealList key={user.uid} userId={user.uid} />}
            </main>
        </div>
    );
}
