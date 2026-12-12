"use client";

type FilterButtonsProps<Value extends string> = {
    label: string;
    options: readonly { value: Value; label: string }[];
    value: Value;
    onChange: (value: Value) => void;
};

export default function FilterButtons<Value extends string>({ label, options, value, onChange }: FilterButtonsProps<Value>) {
    return (
        <div role="group" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-1">
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={value === option.value}
                    onClick={() => onChange(option.value)}
                    className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 aria-pressed:bg-sky-100 aria-pressed:text-sky-900 focus-visible:outline-2 focus-visible:outline-sky-700"
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}
