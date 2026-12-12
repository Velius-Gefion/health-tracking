import { db } from "@/src/config/firebase";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { getCollectionDocumentId } from "./firestoreLookup";

export function getUserStatusId(value: unknown) {
    return getCollectionDocumentId("userStatus", value);
}

function normalizeStatus(value: unknown) {
    return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export async function findActiveUserStatusId(): Promise<string | null> {
    const snapshot = await getDocs(collection(db, "userStatus"));
    const statuses = snapshot.docs
        .filter((entry) => entry.id !== "banned")
        .map((entry) => ({ id: entry.id, code: entry.get("code"), name: entry.get("name") }));

    const active = statuses.find(({ code }) => code === "active")
        ?? statuses.find(({ code }) => normalizeStatus(code) === "active")
        ?? statuses.find(({ code, name }) => {
            const normalizedCode = normalizeStatus(code);
            return normalizedCode !== "banned" && normalizedCode !== "inactive" && normalizeStatus(name) === "active";
        });
    return active?.id ?? null;
}

export async function isUserBanned(profile: { status?: unknown; status_id?: unknown } | undefined) {
    const ids = [...new Set([getUserStatusId(profile?.status), getUserStatusId(profile?.status_id)])].filter((id) => id !== null);
    if (ids.includes("banned")) return true;

    const statuses = await Promise.all(ids.map((id) => getDoc(doc(db, "userStatus", id))));
    return statuses.some((status) => status.data()?.code === "banned");
}
