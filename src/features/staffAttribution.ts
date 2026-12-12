import { db } from "@/src/config/firebase";
import { doc, onSnapshot, type Transaction } from "firebase/firestore";

export type StaffActor = { uid: string; email: string | null };

export async function recordStaffIdentity(transaction: Transaction, actor: StaffActor) {
    const profile = await transaction.get(doc(db, "userProfile", actor.uid));
    const storedName = profile.get("name");
    const name = typeof storedName === "string" ? storedName.trim() : "";
    transaction.set(doc(db, "staffDirectory", actor.uid), { name: name || actor.email || "Staff member" });
}

export function watchStaffName(uid: string, onChange: (name: string | null) => void) {
    return onSnapshot(doc(db, "staffDirectory", uid), (snapshot) => {
        const name = snapshot.get("name");
        onChange(typeof name === "string" ? name : null);
    }, () => onChange(null));
}
