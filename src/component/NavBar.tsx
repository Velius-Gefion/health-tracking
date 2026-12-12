"use client";

import Image from "next/image"
import Link from "next/link"
import logo from "@/src/component/assets/anhs-logo.png"
import { useAuth } from "./AuthProvider";
import LogoutButton from "./LogoutButton";
import { usePathname } from "next/navigation";

export default function NavBar () {
    const { user, isAdmin, canAccessConsole } = useAuth();

    return (
        <div>
            {user ? <LoggedInNavBar admin={isAdmin} canAccessConsole={canAccessConsole} /> : <LoggedOutNavBar/>}
        </div>
    )
}

function LoggedInNavBar({ admin, canAccessConsole }: { admin: boolean; canAccessConsole: boolean }) {
    const pathname = usePathname();
    const inConsole = pathname.startsWith("/console");

    return (
        <div className="px-4 py-2 bg-white flex border items-center justify-between">
            <Link href={`/`}>
                <Image
                    src={logo}
                    alt="ANHS Logo"
                    width={50}
                    height={50}
                />
            </Link>

            <div className="flex gap-3">
                {canAccessConsole && (
                    <Link href={inConsole ? "/" : "/console"}>
                        <p className="text-black">{inConsole ? "Student view" : "Console"}</p>
                    </Link>
                )}
                <Link href={admin && inConsole ? "/console/account" : '/account'}>
                    <p className="text-black">Account</p>
                </Link>
                <LogoutButton />
            </div>
        </div>
    )
}

function LoggedOutNavBar() {
    return (
        <div className="px-4 py-2 bg-white flex border items-center justify-between">
            <Link href={`/`}>
                <Image
                    src={logo}
                    alt="ANHS Logo"
                    width={50}
                    height={50}
                />
            </Link>

            <div className="flex gap-3">
                
                <Link href={`/login`}>
                    <p className="text-black">Login</p>
                </Link>
                
                <Link href={`/register`}>
                    <p className="text-black">Register</p>
                </Link>
            </div>
        </div>
    )
}
