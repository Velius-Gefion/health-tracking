import { db } from "@/src/config/firebase";
import { collection, doc, getDoc, getDocs, runTransaction, type DocumentSnapshot } from "firebase/firestore";
import { findUniqueDocumentIdByCode, getCollectionDocumentId } from "./firestoreLookup";

function readRole(snapshot: DocumentSnapshot) {
    const role = snapshot.data();
    return {
        id: snapshot.id,
        code: typeof role?.code === "string" ? role.code : null,
        name: typeof role?.name === "string" ? role.name : null,
    };
}

export type UserRole = ReturnType<typeof readRole>;

export function getUserRoleId(roleId: unknown): string | null {
    return getCollectionDocumentId("userRole", roleId);
}

export async function getUserRole(roleId: string) {
    const snapshot = await getDoc(doc(db, "userRole", roleId));
    return readRole(snapshot);
}

export async function listUserRoles() {
    const snapshot = await getDocs(collection(db, "userRole"));
    return snapshot.docs.map(readRole).filter((role) => role.code && role.name);
}

export function getDefaultUserRoleId() {
    return findUniqueDocumentIdByCode("userRole", "user");
}

export async function updateUserRole(userId: string, currentRoleId: string | null, newRoleId: string) {
    const profileRef = doc(db, "userProfile", userId);
    const roleRef = doc(db, "userRole", newRoleId);

    return runTransaction(db, async (transaction) => {
        const profile = (await transaction.get(profileRef)).data();
        const role = readRole(await transaction.get(roleRef));

        if (!profile || getUserRoleId(profile.role_id) !== currentRoleId || !role.code || !role.name) {
            return null;
        }

        transaction.update(profileRef, { role_id: newRoleId });
        return role;
    });
}
