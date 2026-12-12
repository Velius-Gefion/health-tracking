"use client";

import logo from "@/src/component/assets/anhs-logo.png";
import { LogOut, Moon, Sun } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";
import LogoutButton from "./LogoutButton";
import { useTheme } from "./ThemeProvider";

const navLink = "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium whitespace-nowrap text-muted hover:bg-raised hover:text-ink focus-visible:outline-2 focus-visible:outline-focus aria-[current=page]:bg-info aria-[current=page]:text-info-ink";

export default function NavBar() {
    const { user, bannedUser, canAccessConsole } = useAuth();
    const { dark, toggleTheme } = useTheme();
    const pathname = usePathname();
    const activePath = pathname.replace(/\/$/, "") || "/";

    function link(href: string, label: string) {
        return (
            <Link key={href} href={href} className={navLink} aria-current={activePath === href ? "page" : undefined}>
                {label}
            </Link>
        );
    }

    return (
        <header className="border-b border-line bg-surface">
            <div className="portal-container grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-3 sm:flex sm:flex-wrap sm:justify-between">
                <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-focus">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-line bg-white">
                        <Image src={logo} alt="" width={32} height={32} />
                    </span>
                    <span className="text-sm font-semibold tracking-tight text-ink sm:text-base">ANHS Patient Portal</span>
                </Link>
                <button type="button" onClick={toggleTheme} aria-label="Dark mode" aria-pressed={dark} title={dark ? "Use light mode" : "Use dark mode"}
                    className="col-start-2 row-start-1 grid size-10 shrink-0 place-items-center rounded-xl border border-line text-muted hover:bg-raised hover:text-ink focus-visible:outline-2 focus-visible:outline-focus sm:order-last">
                    {dark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
                </button>
                <nav aria-label="Portal navigation" className="col-span-2 flex flex-wrap items-center gap-1 sm:ml-auto">
                    {user ? (
                        <>
                            {link("/", "Concerns")}
                            {link("/appeals", "Appeals")}
                            {link("/account", "Account")}
                            {canAccessConsole && link("/console", "Console")}
                        </>
                    ) : !bannedUser && (
                        <>
                            {link("/login", "Log in")}
                            <Link href="/register" className="portal-button min-h-10" aria-current={activePath === "/register" ? "page" : undefined}>Register</Link>
                        </>
                    )}
                    {(user || bannedUser) && <LogoutButton className={navLink}><LogOut size={15} aria-hidden="true" /> Sign out</LogoutButton>}
                </nav>
            </div>
        </header>
    );
}
