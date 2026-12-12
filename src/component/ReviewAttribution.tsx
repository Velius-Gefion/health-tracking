import type { Timestamp } from "firebase/firestore";
import StaffName from "./StaffName";

const reviewDateFormat = new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" });

export default function ReviewAttribution({ label, uid, time }: { label: string; uid?: string; time?: Timestamp | null }) {
    const date = time?.toDate();
    return (
        <p className="text-sm text-muted">
            {uid ? <>{label} by <StaffName uid={uid} fallback={`staff ID ${uid}`} /></> : `${label} · Reviewer unavailable`}
            {date && <> · <time dateTime={date.toISOString()}>{reviewDateFormat.format(date)}</time></>}
        </p>
    );
}
