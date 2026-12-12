"use client";

import { type Appeal, watchAppeals } from "@/src/features/appeal";
import { type ReactNode, useEffect, useState } from "react";

const appealDateFormat = new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" });

export default function AppealList({ userId, renderActions }: { userId?: string; renderActions?: (appeal: Appeal) => ReactNode }) {
    const [appeals, setAppeals] = useState<Appeal[] | null>(null);
    const [loadError, setLoadError] = useState(false);

    useEffect(() => watchAppeals(userId, setAppeals, () => setLoadError(true)), [userId]);

    if (loadError) return <p role="alert" className="text-sm text-red-700">Unable to load appeals.</p>;
    if (appeals === null) return <p role="status" className="text-sm text-slate-600">Loading appeals…</p>;
    if (appeals.length === 0) return <p className="text-sm text-slate-600">No appeals yet.</p>;

    return (
        <ul className="space-y-3">
            {appeals.map((appeal) => {
                const date = Date.parse(appeal.created_on ?? "");
                return (
                    <li key={appeal.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="wrap-anywhere font-medium">{appeal.email}</p>
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-700">{appeal.status}</span>
                        </div>
                        <p className="wrap-anywhere whitespace-pre-wrap">{appeal.message}</p>
                        {Number.isFinite(date) && <time className="text-xs text-slate-600" dateTime={new Date(date).toISOString()}>{appealDateFormat.format(date)}</time>}
                        {appeal.reply && (
                            <div className="rounded-lg border-l-2 border-sky-700 bg-sky-50 p-3">
                                <p className="font-semibold text-sky-950">Admin reply</p>
                                <p className="mt-1 wrap-anywhere whitespace-pre-wrap">{appeal.reply}</p>
                            </div>
                        )}
                        {renderActions?.(appeal)}
                    </li>
                );
            })}
        </ul>
    );
}
