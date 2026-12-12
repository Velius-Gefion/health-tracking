"use client";

import AppealList from "@/src/component/AppealList";
import SideDrawer from "@/src/component/SideDrawer";
import Sidebar from "@/src/component/SideBar";
import { type Appeal, reviewAppeal } from "@/src/features/appeal";
import { FirebaseError } from "firebase/app";
import { type FormEvent, useState } from "react";

function ReviewAppeal({ appeal, onClose }: { appeal: Appeal; onClose: () => void }) {
    const [reply, setReply] = useState(appeal.reply ?? "");
    const [confirmUnban, setConfirmUnban] = useState(false);
    const [pending, setPending] = useState<"reply" | "unban" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const canReply = Boolean(reply.trim()) && reply.trim() !== (appeal.reply ?? "");

    async function review(action: { reply: string } | { unban: true }) {
        if (pending) return;
        setPending("unban" in action ? "unban" : "reply");
        setError(null);
        try {
            await reviewAppeal(appeal, action);
            onClose();
        } catch (error) {
            setError(error instanceof Error && !(error instanceof FirebaseError) ? error.message : "Couldn’t save the appeal changes. Please try again.");
            setPending(null);
        }
    }

    function sendReply(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (canReply) void review({ reply: reply.trim() });
    }

    return (
        <SideDrawer
            title="Review appeal"
            onClose={onClose}
            onSubmit={sendReply}
            closeLabel="Close"
            dismissible={!pending}
            feedback={error && <p role="alert" className="mb-3 text-red-700">{error}</p>}
            actions={(
                <button type="submit" disabled={!canReply || !!pending} className="rounded-lg bg-sky-800 px-4 py-2 font-medium text-white hover:bg-sky-900 disabled:opacity-50">
                    {pending === "reply" ? "Sending…" : "Send reply"}
                </button>
            )}
        >
            <div className="space-y-5 p-5 sm:p-6">
                <div className="space-y-2 rounded-xl border border-slate-200 p-4">
                    <p className="wrap-anywhere font-medium">{appeal.email}</p>
                    <p className="wrap-anywhere whitespace-pre-wrap text-slate-700">{appeal.message}</p>
                </div>
                <label className="block space-y-2 font-medium">
                    <span>Reply to the user</span>
                    <textarea value={reply} rows={5} maxLength={2000} disabled={!!pending} onChange={(event) => setReply(event.target.value)} className="block w-full resize-y rounded-lg border border-slate-300 px-3 py-2 font-normal focus-visible:outline-2 focus-visible:outline-sky-700" />
                </label>
                {appeal.status !== "accepted" && (
                    <div className="space-y-3 rounded-xl border border-teal-200 bg-teal-50 p-4">
                        {confirmUnban && <p className="text-teal-950">Restore portal access for {appeal.email} and mark this appeal accepted?</p>}
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                disabled={!!pending}
                                onClick={() => { if (confirmUnban) void review({ unban: true }); else setConfirmUnban(true); }}
                                className="rounded-lg border border-teal-700 px-4 py-2 font-medium text-teal-900 hover:bg-teal-100 disabled:opacity-50"
                            >
                                {pending === "unban" ? "Restoring access…" : confirmUnban ? "Confirm unban" : "Unban user"}
                            </button>
                            {confirmUnban && <button type="button" disabled={!!pending} onClick={() => setConfirmUnban(false)} className="rounded-lg px-3 py-2 text-slate-700 hover:bg-white disabled:opacity-50">Cancel</button>}
                        </div>
                    </div>
                )}
            </div>
        </SideDrawer>
    );
}

export default function Appeals() {
    const [selected, setSelected] = useState<Appeal | null>(null);

    return (
        <div className="flex min-h-screen flex-row">
            <Sidebar />
            <main className="min-w-0 flex-1 space-y-4 p-4">
                <h1 className="text-2xl font-semibold">Appeals</h1>
                <AppealList renderActions={(appeal) => (
                    <button type="button" aria-haspopup="dialog" onClick={() => setSelected(appeal)} className="rounded-lg border border-slate-300 px-3 py-2 font-medium text-sky-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-sky-700">
                        Review appeal
                    </button>
                )} />
            </main>
            {selected && <ReviewAppeal key={selected.id} appeal={selected} onClose={() => setSelected(null)} />}
        </div>
    );
}
