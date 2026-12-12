"use client";

import { db } from "@/src/config/firebase";
import type { Appeal } from "@/src/features/appeal";
import { addDoc, collection } from "firebase/firestore";
import { type FormEvent, useState } from "react";
import AppealList from "./AppealList";
import NavBar from "./NavBar";

export default function AppealForm({ email, userId }: { email: string | null; userId: string }) {
    const [message, setMessage] = useState("");
    const [state, setState] = useState<"ready" | "sending" | "sent" | "error">("ready");

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const text = message.trim();
        if (!email || !text || state === "sending" || state === "sent") return;

        setState("sending");
        try {
            const appeal: Omit<Appeal, "id"> = { user_id: userId, email, message: text, status: "pending", created_on: new Date().toISOString() };
            await addDoc(collection(db, "appeal"), appeal);
            setState("sent");
        } catch {
            setState("error");
        }
    }

    return (
        <>
            <NavBar />
            <main className="portal-container space-y-6 py-8 sm:py-12">
                <header>
                    <h1 className="portal-heading">Appeal a ban</h1>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted sm:text-base">Your portal access is suspended. You can ask an administrator to review the ban.</p>
                </header>
                <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-7">
                    <section aria-labelledby="new-appeal" className="portal-panel space-y-5">
                        <h2 id="new-appeal" className="text-lg font-semibold">New appeal</h2>
                        {state === "sent" ? (
                            <p role="status" className="rounded-xl bg-success p-4 text-sm text-success-ink">Your appeal was submitted for review.</p>
                        ) : !email ? (
                            <p role="alert" className="text-sm text-danger-ink">Contact the school to appeal an account without an email address.</p>
                        ) : (
                            <form method="post" onSubmit={submit} className="space-y-4 text-sm">
                                <p className="wrap-anywhere text-muted">Email <span className="font-medium text-ink">{email}</span></p>
                                <label className="block space-y-2 font-medium">
                                    <span>Reason for appeal</span>
                                    <textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={6} maxLength={2000} required disabled={state === "sending"} className="portal-field block resize-y font-normal" />
                                </label>
                                {state === "error" && <p role="alert" className="text-danger-ink">Couldn’t submit your appeal. Please try again.</p>}
                                <button type="submit" disabled={!message.trim() || state === "sending"} className="portal-button w-full sm:w-auto">
                                    {state === "sending" ? "Submitting…" : "Submit appeal"}
                                </button>
                            </form>
                        )}
                    </section>
                    <section aria-labelledby="appeal-history" className="portal-panel space-y-4 bg-subtle">
                        <h2 id="appeal-history" className="text-lg font-semibold">Your appeals</h2>
                        <AppealList userId={userId} canReply />
                    </section>
                </div>
            </main>
        </>
    );
}
