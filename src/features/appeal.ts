import { db } from "@/src/config/firebase";
import { collection, doc, getDocs, limit, onSnapshot, query, runTransaction, where } from "firebase/firestore";
import { findActiveUserStatusId } from "./userStatus";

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
}

export function watchAppeals(userId: string | undefined, onChange: (appeals: Appeal[]) => void, onError: () => void) {
    const appeals = collection(db, "appeal");
    const source = userId ? query(appeals, where("user_id", "==", userId)) : appeals;
    return onSnapshot(source, (snapshot) => {
        const entries = snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id }) as Appeal);
        entries.sort((a, b) => (Date.parse(b.created_on ?? "") || 0) - (Date.parse(a.created_on ?? "") || 0));
        onChange(entries);
    }, onError);
}

export async function reviewAppeal(appeal: Appeal, action: { reply: string } | { unban: true }) {
    const activeStatusId = "unban" in action ? await findActiveUserStatusId() : null;
    if ("unban" in action && !activeStatusId) throw new Error("No Active status was found in the Firestore userStatus collection.");

    let fallbackUserId: string | undefined;
    if (!appeal.user_id) {
        const matches = await getDocs(query(collection(db, "userProfile"), where("email", "==", appeal.email), limit(2)));
        if (matches.size !== 1) throw new Error("This older appeal could not be matched to a single user profile.");
        fallbackUserId = matches.docs[0].id;
    }

    const appealRef = doc(db, "appeal", appeal.id);
    await runTransaction(db, async (transaction) => {
        const current = (await transaction.get(appealRef)).data() as Omit<Appeal, "id"> | undefined;
        if (!current) throw new Error("This appeal no longer exists.");
        const userId = current.user_id ?? fallbackUserId;
        if (!userId) throw new Error("This appeal has no linked user profile.");

        const profileRef = doc(db, "userProfile", userId);
        const profile = (await transaction.get(profileRef)).data();
        if (!profile || (!current.user_id && profile.email !== current.email)) {
            throw new Error("This appeal could not be matched to a user profile.");
        }

        if (activeStatusId) {
            const status = { status: activeStatusId };
            transaction.update(profileRef, profile.status_id === undefined ? status : { ...status, status_id: activeStatusId });
            transaction.update(appealRef, { user_id: userId, status: "accepted" });
        } else if ("reply" in action) {
            if (current.replied_on !== appeal.replied_on || current.reply !== appeal.reply) {
                throw new Error("A reply changed while you were editing. Reopen the appeal to see the latest reply.");
            }
            transaction.update(appealRef, { user_id: userId, reply: action.reply, replied_on: new Date().toISOString() });
        }
    });
}
