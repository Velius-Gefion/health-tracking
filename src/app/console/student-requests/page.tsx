"use client";

import { useAuth } from "@/src/component/AuthProvider";
import SideDrawer from "@/src/component/SideDrawer";
import Sidebar from "@/src/component/SideBar";
import StudentRequestDetails from "@/src/component/StudentRequestDetails";
import { loadStudentOptions, lookupText, type StudentField, type StudentOptions } from "@/src/features/studentOptions";
import { reviewStudentRequest, watchPendingStudentRequests, type StudentProfileRequest } from "@/src/features/studentProfileRequest";
import { useEffect, useState } from "react";

function StudentRequests({ reviewerId }: { reviewerId: string }) {
    const [requests, setRequests] = useState<StudentProfileRequest[] | null>(null);
    const [options, setOptions] = useState<StudentOptions | null>(null);
    const [selected, setSelected] = useState<StudentProfileRequest | null>(null);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState(false);
    const [optionError, setOptionError] = useState(false);
    const [reviewError, setReviewError] = useState("");
    const [feedback, setFeedback] = useState("");

    useEffect(() => watchPendingStudentRequests(setRequests, () => setLoadError(true)), []);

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
        if (!selected || selected.id === reviewerId || saving) return;
        setSaving(true);
        setReviewError("");
        try {
            await reviewStudentRequest(selected, reviewerId, decision);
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
    const canReview = selected && selected.id !== reviewerId && stillPending && !loadError && !saving;

    return (
        <>
            {feedback && <p role="status" className="text-sm text-teal-800">{feedback}</p>}
            {loadError ? <p role="alert" className="text-sm text-red-700">Unable to load student requests.</p>
                : !requests ? <p role="status" className="text-sm text-slate-600">Loading requests…</p>
                : requests.length === 0 ? <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">No student requests are pending.</p>
                : (
                    <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                        {requests.map((request) => (
                            <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                                <div className="min-w-0">
                                    <p className="wrap-anywhere font-medium">{lookupText(request.name) || request.email}</p>
                                    {lookupText(request.name) && <p className="wrap-anywhere text-sm text-slate-600">{request.email}</p>}
                                    {lookupText(request.student_id) && <p className="text-sm text-slate-600">Student number {lookupText(request.student_id)}</p>}
                                </div>
                                <button type="button" className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-sky-800 hover:bg-sky-50"
                                    aria-haspopup="dialog" onClick={() => { setSelected(request); setFeedback(""); setReviewError(""); }}>
                                    Review request
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            {selected && (
                <SideDrawer
                    title="Review student details"
                    onClose={() => setSelected(null)}
                    closeLabel="Close"
                    dismissible={!saving}
                    feedback={reviewError && <p role="alert" className="mb-3 text-red-700">{reviewError}</p>}
                    actions={
                        <>
                            <button type="button" disabled={!canReview} onClick={() => void review("rejected")}
                                className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50">Decline</button>
                            <button type="button" disabled={!canReview || !options || Boolean(hasUnavailableOptions)} onClick={() => void review("approved")}
                                className="rounded-lg bg-sky-800 px-3 py-2 font-medium text-white hover:bg-sky-900 disabled:opacity-50">
                                {saving ? "Saving…" : "Approve"}
                            </button>
                        </>
                    }
                >
                    <div className="space-y-4 p-5 sm:p-6">
                        <div>
                            <p className="wrap-anywhere font-semibold">{lookupText(selected.name) || selected.email}</p>
                            {lookupText(selected.name) && <p className="wrap-anywhere text-slate-600">{selected.email}</p>}
                            {lookupText(selected.student_id) && <p className="text-slate-600">Student number {lookupText(selected.student_id)}</p>}
                        </div>
                        {options ? <StudentRequestDetails changes={selected.changes} options={options} />
                            : optionError ? <p role="alert" className="text-red-700">Unable to load student options.</p>
                            : <p role="status" className="text-slate-600">Loading requested changes…</p>}
                        {hasUnavailableOptions && <p role="alert" className="text-red-700">A requested option is no longer available. Decline the request so the student can select a current option.</p>}
                        {selected.id === reviewerId && <p className="text-slate-600">Another manager or admin must review your request.</p>}
                        {!stillPending && <p role="status" className="text-slate-600">This request is no longer pending.</p>}
                    </div>
                </SideDrawer>
            )}
        </>
    );
}

export default function StudentRequestsPage() {
    const { user } = useAuth();
    return (
        <div className="flex min-h-screen">
            <Sidebar />
            <main className="min-w-0 flex-1 space-y-4 p-4">
                <h1 className="text-2xl font-semibold">Student requests</h1>
                {user && <StudentRequests key={user.uid} reviewerId={user.uid} />}
            </main>
        </div>
    );
}
