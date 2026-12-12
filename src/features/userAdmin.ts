import { auth, db } from "@/src/config/firebase";
import { FirebaseError } from "firebase/app";
import { doc, runTransaction } from "firebase/firestore";
import { getFunctions, httpsCallable } from "firebase/functions";
import { findUniqueDocumentIdByCode } from "./firestoreLookup";

const functions = getFunctions(auth.app);

export const createInvitedUser = httpsCallable<{ email: string; name: string; roleId: string }, { email: string }>(functions, "createInvitedUser");
export async function banUser(uid: string) {
    if (!auth.currentUser || uid === auth.currentUser.uid) throw new Error("Select another user to ban.");

    const statusId = await findUniqueDocumentIdByCode("userStatus", "banned");
    if (!statusId) throw new Error("Expected one userStatus entry with code 'banned'.");

    const profileRef = doc(db, "userProfile", uid);
    await runTransaction(db, async (transaction) => {
        const profile = await transaction.get(profileRef);
        if (!profile.exists()) throw new Error("The user profile no longer exists.");
        const changes = profile.data().status_id === undefined ? { status: statusId } : { status: statusId, status_id: statusId };
        transaction.update(profileRef, changes);
    });
}

export function banErrorMessage(error: unknown): string {
    if (error instanceof FirebaseError) {
        switch (error.code) {
            case "unauthenticated":
                return "Sign in again before banning a user.";
            case "permission-denied":
                return "Firestore denied the ban. Check the administrator account and deployed Firestore rules.";
            case "unavailable":
                return "Couldn’t reach Firestore. Check your connection and try again.";
        }
    } else if (error instanceof Error) {
        return error.message;
    }

    return "Couldn’t complete the ban. Please try again.";
}
