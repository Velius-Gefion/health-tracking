"use client";

import ConcernCard from "@/src/component/ConcernCard";
import FilterButtons from "@/src/component/FilterButtons";
import Sidebar from "@/src/component/SideBar";
import { db } from "@/src/config/firebase";
import { newestConcernFirst, type Concern, type ConcernStatus } from "@/src/features/concern";
import { collection, getDocs } from "firebase/firestore";
import { useEffect, useState } from "react";

type StatusFilter = ConcernStatus | "all" | "no-status";

const statusFilters: { value: StatusFilter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "reviewing", label: "Reviewing" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" },
    { value: "no-status", label: "No status" },
];

export default function Console() {
    const [concernList, setConcernList] = useState<Concern[] | null>(null);
    const [loadError, setLoadError] = useState(false);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

    useEffect(() => {
        let active = true;

        const fetchData = async () => {
            try {
                const concernData = await getDocs(collection(db, "concerns"));
                const concerns = concernData.docs.map((doc) => ({ ...doc.data(), id: doc.id }) as Concern);
                if (active) setConcernList(concerns.sort(newestConcernFirst));
            } catch {
                if (active) setLoadError(true);
            }
        };

        void fetchData();
        return () => { active = false; };
    }, []);

    const filteredConcerns = concernList?.filter((concern) =>
        statusFilter === "all" || (concern.status ?? "no-status") === statusFilter,
    );

    return (
        <div className="flex flex-row min-h-screen">
            {/* <NavBar/> */}
            <Sidebar />
            <main className="min-w-0 flex-1 space-y-4 p-4">
                <h1 className="text-2xl font-semibold">Concerns</h1>
                <FilterButtons label="Filter concerns by status" options={statusFilters} value={statusFilter} onChange={setStatusFilter} />
                {loadError ? (
                    <p role="alert" className="text-sm text-red-700">Unable to load concerns.</p>
                ) : !filteredConcerns ? (
                    <p role="status" className="text-sm text-slate-600">Loading concerns…</p>
                ) : filteredConcerns.length === 0 ? (
                    <p role="status" className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">
                        {statusFilter === "all" ? "No concerns found." : "No concerns match this status."}
                    </p>
                ) : (
                    <ul>
                        {filteredConcerns.map((concern) => (
                            <li key={concern.id}><ConcernCard concern={concern} /></li>
                        ))}
                    </ul>
                )}
            </main>
        </div>
    )
}
