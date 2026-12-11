export type ConcernStatus = "pending" | "reviewing" | "completed" | "cancelled";

export interface Concern {
    id: string;
    user_id: string;
    student_id: string | null;
    message: string;
    status: ConcernStatus | null;
    created_on: string | null;

    //Old
    concern_Date?: string;
    concern_StudentID?: string;
    concern_Text?: string;
    concern_Time?: string;
}
