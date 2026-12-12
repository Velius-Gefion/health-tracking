"use client";

import AppealList from "@/src/component/AppealList";
import { useAuth } from "@/src/component/AuthProvider";
import NavBar from "@/src/component/NavBar";

export default function YourAppeals() {
    const { user } = useAuth();

    return (
        <>
            <NavBar />
            <main className="portal-container py-8 sm:py-12">
                <div className="max-w-3xl space-y-6">
                    <header>
                        <h1 className="portal-heading">Your appeals</h1>
                        <p className="mt-2 text-sm text-muted sm:text-base">Check the status of your appeals and read replies.</p>
                    </header>
                    <section aria-label="Appeal history" className="portal-panel bg-subtle">
                        {user && <AppealList key={user.uid} userId={user.uid} />}
                    </section>
                </div>
            </main>
        </>
    );
}
