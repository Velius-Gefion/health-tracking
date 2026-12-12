"use client";

import { db } from "@/src/config/firebase";
import { getCollectionDocumentId } from "@/src/features/firestoreLookup";
import { loadStudentOptions, lookupText, studentFields, type StudentOptions } from "@/src/features/studentOptions";
import { submitStudentRequest, watchOwnStudentRequest, type StudentChanges, type StudentProfileRequest } from "@/src/features/studentProfileRequest";
import { doc, onSnapshot, updateDoc, type DocumentData } from "firebase/firestore";
import { type FormEvent, useEffect, useState } from "react";
import { useAuth } from "./AuthProvider";
import NavBar from "./NavBar";
import StudentRequestDetails from "./StudentRequestDetails";

const personalFields = [
    { key: "name", label: "Full name", maxLength: 120, autoComplete: "name" },
    { key: "phone", label: "Phone", maxLength: 32, autoComplete: "tel" },
    { key: "student_id", label: "Student number", maxLength: 40, autoComplete: "off" },
] as const;

const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-950 focus-visible:outline-2 focus-visible:outline-sky-700 disabled:bg-slate-100";
const buttonClass = "rounded-lg bg-sky-800 px-4 py-2 font-medium text-white hover:bg-sky-900 disabled:opacity-50";
const sectionClass = "space-y-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6";
const clearSelection = "__clear__";

type PersonalDraft = Partial<Record<(typeof personalFields)[number]["key"], string>>;
type Feedback = { message: string; error?: boolean };

function FormFeedback({ feedback }: { feedback: Feedback | null }) {
    if (!feedback) return null;
    return <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "text-sm text-red-700" : "text-sm text-teal-800"}>{feedback.message}</p>;
}

function AccountDetails({ uid, email }: { uid: string; email: string }) {
    const [profile, setProfile] = useState<DocumentData | null>(null);
    const [profileError, setProfileError] = useState("");
    const [options, setOptions] = useState<StudentOptions | null>(null);
    const [request, setRequest] = useState<StudentProfileRequest | null | undefined>();
    const [studentError, setStudentError] = useState("");
    const [personal, setPersonal] = useState<PersonalDraft>({});
    const [changes, setChanges] = useState<StudentChanges>({});
    const [saving, setSaving] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [personalFeedback, setPersonalFeedback] = useState<Feedback | null>(null);
    const [requestFeedback, setRequestFeedback] = useState<Feedback | null>(null);

    useEffect(() => onSnapshot(doc(db, "userProfile", uid), (snapshot) => {
        if (snapshot.exists()) setProfile(snapshot.data());
        else setProfileError("Your account profile is missing.");
    }, () => setProfileError("Unable to load your account profile.")), [uid]);

    useEffect(() => watchOwnStudentRequest(uid, setRequest, () => setStudentError("Unable to load your student detail request.")), [uid]);

    useEffect(() => {
        let active = true;
        void loadStudentOptions().then((choices) => {
            if (active) setOptions(choices);
        }).catch(() => {
            if (active) setStudentError("Unable to load the student options.");
        });
        return () => { active = false; };
    }, []);

    if (profileError) return <p role="alert" className="text-red-700">{profileError}</p>;
    if (!profile) return <p role="status" className="text-slate-600">Loading your account…</p>;

    const personalValues = {
        name: lookupText(profile.name) ?? "",
        phone: lookupText(profile.phone) ?? "",
        student_id: lookupText(profile.student_id === undefined ? profile.student_number : profile.student_id) ?? "",
    };
    const personalUpdates: Record<string, string | null> = {};
    for (const { key } of personalFields) {
        const value = personal[key]?.trim();
        if (value !== undefined && value !== personalValues[key]) personalUpdates[key] = value || null;
    }

    const approved = {
        student_category_id: profile.student_category_id === undefined ? profile.category_id ?? profile.category : profile.student_category_id,
        student_year_level_id: profile.student_year_level_id === undefined ? profile.year_level_id ?? profile.grade_id ?? profile.grade : profile.student_year_level_id,
        student_strand_id: profile.student_strand_id === undefined ? profile.strand_id ?? profile.strand : profile.student_strand_id,
    };
    const pending = request?.status === "pending";

    async function savePersonalDetails(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (saving || !Object.keys(personalUpdates).length) return;
        setSaving(true);
        setPersonalFeedback(null);
        try {
            await updateDoc(doc(db, "userProfile", uid), personalUpdates);
            setPersonal({});
            setPersonalFeedback({ message: "Personal details saved." });
        } catch {
            setPersonalFeedback({ message: "Unable to save your personal details. Please try again.", error: true });
        } finally {
            setSaving(false);
        }
    }

    async function requestStudentDetails(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting || pending || request === undefined || !Object.keys(changes).length) return;
        setSubmitting(true);
        setRequestFeedback(null);
        try {
            await submitStudentRequest(uid, email, changes);
            setChanges({});
        } catch {
            setRequestFeedback({ message: "Unable to submit your request. Check for a pending request and try again.", error: true });
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <>
            <form className={sectionClass} onSubmit={savePersonalDetails}>
                <h2 className="text-lg font-semibold">Personal details</h2>
                <dl className="text-sm">
                    <dt className="font-medium text-slate-600">Sign-in email</dt>
                    <dd className="wrap-anywhere">{email || "—"}</dd>
                </dl>
                <fieldset disabled={saving} className="grid gap-4 sm:grid-cols-2">
                    {personalFields.map(({ key, label, maxLength, autoComplete }) => (
                        <label key={key} className="grid gap-1 text-sm font-medium">
                            {label}
                            <input type={key === "phone" ? "tel" : "text"} autoComplete={autoComplete} maxLength={maxLength}
                                value={personal[key] ?? personalValues[key]} className={inputClass}
                                onChange={(event) => { setPersonal({ ...personal, [key]: event.target.value }); setPersonalFeedback(null); }} />
                        </label>
                    ))}
                </fieldset>
                <FormFeedback feedback={personalFeedback} />
                <button type="submit" className={buttonClass} disabled={saving || !Object.keys(personalUpdates).length}>{saving ? "Saving…" : "Save personal details"}</button>
            </form>
            <form className={sectionClass} onSubmit={requestStudentDetails}>
                <div>
                    <h2 className="text-lg font-semibold">Student details</h2>
                    <p className="mt-1 text-sm text-slate-600">Changes to your category, year level, or strand require approval from a manager or admin.</p>
                </div>
                {request && (
                    <p role="status" className="rounded-lg bg-slate-100 px-4 py-3 text-sm text-slate-800">
                        {pending ? "Your request is pending review." : request.status === "approved" ? "Your latest request was approved." : "Your latest request was declined. You can submit another request."}
                    </p>
                )}
                <fieldset disabled={submitting || pending || !options || request === undefined || Boolean(studentError)} className="grid gap-4 sm:grid-cols-3">
                    {studentFields.map(({ field, label, collection }) => {
                        const current = approved[field];
                        const currentId = getCollectionDocumentId(collection, current);
                        const currentLabel = options?.[field].find(({ id }) => id === currentId)?.label
                            ?? (typeof current === "string" && current === profile[field] ? "Option unavailable" : lookupText(current));
                        const value = changes[field];

                        return (
                            <label key={field} className="grid content-start gap-1 text-sm font-medium">
                                {label}
                                <span className="wrap-anywhere font-normal text-slate-600">Current value {currentLabel ?? "—"}</span>
                                <select className={inputClass} value={value === null ? clearSelection : value ?? ""} onChange={(event) => {
                                    const next = event.target.value;
                                    setChanges((previous) => {
                                        const updated = { ...previous };
                                        if (!next) delete updated[field];
                                        else updated[field] = next === clearSelection ? null : next;
                                        return updated;
                                    });
                                    setRequestFeedback(null);
                                }}>
                                    <option value="">Keep current value</option>
                                    {current != null && <option value={clearSelection}>Remove current value</option>}
                                    {options?.[field].filter(({ id }) => id !== currentId).map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
                                </select>
                            </label>
                        );
                    })}
                </fieldset>
                {pending && options && <StudentRequestDetails changes={request.changes} options={options} />}
                {studentError ? <p role="alert" className="text-sm text-red-700">{studentError}</p>
                    : (!options || request === undefined) && <p role="status" className="text-sm text-slate-600">Loading student details…</p>}
                <FormFeedback feedback={requestFeedback} />
                {!pending && <button type="submit" className={buttonClass} disabled={submitting || !options || request === undefined || Boolean(studentError) || !Object.keys(changes).length}>{submitting ? "Submitting…" : "Submit for approval"}</button>}
            </form>
        </>
    );
}

export default function AccountView() {
    const { user } = useAuth();
    return (
        <>
            <NavBar />
            <main className="mx-auto grid max-w-3xl gap-5 p-4 text-slate-950 sm:p-6">
                <h1 className="text-2xl font-semibold">Account</h1>
                {user && <AccountDetails key={user.uid} uid={user.uid} email={user.email ?? ""} />}
            </main>
        </>
    );
}
