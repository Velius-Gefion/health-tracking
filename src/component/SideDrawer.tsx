"use client";

import { X } from "lucide-react";
import { type FormEventHandler, type ReactNode, useEffect, useId, useRef } from "react";

type SideDrawerProps = {
    title: string;
    onClose: () => void;
    children: ReactNode;
    actions?: ReactNode;
    feedback?: ReactNode;
    closeLabel?: string;
    onSubmit?: FormEventHandler<HTMLFormElement>;
    dismissible?: boolean;
    closeOnBackdrop?: boolean;
};

export default function SideDrawer({
    title,
    onClose,
    children,
    actions,
    feedback,
    closeLabel,
    onSubmit,
    dismissible = true,
    closeOnBackdrop = true,
}: SideDrawerProps) {
    const titleId = useId();
    const dialogRef = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (dialog && !dialog.open) dialog.showModal();
    }, []);

    function close() {
        if (dismissible) dialogRef.current?.close();
    }

    const content = (
        <>
            <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
                <h2 id={titleId} className="min-w-0 wrap-anywhere text-lg font-semibold">{title}</h2>
                <button type="button" aria-label={`Close ${title.toLowerCase()}`} disabled={!dismissible} onClick={close} className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-sky-700 disabled:opacity-50">
                    <X size={20} aria-hidden="true" />
                </button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
            {(actions || feedback || closeLabel) && (
                <footer className="shrink-0 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
                    {feedback}
                    <div className="flex justify-end gap-2">
                        {closeLabel && (
                            <button type="button" disabled={!dismissible} onClick={close} className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-800 disabled:opacity-50">
                                {closeLabel}
                            </button>
                        )}
                        {actions}
                    </div>
                </footer>
            )}
        </>
    );

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            onClose={onClose}
            onCancel={(event) => { if (!dismissible) event.preventDefault(); }}
            onClick={(event) => {
                if (closeOnBackdrop && event.target === event.currentTarget) close();
            }}
            className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-lg overflow-hidden border-l border-slate-200 bg-white p-0 text-slate-950 shadow-xl backdrop:bg-slate-950/45"
        >
            {onSubmit ? (
                <form method="post" onSubmit={onSubmit} className="flex h-full flex-col text-sm">{content}</form>
            ) : (
                <div className="flex h-full flex-col text-sm">{content}</div>
            )}
        </dialog>
    );
}
