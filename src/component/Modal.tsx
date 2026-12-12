"use client";

import { ChevronLeft, X } from "lucide-react";
import { useEffect, useId, useRef } from "react";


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
    const titleId = useId();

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
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className={`relative z-10 w-full ${widthClassName} rounded-2xl border border-line bg-surface text-ink shadow-2xl`}
            >
                <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                        {onBack ? (
                            <button
                                type="button"
                                onClick={onBack}
                                className="me-1 inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-raised focus-visible:outline-2 focus-visible:outline-focus"
                                aria-label="Go back"
                            >
                                <ChevronLeft size={16} />
                            </button>
                        ) : null}
                        <h2 id={titleId} className="min-w-0 flex-1 wrap-anywhere text-lg font-semibold">
                            {title}
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-raised focus-visible:outline-2 focus-visible:outline-focus"
                        aria-label="Close modal"
                    >
                        <X size={14} />
                    </button>
                </div>
                <div ref={bodyRef} className={bodyClassName}>
                    {children}
                </div>
                {footer ? <div className="border-t border-line px-4 py-3">{footer}</div> : null}
            </div>
        </div>
    )
}
