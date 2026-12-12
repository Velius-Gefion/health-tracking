export type ConcernStatus = "pending" | "reviewing" | "completed" | "cancelled";

export interface Concern {
    id: string;
    user_id: string;
    student_id: string | null;
    message: string;
    status: ConcernStatus | null;
    created_on: string | null;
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
