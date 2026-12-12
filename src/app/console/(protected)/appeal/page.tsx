"use client";

import AppealList from "@/src/component/AppealList";
import { useAuth } from "@/src/component/AuthProvider";
import AppealConversation from "@/src/component/AppealConversation";
import FilterButtons from "@/src/component/FilterButtons";
import ReviewAttribution from "@/src/component/ReviewAttribution";
import SideDrawer from "@/src/component/SideDrawer";
import { sendAppealReply, type Appeal, type AppealStatus, unbanAppeal, watchAppeal } from "@/src/features/appeal";
import type { StaffActor } from "@/src/features/staffAttribution";
import { FirebaseError } from "firebase/app";
import { type FormEvent, useEffect, useState } from "react";

const statusFilters = [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "accepted", label: "Accepted" },
    { value: "rejected", label: "Rejected" },
] as const;

function ReviewAppeal({ initialAppeal, actor, onClose }: { initialAppeal: Appeal; actor: StaffActor; onClose: () => void }) {
    const [currentAppeal, setCurrentAppeal] = useState<Appeal | null>(initialAppeal);
    const [loadError, setLoadError] = useState(false);
    const [reply, setReply] = useState("");
    const [confirmUnban, setConfirmUnban] = useState(false);
    const [pending, setPending] = useState<"reply" | "unban" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [sent, setSent] = useState(false);
    const appeal = currentAppeal ?? initialAppeal;
    const canReview = Boolean(currentAppeal) && !loadError && appeal.status !== "accepted";
    const canReply = canReview && Boolean(reply.trim());

    useEffect(() => watchAppeal(initialAppeal.id, setCurrentAppeal, () => setLoadError(true)), [initialAppeal.id]);

    async function review(action: "reply" | "unban") {
        if (pending || !canReview) return;
        setPending(action);
        setError(null);
        setSent(false);
        try {
            if (action === "unban") {
                await unbanAppeal(appeal, actor);
                onClose();
            } else {
                await sendAppealReply(appeal, "admin", reply, actor);
                setReply("");
                setSent(true);
            }
        } catch (error) {
            setError(error instanceof Error && !(error instanceof FirebaseError) ? error.message : "Couldn’t save the appeal changes. Please try again.");
        } finally {
            setPending(null);
        }
    }

    function sendReply(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (canReply) void review("reply");
    }

    return (
        <SideDrawer
            title={canReview ? "Review appeal" : "View appeal"}
            onClose={onClose}
            onSubmit={canReview ? sendReply : undefined}
            closeLabel="Close"
            dismissible={!pending}
            feedback={error ? <p role="alert" className="mb-3 text-danger-ink">{error}</p>
                : sent && <p role="status" className="mb-3 text-success-ink">Reply sent.</p>}
            actions={canReview && (
                <button type="submit" disabled={!canReply || !!pending} className="rounded-lg bg-primary px-4 py-2 font-medium text-white hover:bg-primary-hover disabled:opacity-50">
                    {pending === "reply" ? "Sending…" : "Send reply"}
                </button>
            )}
        >
            <div className="space-y-5 p-5 sm:p-6">
                {loadError || !currentAppeal ? <p role="alert" className="text-danger-ink">Unable to load this appeal.</p>
                    : appeal.status === "accepted" && (
                        <div className="space-y-1 rounded-lg bg-success p-3">
                            <p className="font-medium text-success-ink">Accepted · Review closed</p>
                            <ReviewAttribution label="Accepted" uid={appeal.reviewed_by} time={appeal.reviewed_on} />
                        </div>
                    )}
                <div className="space-y-2 rounded-xl border border-line p-4">
                    <p className="wrap-anywhere font-medium">{appeal.email}</p>
                    <p className="wrap-anywhere whitespace-pre-wrap text-muted">{appeal.message}</p>
                </div>
                <section aria-label="Conversation" className="space-y-2">
                    <h3 className="font-semibold">Conversation</h3>
                    <AppealConversation appeal={appeal} showStaffNames />
                </section>
                {canReview && <label className="block space-y-2 font-medium">
                    <span>Reply to the user</span>
                    <textarea value={reply} rows={5} maxLength={2000} disabled={!!pending} onChange={(event) => { setReply(event.target.value); setSent(false); }} className="block w-full resize-y rounded-lg border border-edge px-3 py-2 font-normal focus-visible:outline-2 focus-visible:outline-focus" />
                </label>}
                {canReview && (
                    <div className="space-y-3 rounded-xl border border-success-line bg-success p-4">
                        {confirmUnban && <p className="text-success-ink">Restore portal access for {appeal.email} and mark this appeal accepted?</p>}
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                disabled={!!pending}
                                onClick={() => { if (confirmUnban) void review("unban"); else setConfirmUnban(true); }}
                                className="rounded-lg border border-success-line px-4 py-2 font-medium text-success-ink hover:bg-success disabled:opacity-50"
                            >
                                {pending === "unban" ? "Restoring access…" : confirmUnban ? "Confirm unban" : "Unban user"}
                            </button>
                            {confirmUnban && <button type="button" disabled={!!pending} onClick={() => setConfirmUnban(false)} className="rounded-lg px-3 py-2 text-muted hover:bg-surface disabled:opacity-50">Cancel</button>}
                        </div>
                    </div>
                )}
            </div>
        </SideDrawer>
    );
}

export default function Appeals() {
    const { user } = useAuth();
    const [selected, setSelected] = useState<Appeal | null>(null);
    const [status, setStatus] = useState<AppealStatus | "all">("all");

    return (
        <>
            <main className="console-page space-y-6">
                <h1 className="console-heading">Appeals</h1>
                <FilterButtons label="Filter appeals by status" options={statusFilters} value={status} onChange={setStatus} />
                <AppealList status={status} renderActions={(appeal) => (
                    <button type="button" aria-haspopup="dialog" onClick={() => setSelected(appeal)} className="rounded-lg border border-edge px-3 py-2 font-medium text-info-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-focus">
                        {appeal.status === "accepted" ? "View appeal" : "Review appeal"}
                    </button>
                )} />
            </main>
            {selected && user && <ReviewAppeal key={selected.id} initialAppeal={selected} actor={user} onClose={() => setSelected(null)} />}
        </>
    );
}
