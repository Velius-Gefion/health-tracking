import { db } from "@/src/config/firebase";
import { collection, doc, onSnapshot, query, runTransaction, serverTimestamp, where, type Timestamp } from "firebase/firestore";
import type { StudentField } from "./studentOptions";

export type StudentChanges = Partial<Record<StudentField, string | null>>;
type Decision = "approved" | "rejected";

export type StudentProfileRequest = {
    id: string;
    email: string;
    name: unknown;
    student_id: unknown;
    changes: StudentChanges;
    status: "pending" | Decision;
    submitted_on: Timestamp;
};

const requestCollection = "studentProfileRequests";

export function watchOwnStudentRequest(uid: string, onChange: (request: StudentProfileRequest | null) => void, onError: () => void) {
    return onSnapshot(doc(db, requestCollection, uid), (snapshot) => {
        onChange(snapshot.exists() ? { ...snapshot.data(), id: snapshot.id } as StudentProfileRequest : null);
    }, onError);
}

export function watchPendingStudentRequests(onChange: (requests: StudentProfileRequest[]) => void, onError: () => void) {
    return onSnapshot(query(collection(db, requestCollection), where("status", "==", "pending")), (snapshot) => {
        const requests = snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id }) as StudentProfileRequest);
        requests.sort((a, b) => b.submitted_on.toMillis() - a.submitted_on.toMillis());
        onChange(requests);
    }, onError);
}

export async function submitStudentRequest(uid: string, email: string, changes: StudentChanges) {
    const requestRef = doc(db, requestCollection, uid);
    const profileRef = doc(db, "userProfile", uid);
    await runTransaction(db, async (transaction) => {
        const current = await transaction.get(requestRef);
        if (current.get("status") === "pending") throw new Error("A request is already pending review.");
        const profile = (await transaction.get(profileRef)).data();
        if (!profile) throw new Error("Your account profile is missing.");

        transaction.set(requestRef, {
            email,
            name: profile.name ?? null,
            student_id: profile.student_id === undefined ? profile.student_number ?? null : profile.student_id,
            changes,
            status: "pending",
            submitted_on: serverTimestamp(),
        });
    });
}

export async function reviewStudentRequest(request: StudentProfileRequest, reviewerId: string, decision: Decision) {
    const requestRef = doc(db, requestCollection, request.id);
    await runTransaction(db, async (transaction) => {
        const current = (await transaction.get(requestRef)).data() as Omit<StudentProfileRequest, "id"> | undefined;
        if (current?.status !== "pending" || !current.submitted_on.isEqual(request.submitted_on)) {
            throw new Error("This request has changed. Open the latest request to review it.");
        }

        if (decision === "approved") {
            transaction.update(doc(db, "userProfile", request.id), current.changes);
        }
        transaction.update(requestRef, { status: decision, reviewed_by: reviewerId, reviewed_on: serverTimestamp() });
    });
}
