"use client";

import type { HTMLInputTypeAttribute } from "react";


interface BaseField {
    label?: { name: string; className?: string };
    placeholder?: string;
    className?: string;
    required?: boolean;
    editable?: boolean;
    value?: string;
    onChange?: (value: string) => void;
}

interface InputField extends BaseField {
    kind?: "input";
    type?: HTMLInputTypeAttribute;
}

interface TextAreaField extends BaseField {
    kind: "textarea";
    minHeight?: string;
}

type InputFields = InputField | TextAreaField;

type ButtonLayout = "row" | "column" | "auto" | "right" | "grid2" | "grid3"; 

interface InputButton {
    title: string;
    className?: string;
    onPress: () => void;
}

interface InputFormProps {
    header?: { name: string, className?: string;};
    className?: string;
    fields: InputFields[];
    buttons?: InputButton[];
    buttonLayout?: ButtonLayout;
}

const layoutClasses: Record<ButtonLayout, string> = {
    row: "flex flex-row gap-3",
    column: "flex flex-col gap-3",
    auto: "flex flex-col sm:flex-row gap-3",
    right: "flex flex-row justify-end gap-3",
    grid2: "grid grid-cols-2 gap-3",
    grid3: "grid grid-cols-1 sm:grid-cols-3 gap-3"
};

export default function InputForm ({
    header,
    className,
    fields = [{ placeholder: "placeholder" }],
    buttons = [{ title: "title", className: "bg-white text-black", onPress: () => {} }],
    buttonLayout = "auto"
}: InputFormProps) {
    return (
        <form className={`border flex flex-col gap-3 p-4 m-4 rounded ${className ? className : "bg-white"}`}>
            {header && 
                <div className="py-2">
                    <p className={header.className ? header.className : `text-xl font-medium text-center`}>
                        {header.name}
                    </p>
                </div>
            }

            {fields.map((field, i) =>
                field.kind === "textarea" ? (
                    field.label ? (
                        <label
                            key={i}
                            className="flex flex-col gap-1"
                        >
                            <span className={
                                field.label.className 
                                    ? field.label.className 
                                    : "text-black"
                                }
                            >
                                {field.label.name}
                            </span>

                            <textarea
                                className="border rounded bg-white p-2 resize-y"
                                placeholder={field.placeholder}
                                style={{ minHeight: field.minHeight }}
                                required={field.required}
                                value={field.value}
                                onChange={(e) => field.onChange?.(e.target.value)}
                            />
                        </label>
                    ) : (
                        <textarea
                            key={i}
                            className="border rounded bg-white p-2 resize-y"
                            placeholder={field.placeholder}
                            style={{ minHeight: field.minHeight }}
                            required={field.required}
                            value={field.value}
                            onChange={(e) => field.onChange?.(e.target.value)}
                        />
                    )
                ) : (
                    field.label ? (
                        <label
                            key={i}
                            className="flex flex-col gap-1"
                        >
                            <span className={
                                field.label.className 
                                    ? field.label.className 
                                    : "font-medium text-black"
                                }
                            >
                                {field.label.name}
                            </span>

                            <input       
                                className={field.className ? field.className :`flex-1 border rounded bg-white p-2`}
                                placeholder={field.placeholder}
                                contentEditable={field.editable}
                                type={field.type}
                                required={field.required}
                                value={field.value}
                                onChange={(e) => field.onChange?.(e.target.value)}
                            />
                        </label>
                    ): (
                        <input
                            key={i}
                            className={field.className ? field.className :`flex-1 border rounded bg-white p-2`}
                            placeholder={field.placeholder}
                            contentEditable={field.editable}
                            type={field.type}
                            required={field.required}
                            value={field.value}
                            onChange={(e) => field.onChange?.(e.target.value)}
                        />
                    )
                    
                )
            )}

            <div className={layoutClasses[buttonLayout]}>
                {buttons.map((button, i) => (
                    <button
                        key={i}
                        type="button"
                        className={`${buttonLayout !== 'right' && "flex-1"} border rounded p-2 bg-blue-500 text-white border-black hover:bg-blue-400 ${button.className}`}
                        onClick={button.onPress}
                    >
                        {button.title}
                    </button>
                ))}
            </div>
        </form>
    )
}
