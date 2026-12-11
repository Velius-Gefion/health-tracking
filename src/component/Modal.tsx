"use client";

import { ChevronLeft, X } from "lucide-react";
import { useEffect, useRef } from "react";


type ModalProps = {
    open: boolean;
    title: string;
    onClose: () => void;
    onBack?: () => void;
    children: React.ReactNode;
    footer?: React.ReactNode;
    widthClassName?: string;
    bodyClassName?: string;
    zClassName?: string;    
}

export default function Modal ({
    open,
    title,
    onClose,
    onBack,
    children,
    footer,
    widthClassName = "max-w-2xl",
    bodyClassName = "max-h-[70vh] overflow-y-auto p-4",
    zClassName = "z-[120]",
}: ModalProps) {
    const bodyRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        bodyRef.current?.scrollTo(0, 0);
    }, [open, title]);

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [open, onClose]);

    useEffect(() => {
        if (!open) return;
        const previous = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = previous;
        };
    }, [open]);

    if (!open) return null;

    return (
        <div className={`fixed inset-0 flex items-center justify-center p-4 ${zClassName}`}>
            <button
                type="button"
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                aria-label="Close modal"
                onClick={onClose}
            />
            <div
                className={`relative z-10 w-full ${widthClassName} rounded-2xl border border-steel-700 bg-white shadow-2xl`}
            >
                <div className="flex items-center justify-between gap-2 border-b border-steel-800 px-4 py-3">
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                        {onBack ? (
                            <button
                                type="button"
                                onClick={onBack}
                                className="me-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-steel-700 text-steel-300 hover:bg-steel-800"
                                aria-label="Go back"
                            >
                                <ChevronLeft size={16} />
                            </button>
                        ) : null}
                        <h2 className="ds-title-md min-w-0 flex-1 break-words text-steel-200">
                            {title}
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-black text-black hover:bg-red-500 hover:text-white"
                        aria-label="Close modal"
                    >
                        <X size={14} />
                    </button>
                </div>
                <div ref={bodyRef} className={bodyClassName}>
                    {children}
                </div>
                {footer ? <div className="border-t border-steel-800 px-4 py-3">{footer}</div> : null}
            </div>
        </div>
    )
}