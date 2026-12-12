import { studentFields, type StudentOptions } from "@/src/features/studentOptions";
import type { StudentChanges } from "@/src/features/studentProfileRequest";

export default function StudentRequestDetails({ changes, options }: { changes: StudentChanges; options: StudentOptions | null }) {
    return (
        <dl className="divide-y divide-slate-200 rounded-lg border border-slate-200">
            {studentFields.map(({ field, label }) => {
                const value = changes[field];
                if (value === undefined) return null;
                return (
                    <div key={field} className="grid grid-cols-2 gap-3 px-4 py-2">
                        <dt className="text-slate-600">{label}</dt>
                        <dd className="wrap-anywhere font-medium">
                            {value === null ? "Remove current value" : options?.[field].find((option) => option.id === value)?.label ?? "Option unavailable"}
                        </dd>
                    </div>
                );
            })}
        </dl>
    );
}
