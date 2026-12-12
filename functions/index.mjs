import { createHash, randomBytes } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { DocumentReference, getFirestore } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";

const app = initializeApp();
const auth = getAuth(app);
const db = getFirestore(app);

function documentId(value) {
    return typeof value === "string" && value.length > 0 && value.length <= 128 && value !== "." && value !== ".." && !value.includes("/");
}

async function requireAdmin(request) {
    if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");

    const { uid } = request.auth;
    const [actor, profile] = await Promise.all([auth.getUser(uid), db.collection("userProfile").doc(uid).get()]);
    const role = profile.get("role_id");
    const roleId = role instanceof DocumentReference && role.parent.path === "userRole" ? role.id : role;
    if (!actor.disabled && documentId(roleId)) {
        const roleDoc = await db.collection("userRole").doc(roleId).get();
        if (roleDoc.get("code") === "admin") return uid;
    }

    throw new HttpsError("permission-denied", "Only administrators can manage user accounts.");
}

async function findOption(collection, code) {
    const matches = await db.collection(collection).where("code", "==", code).limit(2).get();
    if (matches.size !== 1) throw new HttpsError("failed-precondition", `Expected one ${collection} entry with code '${code}'.`);
    return matches.docs[0];
}

export const createInvitedUser = onCall(async (request) => {
    await requireAdmin(request);
    const email = typeof request.data?.email === "string" ? request.data.email.trim().toLowerCase() : "";
    const name = typeof request.data?.name === "string" ? request.data.name.trim() : "";
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || name.length > 128) {
        throw new HttpsError("invalid-argument", "Enter a valid email and a name of at most 128 characters.");
    }

    const roleId = request.data?.roleId;
    if (roleId !== undefined && !documentId(roleId)) throw new HttpsError("invalid-argument", "Choose a valid role.");
    const [role, status] = await Promise.all([
        roleId ? db.collection("userRole").doc(roleId).get() : findOption("userRole", "user"),
        findOption("userStatus", "active"),
    ]);
    if (!["user", "manager", "admin"].includes(role.get("code"))) {
        throw new HttpsError("invalid-argument", "Choose an available role.");
    }
    // A retry can finish an invitation if Authentication succeeded before the profile write.
    const uid = `invited_${createHash("sha256").update(email).digest("hex")}`;
    let account;
    try {
        account = await auth.createUser({ uid, email, password: `Aa1!${randomBytes(24).toString("hex")}`, ...(name && { displayName: name }) });
    } catch (error) {
        if (error.code !== "auth/email-already-exists" && error.code !== "auth/uid-already-exists") throw error;
        account = await auth.getUserByEmail(email);
        if (account.uid !== uid || account.metadata.lastSignInTime || account.disabled) {
            throw new HttpsError("already-exists", "An account already exists for this email address.");
        }
    }

    const profileRef = db.collection("userProfile").doc(uid);
    await db.runTransaction(async (transaction) => {
        if ((await transaction.get(profileRef)).exists) return;
        transaction.create(profileRef, {
            email,
            name: account.displayName || null,
            created_on: account.metadata.creationTime || new Date().toISOString(),
            last_signed_in: null,
            role_id: role.id,
            status: status.id,
        });
    });

    return { email };
});

export const banUser = onCall(async (request) => {
    const adminId = await requireAdmin(request);
    const uid = request.data?.uid;
    if (!documentId(uid) || uid === adminId) throw new HttpsError("invalid-argument", "Select another user to ban.");

    const profileRef = db.collection("userProfile").doc(uid);
    const [profile, status] = await Promise.all([profileRef.get(), findOption("userStatus", "banned")]);
    if (!profile.exists) throw new HttpsError("not-found", "The user profile no longer exists.", "missing-profile");

    const statusFields = profile.get("status_id") === undefined ? { status: status.id } : { status: status.id, status_id: status.id };
    await profileRef.update(statusFields);
    const statusName = status.get("name");
    return { statusName: typeof statusName === "string" && statusName.trim() ? statusName : "Banned" };
});
