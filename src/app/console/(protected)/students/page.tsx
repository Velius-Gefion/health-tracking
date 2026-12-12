"use client";

import { useAuth } from "@/src/component/AuthProvider";
import ConcernCard from "@/src/component/ConcernCard";
import FilterButtons from "@/src/component/FilterButtons";
import SearchField from "@/src/component/SearchField";
import SideDrawer from "@/src/component/SideDrawer";
import { db } from "@/src/config/firebase";
import { watchUserConcerns, type Concern } from "@/src/features/concern";
import { getCollectionDocumentId } from "@/src/features/firestoreLookup";
import { getCategory, listStudentOptions, lookupLabel, lookupText, readStudentLookup, studentFields, type StudentLookup, type StudentLookupCollection, type StudentOption } from "@/src/features/studentOptions";
import { collection, doc, getDoc, getDocs, updateDoc } from "firebase/firestore";
import { type FormEvent, useEffect, useState } from "react";

type StudentListEntry = Pick<StudentProfile, "id" | "name" | "email" | "student_id"> & {
    category: StudentCategory | null;
    categoryLabel: string | null;
    categoryId: string | null;
    grade: string | null;
    gradeId: string | null;
    strand: string | null;
    strandId: string | null;
};

const categories = [
    { value: "all", label: "All" },
    { value: "junior", label: "Junior high" },
    { value: "senior", label: "Senior high" },
] as const;

const drawerViews = [
    { value: "details", label: "Details" },
    { value: "history", label: "Concern history" },
] as const;

const grades: readonly StudentGrade[] = ["7", "8", "9", "10", "11", "12"];
const strands: readonly StudentStrand[] = ["ABM", "STEM", "HUMMS"];

type StudentFieldKey = (typeof studentFields)[number]["key"];
type StudentDraft = Record<StudentFieldKey | "name" | "student_id", string>;
const inlineValue = "__inline_value__";
const inputClassName = "w-full rounded-lg border border-edge bg-surface px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus disabled:opacity-60";

function studentDraft(student: StudentListEntry): StudentDraft {
    return {
        name: student.name ?? "",
        student_id: student.student_id,
        categoryId: student.categoryId ?? (student.categoryLabel ? inlineValue : ""),
        gradeId: student.gradeId ?? (student.grade ? inlineValue : ""),
        strandId: student.strandId ?? (student.strand ? inlineValue : ""),
    };
}

function ConcernHistory({ student }: { student: StudentListEntry }) {
    const [concerns, setConcerns] = useState<Concern[] | null>(null);
    const [loadError, setLoadError] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => watchUserConcerns(student.id, setConcerns, () => setLoadError(true)), [student.id, attempt]);

    return (
        <section className="space-y-3 p-5 sm:p-6" aria-label="Concern history">
            <p className="wrap-anywhere font-medium">{student.name || student.email || student.student_id}</p>
            {loadError ? (
                <div className="space-y-2 rounded-xl border border-danger-line bg-danger p-4">
                    <p role="alert" className="text-danger-ink">Couldn’t load this student’s concerns.</p>
                    <button type="button" className="font-medium text-info-ink underline" onClick={() => {
                        setConcerns(null);
                        setLoadError(false);
                        setAttempt((current) => current + 1);
                    }}>Try again</button>
                </div>
            ) : concerns === null ? (
                <p role="status" className="text-muted">Loading concern history…</p>
            ) : concerns.length === 0 ? (
                <p className="rounded-xl border border-dashed border-edge p-4 text-muted">This student has no recorded concerns.</p>
            ) : (
                <ul aria-label="Concerns, newest first">
                    {concerns.map((concern) => <li key={concern.id}><ConcernCard concern={concern} showStaffNames /></li>)}
                </ul>
            )}
        </section>
    );
}

function StudentDetails({ student, onClose, onSave }: {
    student: StudentListEntry;
    onClose: () => void;
    onSave: (student: StudentListEntry) => void;
}) {
    const [view, setView] = useState<(typeof drawerViews)[number]["value"]>("details");
    const [draft, setDraft] = useState(() => studentDraft(student));
    const [options, setOptions] = useState<Partial<Record<StudentFieldKey, StudentOption[]>>>({});
    const [optionError, setOptionError] = useState(false);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null);

    useEffect(() => {
        let active = true;
        for (const field of studentFields) {
            void listStudentOptions(field.collection).then((choices) => {
                if (active) setOptions((current) => ({ ...current, [field.key]: choices }));
            }).catch(() => { if (active) setOptionError(true); });
        }
        return () => { active = false; };
    }, []);

    const original = studentDraft(student);
    const hasChanges = draft.name.trim() !== original.name || draft.student_id.trim() !== original.student_id ||
        studentFields.some(({ key }) => draft[key] !== original[key]);

    function changeField(field: keyof StudentDraft, value: string) {
        setDraft((current) => ({ ...current, [field]: value }));
        setFeedback(null);
    }

    async function saveDetails(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (view !== "details" || saving || !hasChanges) return;

        const changes: Record<string, string | null> = {};
        const updated = { ...student };
        const name = draft.name.trim();
        const studentNumber = draft.student_id.trim();
        if (name !== original.name) changes.name = updated.name = name || null;
        if (studentNumber !== original.student_id) {
            changes.student_id = studentNumber || null;
            updated.student_id = studentNumber;
        }

        for (const { key, labelKey, field } of studentFields) {
            if (draft[key] === original[key]) continue;
            const choice = options[key]?.find(({ id }) => id === draft[key]);
            if (draft[key] && !choice) {
                setFeedback({ error: true, text: "Select an available option before saving." });
                return;
            }

            changes[field] = updated[key] = choice?.id ?? null;
            updated[labelKey] = choice?.label ?? null;
            if (key === "categoryId") updated.category = choice?.category ?? null;
        }

        setSaving(true);
        setFeedback(null);
        try {
            await updateDoc(doc(db, "userProfile", student.id), changes);
            onSave(updated);
            setDraft(studentDraft(updated));
            setFeedback({ error: false, text: "Student details updated." });
        } catch {
            setFeedback({ error: true, text: "Couldn’t save student details. Please try again." });
        } finally {
            setSaving(false);
        }
    }

    return (
        <SideDrawer
            title="Student details"
            onClose={onClose}
            onSubmit={saveDetails}
            closeLabel="Close"
            feedback={view === "details" && feedback && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "mb-3 text-danger-ink" : "mb-3 text-success-ink"}>{feedback.text}</p>}
            actions={view === "details" && (
                <button type="submit" disabled={saving || !hasChanges} className="rounded-lg bg-primary px-4 py-2 font-medium text-white hover:bg-primary-hover disabled:opacity-50">{saving ? "Saving?" : "Save changes"}</button>
            )}
        >
            <div className="px-5 pt-5 sm:px-6 sm:pt-6">
                <FilterButtons label="Student drawer view" options={drawerViews} value={view} onChange={setView} />
            </div>
            <div hidden={view !== "details"} className="space-y-4 p-5 sm:p-6">
                <label className="block space-y-1.5 font-medium">
                    <span className="block">Name</span>
                    <input value={draft.name} onChange={(event) => changeField("name", event.target.value)} disabled={saving} className={inputClassName} />
                </label>
                <label className="block space-y-1.5 font-medium">
                    <span className="block">Student number</span>
                    <input value={draft.student_id} onChange={(event) => changeField("student_id", event.target.value)} disabled={saving} className={inputClassName} />
                </label>
                <dl className="rounded-lg bg-subtle px-3 py-2">
                    <dt className="font-medium">Sign-in email</dt>
                    <dd className="wrap-anywhere text-muted">{student.email || "—"}</dd>
                </dl>
                {optionError && <p role="alert" className="text-danger-ink">Some choices couldn’t be loaded. Reopen the panel to try again.</p>}
                {studentFields.map(({ key, labelKey, label }) => {
                    const choices = options[key];
                    const currentValue = original[key];
                    const showCurrent = currentValue && !choices?.some(({ id }) => id === currentValue);
                    return (
                        <label key={key} className="block space-y-1.5 font-medium">
                            <span className="block">{label}</span>
                            <select value={draft[key]} onChange={(event) => changeField(key, event.target.value)} disabled={saving || !choices} className={inputClassName}>
                                <option value="">Unassigned</option>
                                {showCurrent && <option value={currentValue}>{student[labelKey] ?? "Current selection"}</option>}
                                {choices?.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
                            </select>
                        </label>
                    );
                })}
            </div>
            {view === "history" && <ConcernHistory student={student} />}
        </SideDrawer>
    );
}

function StudentList() {
    const [students, setStudents] = useState<StudentListEntry[] | null>(null);
    const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
    const [loadError, setLoadError] = useState<"profiles" | "lookups" | null>(null);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState<StudentCategory | "all">("all");

    useEffect(() => {
        let active = true;

        async function loadStudents() {
            try {
                const snapshot = await getDocs(collection(db, "userProfile"));
                const lookups = new Map<string, Promise<StudentLookup | null>>();
                let lookupFailed = false;

                function resolveLookup(collectionName: StudentLookupCollection, id: string | null) {
                    if (!id) return null;

                    const ref = doc(db, collectionName, id);
                    const cached = lookups.get(ref.path);
                    if (cached) return cached;

                    const lookup = getDoc(ref).then((document) => {
                        return readStudentLookup(document.data());
                    }).catch(() => {
                        lookupFailed = true;
                        return null;
                    });
                    lookups.set(ref.path, lookup);
                    return lookup;
                }

                const profiles = await Promise.all(snapshot.docs.map(async (profile): Promise<StudentListEntry | null> => {
                    const data = profile.data();
                    const studentId = lookupText(data.student_id === undefined ? data.student_number : data.student_id);
                    const inlineCategory = data.student_category_id === undefined ? getCategory(lookupText(data.category)) : null;
                    const inlineGrade = data.student_year_level_id === undefined ? grades.find((value) => value === lookupText(data.grade)) : null;
                    const inlineStrand = data.student_strand_id === undefined ? strands.find((value) => value === lookupText(data.strand)?.toUpperCase()) : null;
                    const categoryLink = data.student_category_id === undefined ? data.category_id ?? (inlineCategory ? null : data.category) : data.student_category_id;
                    const gradeLink = data.student_year_level_id === undefined ? data.year_level_id ?? data.grade_id ?? (inlineGrade ? null : data.grade) : data.student_year_level_id;
                    const strandLink = data.student_strand_id === undefined ? data.strand_id ?? (inlineStrand ? null : data.strand) : data.student_strand_id;
                    const categoryId = getCollectionDocumentId("studentCategory", categoryLink);
                    const gradeId = getCollectionDocumentId("studentYearLevel", gradeLink);
                    const strandId = getCollectionDocumentId("studentStrand", strandLink);
                    if (!studentId && !categoryId && !gradeId && !strandId && !inlineCategory && !inlineGrade && !inlineStrand) return null;

                    const [category, grade, strand] = await Promise.all([
                        resolveLookup("studentCategory", categoryId),
                        resolveLookup("studentYearLevel", gradeId),
                        resolveLookup("studentStrand", strandId),
                    ]);
                    const categoryCode = getCategory(category?.code) ?? getCategory(category?.name) ?? inlineCategory;

                    return {
                        id: profile.id,
                        name: typeof data.name === "string" ? data.name.trim() || null : null,
                        email: typeof data.email === "string" ? data.email : "",
                        student_id: studentId ?? "",
                        category: categoryCode,
                        categoryLabel: category?.name ?? categories.find(({ value }) => value === categoryCode)?.label ?? category?.code ?? null,
                        categoryId,
                        grade: (grade && lookupLabel("studentYearLevel", grade)) ?? inlineGrade ?? null,
                        gradeId,
                        strand: (strand && lookupLabel("studentStrand", strand)) ?? inlineStrand ?? null,
                        strandId,
                    };
                }));
                const entries = profiles.filter((profile) => profile !== null);

                if (active) {
                    if (lookupFailed) setLoadError("lookups");
                    setStudents(entries);
                }
            } catch {
                if (active) setLoadError("profiles");
            }
        }

        void loadStudents();
        return () => { active = false; };
    }, []);

    if (loadError === "profiles") return <p role="alert">Unable to load students.</p>;
    if (students === null) return <p role="status">Loading students…</p>;

    const selectedStudent = students.find((student) => student.id === selectedStudentId);
    const listedStudents = students.filter((student) => student.student_id ||
        studentFields.some(({ key, labelKey }) => student[key] || student[labelKey]));
    const searchText = search.trim().toLowerCase();
    const filteredStudents = listedStudents.filter((student) =>
        (category === "all" || student.category === category) &&
        [student.name ?? "", student.email, student.student_id].some((value) => value.toLowerCase().includes(searchText)),
    ).sort((a, b) => (a.name ?? a.email).localeCompare(b.name ?? b.email) || a.student_id.localeCompare(b.student_id));

    return (
        <div className="space-y-4">
            {loadError === "lookups" && <p role="alert" className="text-sm text-warning-ink">Some student details couldn’t be loaded.</p>}
            <div className="flex flex-wrap items-center gap-3">
                <SearchField label="Search students by name, email, or student number" placeholder="Search name, email, or student number" value={search} onChange={setSearch} className="w-full sm:w-80" />
                <FilterButtons label="Filter students by category" options={categories} value={category} onChange={setCategory} />
            </div>

            <div className="overflow-x-auto rounded-lg border border-line bg-surface">
                <table aria-label="Student profiles" className="w-full text-left text-sm">
                    <thead className="bg-subtle">
                        <tr>
                            <th scope="col" className="px-4 py-3">Name</th>
                            <th scope="col" className="whitespace-nowrap px-4 py-3">Student number</th>
                            <th scope="col" className="px-4 py-3">Email</th>
                            <th scope="col" className="px-4 py-3">Category</th>
                            <th scope="col" className="px-4 py-3">Grade</th>
                            <th scope="col" className="px-4 py-3">Strand</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                        {filteredStudents.map((student) => (
                            <tr key={student.id} className="cursor-pointer hover:bg-subtle focus-within:bg-subtle" onClick={(event) => {
                                event.currentTarget.querySelector("button")?.focus();
                                setSelectedStudentId(student.id);
                            }}>
                                <th scope="row" className="px-4 py-3 font-medium">
                                    <button type="button" aria-haspopup="dialog" aria-label={`Edit ${student.name || student.email || student.student_id || "student details"}`} className="rounded-sm text-left text-info-ink focus-visible:outline-2 focus-visible:outline-offset-4">
                                        {student.name || "—"}
                                    </button>
                                </th>
                                <td className="px-4 py-3 tabular-nums">{student.student_id || "—"}</td>
                                <td className="px-4 py-3">{student.email || "—"}</td>
                                <td className="whitespace-nowrap px-4 py-3">{student.categoryLabel ?? "—"}</td>
                                <td className="px-4 py-3">{student.grade ?? "—"}</td>
                                <td className="px-4 py-3">{student.strand ?? "—"}</td>
                            </tr>
                        ))}
                        {filteredStudents.length === 0 && (
                            <tr>
                                <td colSpan={6} className="px-4 py-6 text-center text-muted">
                                    <span role="status">{listedStudents.length === 0 ? "No student profiles found." : "No students match your search or filter."}</span>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            {selectedStudent && (
                <StudentDetails
                    key={selectedStudent.id}
                    student={selectedStudent}
                    onClose={() => setSelectedStudentId(null)}
                    onSave={(updated) => setStudents((current) => current?.map((student) => student.id === updated.id ? updated : student) ?? null)}
                />
            )}
        </div>
    );
}

export default function Students() {
    const { user } = useAuth();

    return (
        <>
            <main className="console-page space-y-6">
                <h1 className="console-heading">Student List</h1>
                <p className="mb-4 mt-1 text-sm text-muted">Signed in as {user?.email}</p>
                {user && <StudentList key={user.uid} />}
            </main>
        </>
    );
}
