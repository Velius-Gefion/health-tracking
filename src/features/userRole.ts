import { db } from "@/src/config/firebase";
import { collection, doc, DocumentReference, getDoc, getDocs, limit, query, runTransaction, where, type DocumentSnapshot } from "firebase/firestore";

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
    if (roleId instanceof DocumentReference) {
        return roleId.parent.path === "userRole" ? roleId.id : null;
    }

    return typeof roleId === "string" && roleId.length > 0 && !roleId.includes("/") ? roleId : null;
}

export async function getUserRole(roleId: string) {
    const snapshot = await getDoc(doc(db, "userRole", roleId));
    return readRole(snapshot);
}

export async function listUserRoles() {
    const snapshot = await getDocs(collection(db, "userRole"));
    return snapshot.docs.map(readRole).filter((role) => role.code && role.name);
}

export async function getDefaultUserRoleId() {
    const roles = await getDocs(query(collection(db, "userRole"), where("code", "==", "user"), limit(2)));
    return roles.size === 1 ? roles.docs[0].id : null;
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
