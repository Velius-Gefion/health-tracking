"use client";

import ConcernCard from "@/src/component/ConcernCard";
import { useAuth } from "@/src/component/AuthProvider";
import FilterButtons from "@/src/component/FilterButtons";
import SideDrawer from "@/src/component/SideDrawer";
import { concernStatuses, updateConcern, watchConcerns, type Concern, type ConcernStatus } from "@/src/features/concern";
import type { StaffActor } from "@/src/features/staffAttribution";
import { FirebaseError } from "firebase/app";
import { type FormEvent, useEffect, useState } from "react";

type StatusFilter = ConcernStatus | "all" | "no-status";

const statusFilters: { value: StatusFilter; label: string }[] = [
    { value: "all", label: "All" },
    ...concernStatuses,
    { value: "no-status", label: "No status" },
];

function ReviewConcern({ concern, actor, onClose }: { concern: Concern; actor: StaffActor; onClose: () => void }) {
    const [status, setStatus] = useState<ConcernStatus | "">(concern.status ?? "");
    const [reply, setReply] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const canSave = Boolean(reply.trim() || (status && status !== concern.status));

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!canSave || saving) return;
        setSaving(true);
        setError("");
        try {
            await updateConcern(concern, status || null, reply, actor);
            onClose();
        } catch (error) {
            setError(error instanceof Error && !(error instanceof FirebaseError) ? error.message : "Unable to save this concern. Please try again.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <SideDrawer
            title="Review concern"
            onClose={onClose}
            onSubmit={save}
            dismissible={!saving}
            closeLabel="Close"
            feedback={error && <p role="alert" className="mb-3 text-danger-ink">{error}</p>}
            actions={
                <button type="submit" disabled={saving || !canSave} className="rounded-lg bg-primary px-4 py-2 font-medium text-white hover:bg-primary-hover disabled:opacity-50">
                    {saving ? "Saving…" : "Save changes"}
                </button>
            }
        >
            <div className="space-y-4 p-5 sm:p-6">
                <ConcernCard concern={concern} showStaffNames />
                <label className="block space-y-1.5 font-medium">
                    <span>Status</span>
                    <select value={status} disabled={saving} onChange={(event) => {
                        const choice = concernStatuses.find(({ value }) => value === event.target.value);
                        setStatus(choice?.value ?? "");
                        setError("");
                    }} className="block w-full rounded-lg border border-edge bg-surface px-3 py-2 focus-visible:outline-2 focus-visible:outline-focus">
                        {!concern.status && <option value="">No status</option>}
                        {concernStatuses.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                    </select>
                </label>
                <label className="block space-y-1.5 font-medium">
                    <span>Reply to the student</span>
                    <textarea value={reply} onChange={(event) => { setReply(event.target.value); setError(""); }} rows={5} maxLength={2000} disabled={saving}
                        className="block w-full resize-y rounded-lg border border-edge px-3 py-2 font-normal focus-visible:outline-2 focus-visible:outline-focus" />
                </label>
            </div>
        </SideDrawer>
    );
}

export default function Console() {
    const { user } = useAuth();
    const [concernList, setConcernList] = useState<Concern[] | null>(null);
    const [loadError, setLoadError] = useState(false);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [selected, setSelected] = useState<Concern | null>(null);

    useEffect(() => watchConcerns(setConcernList, () => setLoadError(true)), []);

    const filteredConcerns = concernList?.filter((concern) =>
        statusFilter === "all" || (concern.status ?? "no-status") === statusFilter,
    );

    return (
        <>
            {/* <NavBar/> */}
            <main className="console-page space-y-6">
                <h1 className="console-heading">Concerns</h1>
                <FilterButtons label="Filter concerns by status" options={statusFilters} value={statusFilter} onChange={setStatusFilter} />
                {loadError ? (
                    <p role="alert" className="text-sm text-danger-ink">Unable to load concerns.</p>
                ) : !filteredConcerns ? (
                    <p role="status" className="text-sm text-muted">Loading concerns…</p>
                ) : filteredConcerns.length === 0 ? (
                    <p role="status" className="rounded-lg border border-line bg-surface p-4 text-sm text-muted">
                        {statusFilter === "all" ? "No concerns found." : "No concerns match this status."}
                    </p>
                ) : (
                    <ul>
                        {filteredConcerns.map((concern) => (
                            <li key={concern.id}>
                                <ConcernCard concern={concern} showStaffNames actions={
                                    <button type="button" aria-haspopup="dialog" onClick={() => setSelected(concern)}
                                        className="rounded-lg border border-edge px-3 py-2 text-sm font-medium text-info-ink hover:bg-info focus-visible:outline-2 focus-visible:outline-focus">
                                        Review concern
                                    </button>
                                } />
                            </li>
                        ))}
                    </ul>
                )}
            </main>
            {selected && user && <ReviewConcern key={selected.id} concern={selected} actor={user} onClose={() => setSelected(null)} />}
        </>
    )
}
