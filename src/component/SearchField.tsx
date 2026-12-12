"use client";

import { Search } from "lucide-react";

type SearchFieldProps = {
    label: string;
    placeholder: string;
    value: string;
    onChange: (value: string) => void;
    className?: string;
};

export default function SearchField({ label, placeholder, value, onChange, className = "w-full sm:w-72" }: SearchFieldProps) {
    return (
        <label className={`relative ${className}`}>
            <span className="sr-only">{label}</span>
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-500" />
            <input
                type="search"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm focus-visible:outline-2 focus-visible:outline-sky-700"
            />
        </label>
    );
}
