"use client";

import { watchAppealReplies, type Appeal, type AppealReply } from "@/src/features/appeal";
import { type ReactNode, useEffect, useState } from "react";
import StaffName from "./StaffName";

const replyDateFormat = new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" });

function ReplyMessage({ author, name, message, time }: { author: AppealReply["author"]; name?: ReactNode; message: string; time: number }) {
    const isAdmin = author === "admin";
    return (
        <li className={`rounded-lg border-l-2 p-3 ${isAdmin ? "border-focus bg-info" : "border-success-line bg-success"}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className="wrap-anywhere font-semibold">{name ?? (isAdmin ? "Admin" : "Appellant")}</p>
                {Number.isFinite(time) && <time dateTime={new Date(time).toISOString()} className="text-xs text-muted">{replyDateFormat.format(time)}</time>}
            </div>
            <p className="mt-1 wrap-anywhere whitespace-pre-wrap">{message}</p>
        </li>
    );
}

export default function AppealConversation({ appeal, showStaffNames = false }: { appeal: Appeal; showStaffNames?: boolean }) {
    const [replies, setReplies] = useState<AppealReply[] | null>(null);
    const [loadError, setLoadError] = useState(false);

    useEffect(() => watchAppealReplies(appeal.id, setReplies, () => setLoadError(true)), [appeal.id]);

    return (
        <div className="space-y-2">
            {(appeal.reply || Boolean(replies?.length)) && (
                <ol aria-label="Appeal replies, oldest first" className="space-y-2">
                    {appeal.reply && <ReplyMessage author="admin" message={appeal.reply} time={Date.parse(appeal.replied_on ?? "")} />}
                    {replies?.map((reply) => (
                        <ReplyMessage key={reply.id} author={reply.author} message={reply.message} time={reply.created_on.toMillis()}
                            name={showStaffNames ? (reply.author === "admin" ? <StaffName uid={reply.author_id} fallback="Admin" /> : appeal.email) : undefined} />
                    ))}
                </ol>
            )}
            {loadError ? <p role="alert" className="text-sm text-danger-ink">Unable to load appeal replies.</p>
                : replies === null ? <p role="status" className="text-sm text-muted">Loading replies…</p>
                : !replies.length && !appeal.reply && <p className="text-sm text-muted">No replies yet.</p>}
        </div>
    );
}
