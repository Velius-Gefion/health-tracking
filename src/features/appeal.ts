import { db } from "@/src/config/firebase";
import { addDoc, collection, doc, getDocs, limit, onSnapshot, orderBy, query, runTransaction, serverTimestamp, where, type Timestamp } from "firebase/firestore";
import { findActiveUserStatusId } from "./userStatus";
import { recordStaffIdentity, type StaffActor } from "./staffAttribution";

export type AppealStatus = "pending" | "rejected" | "accepted";

export interface Appeal {
    id: string;
    user_id?: string;
    status: AppealStatus;
    email: string;
    message: string;
    created_on: string | null;
    reply?: string;
    replied_on?: string;
    reviewed_by?: string;
    reviewed_on?: Timestamp | null;
}

type ReplyAuthor = "admin" | "appellant";

export interface AppealReply {
    id: string;
    author: ReplyAuthor;
    message: string;
    created_on: Timestamp;
    author_id?: string;
}

export function watchAppeals(userId: string | undefined, onChange: (appeals: Appeal[]) => void, onError: () => void) {
    const appeals = collection(db, "appeal");
    const source = userId ? query(appeals, where("user_id", "==", userId)) : appeals;
    return onSnapshot(source, (snapshot) => {
        const entries = snapshot.docs.map((entry) => ({ ...entry.data({ serverTimestamps: "estimate" }), id: entry.id }) as Appeal);
        entries.sort((a, b) => (Date.parse(b.created_on ?? "") || 0) - (Date.parse(a.created_on ?? "") || 0));
        onChange(entries);
    }, onError);
}

export function watchAppeal(appealId: string, onChange: (appeal: Appeal | null) => void, onError: () => void) {
    return onSnapshot(doc(db, "appeal", appealId), (snapshot) => {
        onChange(snapshot.exists() ? { ...snapshot.data({ serverTimestamps: "estimate" }), id: snapshot.id } as Appeal : null);
    }, onError);
}

export function watchAppealReplies(appealId: string, onChange: (replies: AppealReply[]) => void, onError: () => void) {
    const replies = query(collection(db, "appeal", appealId, "replies"), orderBy("created_on"));
    return onSnapshot(replies, (snapshot) => {
        onChange(snapshot.docs.map((entry) => ({ ...entry.data({ serverTimestamps: "estimate" }), id: entry.id }) as AppealReply));
    }, onError);
}

async function findLegacyAppealOwner(appeal: Appeal) {
    const matches = await getDocs(query(collection(db, "userProfile"), where("email", "==", appeal.email), limit(2)));
    if (matches.size !== 1) throw new Error("This older appeal could not be matched to a single user profile.");
    return matches.docs[0].id;
}

export async function sendAppealReply(appeal: Appeal, author: ReplyAuthor, message: string, actor?: StaffActor) {
    if (appeal.status === "accepted") throw new Error("This appeal has already been accepted.");
    const text = message.trim();
    if (!text || text.length > 2000) throw new Error("Enter a reply of up to 2,000 characters.");

    const appealRef = doc(db, "appeal", appeal.id);
    const replies = collection(appealRef, "replies");
    const reply = { author, message: text, created_on: serverTimestamp() };
    if (author !== "admin") {
        await addDoc(replies, reply);
        return;
    }
    if (!actor) throw new Error("Sign in as an administrator to reply.");

    const fallbackUserId = appeal.user_id ? undefined : await findLegacyAppealOwner(appeal);
    const replyRef = doc(replies);
    await runTransaction(db, async (transaction) => {
        const current = (await transaction.get(appealRef)).data();
        if (!current) throw new Error("This appeal no longer exists.");
        if (current.status === "accepted") throw new Error("This appeal has already been accepted.");
        await recordStaffIdentity(transaction, actor);
        if (!current.user_id) {
            if (!fallbackUserId || current.email !== appeal.email) throw new Error("This appeal changed. Reopen it to reply.");
            transaction.update(appealRef, { user_id: fallbackUserId });
        }
        transaction.set(replyRef, { ...reply, author_id: actor.uid });
    });
}

export async function unbanAppeal(appeal: Appeal, actor: StaffActor) {
    if (appeal.status === "accepted") throw new Error("This appeal has already been accepted.");
    const activeStatusId = await findActiveUserStatusId();
    if (!activeStatusId) throw new Error("No Active status was found in the Firestore userStatus collection.");

    const fallbackUserId = appeal.user_id ? undefined : await findLegacyAppealOwner(appeal);
    const appealRef = doc(db, "appeal", appeal.id);
    await runTransaction(db, async (transaction) => {
        const current = (await transaction.get(appealRef)).data() as Omit<Appeal, "id"> | undefined;
        if (!current) throw new Error("This appeal no longer exists.");
        if (current.status === "accepted") throw new Error("This appeal has already been accepted.");
        const userId = current.user_id ?? fallbackUserId;
        if (!userId) throw new Error("This appeal has no linked user profile.");

        const profileRef = doc(db, "userProfile", userId);
        const profile = (await transaction.get(profileRef)).data();
        if (!profile || (!current.user_id && profile.email !== current.email)) {
            throw new Error("This appeal could not be matched to a user profile.");
        }

        await recordStaffIdentity(transaction, actor);
        const status = { status: activeStatusId };
        transaction.update(profileRef, profile.status_id === undefined ? status : { ...status, status_id: activeStatusId });
        transaction.update(appealRef, { user_id: userId, status: "accepted", reviewed_by: actor.uid, reviewed_on: serverTimestamp() });
    });
}
