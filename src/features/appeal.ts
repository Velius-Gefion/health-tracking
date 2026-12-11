type AppealStatus = "pending" | "rejected" | "accepted";

interface Appeal {
    id: string;
    status: AppealStatus;
    email: string;
    message: string;
    created_on: string | null;
}