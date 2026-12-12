import { db } from "@/src/config/firebase";
import { collection, getDocs } from "firebase/firestore";

export const studentFields = [
    { key: "categoryId", labelKey: "categoryLabel", field: "student_category_id", collection: "studentCategory", label: "Category" },
    { key: "gradeId", labelKey: "grade", field: "student_year_level_id", collection: "studentYearLevel", label: "Year level" },
    { key: "strandId", labelKey: "strand", field: "student_strand_id", collection: "studentStrand", label: "Strand" },
] as const;

export type StudentField = (typeof studentFields)[number]["field"];
export type StudentLookupCollection = (typeof studentFields)[number]["collection"];
export type StudentLookup = ReturnType<typeof readStudentLookup>;
export type StudentOption = { id: string; label: string; category: StudentCategory | null };

export function lookupText(value: unknown) {
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    return typeof value === "string" ? value.trim() || null : null;
}

export function getCategory(value: string | null | undefined): StudentCategory | null {
    switch (value?.toLowerCase()) {
        case "junior":
        case "junior high":
        case "junior high school":
        case "jhs":
            return "junior";
        case "senior":
        case "senior high":
        case "senior high school":
        case "shs":
            return "senior";
        default:
            return null;
    }
}

export function readStudentLookup(data: { name?: unknown; code?: unknown; year?: unknown } | undefined) {
    return { name: lookupText(data?.name), code: lookupText(data?.code), year: lookupText(data?.year) };
}

export function lookupLabel(collectionName: StudentLookupCollection, lookup: StudentLookup) {
    if (lookup.name) return lookup.name;
    if (collectionName === "studentYearLevel" && lookup.year) return `Grade ${lookup.year}`;
    return lookup.code;
}

export async function listStudentOptions(collectionName: StudentLookupCollection): Promise<StudentOption[]> {
    const snapshot = await getDocs(collection(db, collectionName));
    const choices = snapshot.docs.flatMap((entry) => {
        const lookup = readStudentLookup(entry.data());
        const label = lookupLabel(collectionName, lookup);
        return label ? [{ id: entry.id, label, category: getCategory(lookup.code) ?? getCategory(lookup.name) }] : [];
    });
    return choices.sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
}

export async function loadStudentOptions() {
    const [categories, yearLevels, strands] = await Promise.all([
        listStudentOptions("studentCategory"), listStudentOptions("studentYearLevel"), listStudentOptions("studentStrand"),
    ]);
    return { student_category_id: categories, student_year_level_id: yearLevels, student_strand_id: strands };
}

export type StudentOptions = Awaited<ReturnType<typeof loadStudentOptions>>;
