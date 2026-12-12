"use client";

import { useAuth } from "@/src/component/AuthProvider";
import FilterButtons from "@/src/component/FilterButtons";
import ReviewAttribution from "@/src/component/ReviewAttribution";
import SideDrawer from "@/src/component/SideDrawer";
import StudentRequestDetails from "@/src/component/StudentRequestDetails";
import { loadStudentOptions, lookupText, type StudentField, type StudentOptions } from "@/src/features/studentOptions";
import { reviewStudentRequest, watchStudentRequests, type StudentProfileRequest } from "@/src/features/studentProfileRequest";
import type { StaffActor } from "@/src/features/staffAttribution";
import { useEffect, useState } from "react";

const statusFilters = [
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Declined" },
] as const;

function StudentRequests({ reviewer }: { reviewer: StaffActor }) {
    const [status, setStatus] = useState<StudentProfileRequest["status"]>("pending");
    const [requests, setRequests] = useState<StudentProfileRequest[] | null>(null);
    const [options, setOptions] = useState<StudentOptions | null>(null);
    const [selected, setSelected] = useState<StudentProfileRequest | null>(null);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState(false);
    const [optionError, setOptionError] = useState(false);
    const [reviewError, setReviewError] = useState("");
    const [feedback, setFeedback] = useState("");

    useEffect(() => watchStudentRequests(status, setRequests, () => setLoadError(true)), [status]);

    useEffect(() => {
        let active = true;
        void loadStudentOptions().then((choices) => {
            if (active) setOptions(choices);
        }).catch(() => {
            if (active) setOptionError(true);
        });
        return () => { active = false; };
    }, []);

    async function review(decision: "approved" | "rejected") {
        if (!selected || selected.status !== "pending" || selected.id === reviewer.uid || saving) return;
        setSaving(true);
        setReviewError("");
        try {
            await reviewStudentRequest(selected, reviewer, decision);
            setSelected(null);
            setFeedback(decision === "approved" ? "Request approved. The student profile was updated." : "Request declined.");
        } catch {
            setReviewError("Unable to complete this review. Reopen the request and check whether it is still pending.");
        } finally {
            setSaving(false);
        }
    }

    const stillPending = requests?.some((request) => request.id === selected?.id && request.submitted_on.isEqual(selected.submitted_on));
    const hasUnavailableOptions = options && selected && Object.entries(selected.changes).some(([field, value]) =>
        value !== null && !options[field as StudentField].some(({ id }) => id === value),
    );
    const isPending = selected?.status === "pending";
    const canReview = isPending && selected.id !== reviewer.uid && stillPending && !loadError && !saving;

    return (
        <>
            <FilterButtons label="Filter student requests by status" options={statusFilters} value={status} onChange={(next) => {
                if (next === status) return;
                setRequests(null);
                setLoadError(false);
                setFeedback("");
                setStatus(next);
            }} />
            {feedback && <p role="status" className="text-sm text-success-ink">{feedback}</p>}
            {loadError ? <p role="alert" className="text-sm text-danger-ink">Unable to load student requests.</p>
                : !requests ? <p role="status" className="text-sm text-muted">Loading requests…</p>
                : requests.length === 0 ? <p className="rounded-xl border border-line bg-surface p-5 text-sm text-muted">No requests match this status.</p>
                : (
                    <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
                        {requests.map((request) => (
                            <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                                <div className="min-w-0">
                                    <p className="wrap-anywhere font-medium">{lookupText(request.name) || request.email}</p>
                                    {lookupText(request.name) && <p className="wrap-anywhere text-sm text-muted">{request.email}</p>}
                                    {lookupText(request.student_id) && <p className="text-sm text-muted">Student number {lookupText(request.student_id)}</p>}
                                    {request.status !== "pending" && <ReviewAttribution label={request.status === "approved" ? "Approved" : "Declined"} uid={request.reviewed_by} time={request.reviewed_on} />}
                                </div>
                                <button type="button" className="rounded-lg border border-edge px-3 py-2 text-sm font-medium text-info-ink hover:bg-info"
                                    aria-haspopup="dialog" onClick={() => { setSelected(request); setFeedback(""); setReviewError(""); }}>
                                    {request.status === "pending" ? "Review request" : "View request"}
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            {selected && (
                <SideDrawer
                    title={isPending ? "Review student details" : "View student request"}
                    onClose={() => setSelected(null)}
                    closeLabel="Close"
                    dismissible={!saving}
                    feedback={reviewError && <p role="alert" className="mb-3 text-danger-ink">{reviewError}</p>}
                    actions={isPending && (
                        <>
                            <button type="button" disabled={!canReview} onClick={() => void review("rejected")}
                                className="rounded-lg border border-edge bg-surface px-3 py-2 font-medium text-muted hover:bg-raised disabled:opacity-50">Decline</button>
                            <button type="button" disabled={!canReview || !options || Boolean(hasUnavailableOptions)} onClick={() => void review("approved")}
                                className="rounded-lg bg-primary px-3 py-2 font-medium text-white hover:bg-primary-hover disabled:opacity-50">
                                {saving ? "Saving…" : "Approve"}
                            </button>
                        </>
                    )}
                >
                    <div className="space-y-4 p-5 sm:p-6">
                        <div>
                            <p className="wrap-anywhere font-semibold">{lookupText(selected.name) || selected.email}</p>
                            {lookupText(selected.name) && <p className="wrap-anywhere text-muted">{selected.email}</p>}
                            {lookupText(selected.student_id) && <p className="text-muted">Student number {lookupText(selected.student_id)}</p>}
                            {!isPending && <ReviewAttribution label={selected.status === "approved" ? "Approved" : "Declined"} uid={selected.reviewed_by} time={selected.reviewed_on} />}
                        </div>
                        {options ? <StudentRequestDetails changes={selected.changes} options={options} />
                            : optionError ? <p role="alert" className="text-danger-ink">Unable to load student options.</p>
                            : <p role="status" className="text-muted">Loading requested changes…</p>}
                        {isPending && hasUnavailableOptions && <p role="alert" className="text-danger-ink">A requested option is no longer available. Decline the request so the student can select a current option.</p>}
                        {isPending && selected.id === reviewer.uid && <p className="text-muted">Another manager or admin must review your request.</p>}
                        {isPending && !stillPending && <p role="status" className="text-muted">This request is no longer pending.</p>}
                    </div>
                </SideDrawer>
            )}
        </>
    );
}

export default function StudentRequestsPage() {
    const { user } = useAuth();
    return (
        <>
            <main className="console-page space-y-6">
                <h1 className="console-heading">Student requests</h1>
                {user && <StudentRequests key={user.uid} reviewer={user} />}
            </main>
        </>
    );
}
