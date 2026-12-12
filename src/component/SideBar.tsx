"use client";

import logo from "@/src/component/assets/anhs-logo.png";
import { ChevronsUpDown, Clipboard, ClipboardCheck, ExternalLink, LogOut, Mail, Moon, Sun, UserRound, Users, GraduationCap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useAuth } from "./AuthProvider";
import LogoutButton from "./LogoutButton";

const inboxLinks = [
    { href: "/console", label: "Concerns", icon: Clipboard },
    { href: "/console/appeal", label: "Appeals", icon: Mail, adminOnly: true },
    { href: "/console/student-requests", label: "Student requests", icon: ClipboardCheck },
];

const adminLinks = [
    { href: "/console/students", label: "Student List", icon: GraduationCap },
    { href: "/console/users", label: "Users", icon: Users },
];

const menuItem = "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-muted hover:bg-raised hover:text-ink focus-visible:outline-2 focus-visible:outline-focus";

export default function Sidebar({ dark, onToggleTheme }: { dark: boolean; onToggleTheme: () => void }) {
    const { user, profileName, isAdmin } = useAuth();
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const menuId = useId();
    const profile = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const name = profileName ?? (user?.displayName?.trim() || user?.email?.split("@")[0] || "Account");
    const initial = Array.from(name)[0]?.toUpperCase() ?? "A";

    useEffect(() => {
        if (!open) return;

        function dismiss(event: PointerEvent) {
            if (event.target instanceof Node && !profile.current?.contains(event.target)) setOpen(false);
        }

        function escape(event: KeyboardEvent) {
            if (event.key !== "Escape") return;
            setOpen(false);
            trigger.current?.focus();
        }

        document.addEventListener("pointerdown", dismiss);
        document.addEventListener("keydown", escape);
        return () => {
            document.removeEventListener("pointerdown", dismiss);
            document.removeEventListener("keydown", escape);
        };
    }, [open]);

    function navLink({ href, label, icon: Icon }: (typeof inboxLinks)[number]) {
        const active = (pathname.replace(/\/$/, "") || "/") === href;
        return (
            <Link key={href} href={href} title={label} aria-current={active ? "page" : undefined}
                className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-muted hover:bg-raised hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus aria-[current=page]:bg-info aria-[current=page]:text-info-ink md:min-h-10 md:flex-row md:justify-start md:gap-2.5 md:px-3">
                <Icon size={17} aria-hidden="true" className="shrink-0" />
                <span className="text-center text-[11px] leading-tight font-medium md:text-left md:text-sm">{label}</span>
            </Link>
        );
    }

    return (
        <aside className="sticky top-0 z-20 flex h-dvh w-24 shrink-0 flex-col border-r border-line bg-surface md:w-64">
            <Link href="/console" title="ANHS Patient Portal Console" className="flex shrink-0 items-center justify-center py-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus md:justify-start md:gap-3 md:px-5 md:py-6">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-white md:size-11">
                    <Image src={logo} alt="" width={34} height={34} className="size-7 md:size-8" />
                </span>
                <span className="sr-only md:not-sr-only md:min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink">ANHS Patient Portal</span>
                    <span className="block text-xs text-muted">Console</span>
                </span>
            </Link>

            <nav aria-label="Console navigation" className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-1.5 pb-2 md:gap-4 md:px-3">
                <div className="flex shrink-0 flex-col gap-1">
                    <p className="hidden px-3 py-2 text-xs font-semibold text-muted md:block">Inbox</p>
                    {inboxLinks.filter(({ adminOnly }) => !adminOnly || isAdmin).map(navLink)}
                </div>
                {isAdmin && (
                    <div className="flex shrink-0 flex-col gap-1">
                        <p className="hidden px-3 py-2 text-xs font-semibold text-muted md:block">Administration</p>
                        {adminLinks.map(navLink)}
                    </div>
                )}
            </nav>

            <div className="relative shrink-0 border-t border-line p-1.5 md:p-3" ref={profile}
                onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
                <button ref={trigger} type="button" aria-label="Account menu" aria-controls={menuId} aria-expanded={open}
                    onClick={() => setOpen(!open)}
                    className="flex w-full flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-focus aria-expanded:bg-raised md:flex-row md:justify-start md:gap-3 md:px-2.5 md:py-2">
                    <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-info text-sm font-semibold text-info-ink">{initial}</span>
                    <span className="text-[11px] font-medium text-muted md:hidden">Account</span>
                    <span className="hidden min-w-0 flex-1 md:block">
                        <span className="block truncate text-sm font-semibold text-ink">{name}</span>
                        <span className="block text-xs text-muted">{isAdmin ? "Admin" : "Manager"}</span>
                    </span>
                    <ChevronsUpDown size={16} aria-hidden="true" className="hidden shrink-0 text-muted md:block" />
                </button>
                <div id={menuId} hidden={!open}
                    className="absolute bottom-2 left-full z-30 max-h-[calc(100dvh-1rem)] w-60 max-w-[calc(100vw-6.5rem)] overflow-y-auto rounded-xl border border-line bg-surface p-2 shadow-xl md:inset-x-3 md:bottom-full md:w-auto">
                    <div className="mx-2 mb-1 min-w-0 border-b border-line px-1 pt-1 pb-2">
                        <p className="truncate text-sm font-semibold text-ink md:hidden">{name}</p>
                        <p className="truncate text-xs text-muted" title={user?.email ?? undefined}>{user?.email}</p>
                    </div>
                    <Link href="/console/account" onClick={() => setOpen(false)} aria-current={pathname.replace(/\/$/, "") === "/console/account" ? "page" : undefined}
                        className={`${menuItem} aria-[current=page]:bg-info aria-[current=page]:text-info-ink`}>
                        <UserRound size={17} aria-hidden="true" /> My profile
                    </Link>
                    <Link href="/" onClick={() => setOpen(false)} className={menuItem}>
                        <ExternalLink size={17} aria-hidden="true" /> View site
                    </Link>
                    <button type="button" aria-pressed={dark} className={menuItem} onClick={onToggleTheme}>
                        {dark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
                        <span className="flex-1">Dark mode</span>
                        <span aria-hidden="true" className={`relative h-4 w-7 rounded-full ${dark ? "bg-primary" : "bg-edge"}`}>
                            <span className={`absolute top-0.5 size-3 rounded-full bg-white ${dark ? "left-3.5" : "left-0.5"}`} />
                        </span>
                    </button>
                    <div className="mt-1 border-t border-line pt-1">
                        <LogoutButton className={menuItem}><LogOut size={17} aria-hidden="true" /> Sign out</LogoutButton>
                    </div>
                </div>
            </div>
        </aside>
    );
}
