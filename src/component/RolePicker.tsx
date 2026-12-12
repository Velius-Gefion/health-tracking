"use client";

import type { UserRole } from "@/src/features/userRole";
import { useId } from "react";

type RolePickerProps = {
    label: string;
    roles: readonly UserRole[];
    value?: string;
    onChange: (roleId: string) => void;
    disabled?: boolean;
};

export default function RolePicker({ label, roles, value, onChange, disabled }: RolePickerProps) {
    const groupName = useId();

    return (
        <fieldset disabled={disabled} className="inline-flex min-w-0 flex-wrap gap-1 rounded-full border border-slate-200 bg-slate-100 p-1 disabled:opacity-60">
            <legend className="sr-only">{label}</legend>
            {roles.map((role) => (
                <label key={role.id}>
                    <input type="radio" name={groupName} value={role.id} checked={value === role.id} onChange={() => onChange(role.id)} className="peer sr-only" />
                    <span className="block cursor-pointer rounded-full px-3 py-1.5 font-medium text-slate-600 hover:text-slate-950 peer-checked:bg-sky-800 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sky-800">
                        {role.name}
                    </span>
                </label>
            ))}
        </fieldset>
    );
}
