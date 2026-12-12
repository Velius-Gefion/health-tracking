"use client";

import { sendAppealReply, type Appeal, type AppealStatus, watchAppeals } from "@/src/features/appeal";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import AppealConversation from "./AppealConversation";

const appealDateFormat = new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" });

function AppealReplies({ appeal, canReply }: { appeal: Appeal; canReply: boolean }) {
    const [opened, setOpened] = useState(false);
    const [draft, setDraft] = useState("");
    const [sending, setSending] = useState(false);
    const [feedback, setFeedback] = useState<{ sent: boolean; text: string } | null>(null);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (sending || !draft.trim()) return;
        setSending(true);
        setFeedback(null);
        try {
            await sendAppealReply(appeal, "appellant", draft);
            setDraft("");
            setFeedback({ sent: true, text: "Reply sent." });
        } catch {
            setFeedback({ sent: false, text: "Couldn’t send your reply. Please try again." });
        } finally {
            setSending(false);
        }
    }

    return (
        <details className="rounded-lg border border-line p-3" onToggle={(event) => {
            if (event.currentTarget.open) setOpened(true);
        }}>
            <summary className="cursor-pointer font-medium text-info-ink focus-visible:outline-2 focus-visible:outline-focus">Conversation</summary>
            {opened && (
                <div className="mt-3 space-y-3">
                    <AppealConversation appeal={appeal} />
                    {canReply && (
                        <form method="post" onSubmit={submit} className="space-y-2">
                            <label className="block space-y-1.5 font-medium">
                                <span>Reply to the admin</span>
                                <textarea value={draft} onChange={(event) => { setDraft(event.target.value); setFeedback(null); }}
                                    rows={3} maxLength={2000} required disabled={sending}
                                    className="portal-field block resize-y font-normal" />
                            </label>
                            {feedback && <p role={feedback.sent ? "status" : "alert"} className={feedback.sent ? "text-success-ink" : "text-danger-ink"}>{feedback.text}</p>}
                            <button type="submit" disabled={sending || !draft.trim()} className="portal-button">
                                {sending ? "Sending…" : "Send reply"}
                            </button>
                        </form>
                    )}
                </div>
            )}
        </details>
    );
}

export default function AppealList({ userId, canReply = false, status = "all", renderActions }: {
    userId?: string;
    canReply?: boolean;
    status?: AppealStatus | "all";
    renderActions?: (appeal: Appeal) => ReactNode;
}) {
    const [appeals, setAppeals] = useState<Appeal[] | null>(null);
    const [loadError, setLoadError] = useState(false);

    useEffect(() => watchAppeals(userId, setAppeals, () => setLoadError(true)), [userId]);

    if (loadError) return <p role="alert" className="text-sm text-danger-ink">Unable to load appeals.</p>;
    if (appeals === null) return <p role="status" className="text-sm text-muted">Loading appeals…</p>;
    if (appeals.length === 0) return <p className="text-sm text-muted">No appeals yet.</p>;
    const visibleAppeals = status === "all" ? appeals : appeals.filter((appeal) => appeal.status === status);
    if (!visibleAppeals.length) return <p className="text-sm text-muted">No appeals match this status.</p>;

    return (
        <ul className="space-y-3">
            {visibleAppeals.map((appeal) => {
                const date = Date.parse(appeal.created_on ?? "");
                return (
                    <li key={appeal.id} className="space-y-3 rounded-xl border border-line bg-surface p-4 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                {Number.isFinite(date) && <time className="text-xs text-muted" dateTime={new Date(date).toISOString()}>{appealDateFormat.format(date)}</time>}
                                <p className="wrap-anywhere font-medium">
                                    <span className="font-semibold">From</span> {appeal.email}
                                </p>
                            </div>
                            <span className="rounded-full bg-raised px-2.5 py-1 text-xs font-semibold capitalize text-muted">{appeal.status}</span>
                        </div>
                        <div className="border-t pt-1"/>
                        <p className="wrap-anywhere whitespace-pre-wrap">{appeal.message}</p>
                        {userId && <AppealReplies appeal={appeal} canReply={canReply && appeal.status !== "accepted"} />}
                        {renderActions?.(appeal)}
                    </li>
                );
            })}
        </ul>
    );
}
