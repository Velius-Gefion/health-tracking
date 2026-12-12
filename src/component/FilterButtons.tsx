"use client";

type FilterButtonsProps<Value extends string> = {
    label: string;
    options: readonly { value: Value; label: string }[];
    value: Value;
    onChange: (value: Value) => void;
};

export default function FilterButtons<Value extends string>({ label, options, value, onChange }: FilterButtonsProps<Value>) {
    return (
        <div role="group" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-lg border border-line bg-surface p-1">
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={value === option.value}
                    onClick={() => onChange(option.value)}
                    className="rounded-md px-3 py-1.5 text-sm font-medium text-muted hover:bg-raised aria-pressed:bg-info aria-pressed:text-info-ink focus-visible:outline-2 focus-visible:outline-focus"
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}
