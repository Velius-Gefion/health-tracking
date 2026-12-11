type ConcernStatus = "pending" | "reviewing" | "completed" | "cancelled";

interface Concern {
    id: string;
    student_id: string;
    message: string;
    status: ConcernStatus | null;
    created_on: string | null;

    //Old
    concern_Date: string;
    concern_StudentID: string;
    concern_Text: string;
    concern_Time: string;
}