import type { ReactNode } from "react";
import NavBar from "./NavBar";

export default function PortalAuthCard({ title, description, icon, children }: {
    title: string;
    description: string;
    icon: ReactNode;
    children: ReactNode;
}) {
    return (
        <>
            <NavBar />
            <main className="portal-container flex flex-1 justify-center py-8 sm:items-center sm:py-14">
                <section className="portal-panel h-fit w-full max-w-md sm:p-8" aria-labelledby="auth-title">
                    <div className="mb-5 grid size-12 place-items-center rounded-xl border border-info-line bg-info text-info-ink">{icon}</div>
                    <h1 id="auth-title" className="portal-heading">{title}</h1>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>
                    {children}
                </section>
            </main>
        </>
    );
}
