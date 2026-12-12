"use client";

import { watchConcernReplies, type Concern, type ConcernReply, type ConcernStatus } from "@/src/features/concern";
import { type ReactNode, useEffect, useState } from "react";
import StaffName from "./StaffName";

const concernStatusStyles: Record<ConcernStatus, string> = {
    pending: "bg-warning text-warning-ink",
    reviewing: "bg-info text-info-ink",
    completed: "bg-success text-success-ink",
    cancelled: "bg-raised text-muted",
};

const concernDateFormat = new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Manila",
});

function ConcernReplies({ concernId, showStaffNames }: { concernId: string; showStaffNames: boolean }) {
    const [replies, setReplies] = useState<ConcernReply[] | null>(null);
    const [loadError, setLoadError] = useState(false);

    useEffect(() => watchConcernReplies(concernId, setReplies, () => setLoadError(true)), [concernId]);

    if (loadError) return <p role="alert" className="mt-2 text-sm text-danger-ink">Unable to load replies.</p>;
    if (!replies) return <p role="status" className="mt-2 text-sm text-muted">Loading replies…</p>;
    if (!replies.length) return <p className="mt-2 text-sm text-muted">No replies yet.</p>;

    return (
        <ol className="mt-2 space-y-2" aria-label="Staff replies, oldest first">
            {replies.map((reply) => {
                const time = reply.created_on.toDate();
                return (
                    <li key={reply.id} className="space-y-1 rounded-lg border-l-2 border-focus bg-info p-3 text-sm">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                            {showStaffNames && <p className="font-semibold"><StaffName uid={reply.author_id} /></p>}
                            <time className="text-xs text-muted" dateTime={time.toISOString()}>{concernDateFormat.format(time)}</time>
                        </div>
                        <p className="wrap-anywhere whitespace-pre-wrap">{reply.message}</p>
                    </li>
                );
            })}
        </ol>
    );
}

export default function ConcernCard({ concern, actions, showStaffNames = false }: { concern: Concern; actions?: ReactNode; showStaffNames?: boolean }) {
    const [showReplies, setShowReplies] = useState(false);
    const date = concern.created_on ? Date.parse(concern.created_on) : NaN;
    const updated = typeof concern.updated_on === "string" ? Date.parse(concern.updated_on) : concern.updated_on?.toMillis() ?? NaN;

    return (
        <article className="space-y-3 rounded-xl border border-line bg-surface p-4 text-ink mt-2 mb-2">
            <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-sm text-muted">
                {Number.isFinite(date) ? (
                    <time dateTime={new Date(date).toISOString()}>{concernDateFormat.format(date)}</time>
                ) : <span>Date unavailable</span>}
                {concern.status && (
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${concernStatusStyles[concern.status] ?? "bg-raised text-muted"}`}>
                        {concern.status}
                    </span>
                )}
            </header>
            <p className="wrap-anywhere whitespace-pre-wrap text-sm leading-relaxed">{concern.message}</p>
            {concern.student_id && <p className="wrap-anywhere text-xs text-muted">Student number {concern.student_id}</p>}
            {Number.isFinite(updated) && (
                <p className="text-xs text-muted">Updated <time dateTime={new Date(updated).toISOString()}>{concernDateFormat.format(updated)}</time></p>
            )}
            {concern.last_reply_id && (
                <details className="rounded-lg border border-line p-3 text-sm" onToggle={(event) => {
                    setShowReplies(event.currentTarget.open);
                }}>
                    <summary className="cursor-pointer font-medium text-info-ink focus-visible:outline-2 focus-visible:outline-focus">Staff replies</summary>
                    {showReplies && <ConcernReplies concernId={concern.id} showStaffNames={showStaffNames} />}
                </details>
            )}
            {actions}
        </article>
    );
}
