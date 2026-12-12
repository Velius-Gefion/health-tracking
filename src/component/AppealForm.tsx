"use client";

import { db } from "@/src/config/firebase";
import type { Appeal } from "@/src/features/appeal";
import { addDoc, collection } from "firebase/firestore";
import { type FormEvent, useState } from "react";
import LogoutButton from "./LogoutButton";
import AppealList from "./AppealList";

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
        <main className="min-h-dvh bg-teal-50/60 px-5 py-12 text-slate-950">
            <section className="mx-auto max-w-lg space-y-5 rounded-2xl border border-teal-900/10 bg-white p-6 shadow-sm sm:p-8">
                <header className="flex items-start justify-between gap-4">
                    <h1 className="text-2xl font-semibold">Appeal a ban</h1>
                    <div className="text-sm text-teal-800"><LogoutButton /></div>
                </header>
                <p className="text-sm text-slate-600">Your portal access is suspended. You can ask an administrator to review the ban.</p>
                {state === "sent" ? (
                    <p role="status" className="rounded-lg bg-teal-50 p-4 text-sm text-teal-900">Your appeal was submitted for review.</p>
                ) : !email ? (
                    <p role="alert" className="text-sm text-red-700">Contact the school to appeal an account without an email address.</p>
                ) : (
                    <form method="post" onSubmit={submit} className="space-y-4 text-sm">
                        <p className="wrap-anywhere text-slate-600">Email <span className="font-medium text-slate-950">{email}</span></p>
                        <label className="block space-y-2 font-medium">
                            <span>Reason for appeal</span>
                            <textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={6} maxLength={2000} required disabled={state === "sending"} className="block w-full resize-y rounded-lg border border-slate-300 px-3 py-2 font-normal focus-visible:outline-2 focus-visible:outline-teal-800" />
                        </label>
                        {state === "error" && <p role="alert" className="text-red-700">Couldn’t submit your appeal. Please try again.</p>}
                        <button type="submit" disabled={!message.trim() || state === "sending"} className="rounded-lg bg-teal-800 px-4 py-2 font-medium text-white hover:bg-teal-900 disabled:opacity-60">
                            {state === "sending" ? "Submitting…" : "Submit appeal"}
                        </button>
                    </form>
                )}
            </section>
            <section aria-labelledby="appeal-history" className="mx-auto mt-6 max-w-lg space-y-3">
                <h2 id="appeal-history" className="text-lg font-semibold">Your appeals</h2>
                <AppealList userId={userId} />
            </section>
        </main>
    );
}
