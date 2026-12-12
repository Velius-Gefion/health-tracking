import { db } from "@/src/config/firebase";
import { collection, doc, onSnapshot, orderBy, query, runTransaction, serverTimestamp, where, type Timestamp } from "firebase/firestore";
import { recordStaffIdentity, type StaffActor } from "./staffAttribution";

export const concernStatuses = [
    { value: "pending", label: "Pending" },
    { value: "reviewing", label: "Reviewing" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" },
] as const;

export type ConcernStatus = (typeof concernStatuses)[number]["value"];

export interface Concern {
    id: string;
    user_id: string;
    student_id: string | null;
    message: string;
    status: ConcernStatus | null;
    created_on: string | null;
    updated_on?: Timestamp | string | null;
    last_reply_id?: string;
}

export interface ConcernReply {
    id: string;
    message: string;
    created_on: Timestamp;
    author_id?: string;
}

function concernTimestamp(concern: Concern): number {
    const createdOn = Date.parse(concern.created_on ?? "");
    return Number.isFinite(createdOn) ? createdOn : -Infinity;
}

export function newestConcernFirst(a: Concern, b: Concern): number {
    const aTimestamp = concernTimestamp(a);
    const bTimestamp = concernTimestamp(b);
    return aTimestamp === bTimestamp ? 0 : bTimestamp - aTimestamp;
}

export function watchUserConcerns(userId: string, onChange: (concerns: Concern[]) => void, onError: () => void) {
    return watchConcerns(onChange, onError, userId);
}

export function watchConcerns(onChange: (concerns: Concern[]) => void, onError: () => void, userId?: string) {
    const source = collection(db, "concerns");
    const concerns = userId ? query(source, where("user_id", "==", userId)) : source;
    return onSnapshot(concerns, (snapshot) => {
        const entries = snapshot.docs.map((entry) => ({ ...entry.data({ serverTimestamps: "estimate" }), id: entry.id }) as Concern);
        onChange(entries.sort(newestConcernFirst));
    }, onError);
}

export function watchConcernReplies(concernId: string, onChange: (replies: ConcernReply[]) => void, onError: () => void) {
    const replies = query(collection(db, "concerns", concernId, "replies"), orderBy("created_on"));
    return onSnapshot(replies, (snapshot) => {
        onChange(snapshot.docs.map((entry) => ({ ...entry.data({ serverTimestamps: "estimate" }), id: entry.id }) as ConcernReply));
    }, onError);
}

export async function updateConcern(concern: Concern, status: ConcernStatus | null, reply: string, actor: StaffActor) {
    const message = reply.trim();
    if (message.length > 2000) throw new Error("Enter a reply of up to 2,000 characters.");

    const statusChanged = status !== null && status !== (concern.status ?? null);
    if (!statusChanged && !message) return;

    const concernRef = doc(db, "concerns", concern.id);
    const replyRef = message ? doc(collection(concernRef, "replies")) : null;
    const timestamp = serverTimestamp();

    await runTransaction(db, async (transaction) => {
        const current = (await transaction.get(concernRef)).data();
        if (!current) throw new Error("This concern no longer exists.");

        const currentStatus = current.status ?? null;
        if (statusChanged && currentStatus !== (concern.status ?? null) && currentStatus !== status) {
            throw new Error("Another reviewer changed this status. Reopen the concern before saving.");
        }

        const statusUpdate = statusChanged && status !== currentStatus ? { status } : {};
        if (replyRef) {
            await recordStaffIdentity(transaction, actor);
            transaction.set(replyRef, { message, created_on: timestamp, author_id: actor.uid });
            transaction.update(concernRef, { ...statusUpdate, updated_on: timestamp, last_reply_id: replyRef.id });
        } else if (statusUpdate.status) {
            transaction.update(concernRef, { ...statusUpdate, updated_on: timestamp });
        }
    });
}
