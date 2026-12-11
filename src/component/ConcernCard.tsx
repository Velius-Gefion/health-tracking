import type { Concern, ConcernStatus } from "@/src/features/concern";

const concernStatusStyles: Record<ConcernStatus, string> = {
    pending: "bg-amber-100 text-amber-900",
    reviewing: "bg-sky-100 text-sky-900",
    completed: "bg-teal-100 text-teal-900",
    cancelled: "bg-slate-100 text-slate-700",
};

const concernDateFormat = new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Manila",
});

export default function ConcernCard({ concern }: { concern: Concern }) {
    const date = concern.created_on ? Date.parse(concern.created_on) : NaN;
    const legacyDate = [concern.concern_Date, concern.concern_Time].filter(Boolean).join(" · ");
    const studentId = concern.student_id || concern.concern_StudentID;

    return (
        <article className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 text-slate-950 mt-2 mb-2">
            <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-sm text-slate-600">
                {Number.isFinite(date) ? (
                    <time dateTime={new Date(date).toISOString()}>{concernDateFormat.format(date)}</time>
                ) : <span>{legacyDate || "Date unavailable"}</span>}
                {concern.status && (
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${concernStatusStyles[concern.status] ?? "bg-slate-100 text-slate-700"}`}>
                        {concern.status}
                    </span>
                )}
            </header>
            <p className="wrap-anywhere whitespace-pre-wrap text-sm leading-relaxed">{concern.message ?? concern.concern_Text}</p>
            {studentId && <p className="wrap-anywhere text-xs text-slate-600">Student number {studentId}</p>}
        </article>
    );
}
