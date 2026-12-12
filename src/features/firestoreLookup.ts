import { db } from "@/src/config/firebase";
import { collection, DocumentReference, getDocs, limit, query, where } from "firebase/firestore";

export function getCollectionDocumentId(collectionName: string, value: unknown): string | null {
    if (value instanceof DocumentReference) return value.parent.path === collectionName ? value.id : null;
    return typeof value === "string" && value.length > 0 && !value.includes("/") ? value : null;
}

export async function findUniqueDocumentIdByCode(collectionName: string, code: string): Promise<string | null> {
    const matches = await getDocs(query(collection(db, collectionName), where("code", "==", code), limit(2)));
    return matches.size === 1 ? matches.docs[0].id : null;
}
