"use client";

import { watchStaffName } from "@/src/features/staffAttribution";
import { useEffect, useState } from "react";

function StaffIdentity({ uid, fallback }: { uid: string; fallback: string }) {
    const [name, setName] = useState<string | null>(null);
    useEffect(() => watchStaffName(uid, setName), [uid]);
    return <span className="wrap-anywhere">{name ?? fallback}</span>;
}

export default function StaffName({ uid, fallback = "Staff member" }: { uid?: string; fallback?: string }) {
    return uid ? <StaffIdentity key={uid} uid={uid} fallback={fallback} /> : <>{fallback}</>;
}
