"use client";

import LogoutButton from "./LogoutButton";
import Image from "next/image"
import Link from "next/link"
import logo from "@/src/component/assets/anhs-logo.png"
import { Clipboard, ClipboardCheck, LogOut, Mail, UserGroup, Users } from "lucide-react";
import { useAuth } from "./AuthProvider";

export default function Sidebar () {
    const { isAdmin, canAccessConsole } = useAuth();

    return (
        <div className="w-64 h-screen sticky top-0 shrink-0 border-r bg-white flex flex-col p-4">
            <div>
                {/* logo / title */}
                <Image
                    src={logo}
                    alt="ANHS Logo"
                    width={50}
                    height={50}
                />
            </div>
            <nav className="flex flex-col gap-2 mt-4">
                {/* links */}
                <p className="text-xs font-semibold">Inbox</p>
                <Link href={"/console"} className="flex flex-row gap-2 items-center hover:text-sky-600 color hover:bg-gray-100 p-2 rounded">
                    <Clipboard size={18}/>
                    <p className="text-sm">Concerns</p>
                </Link>
                {canAccessConsole && (
                    <Link href="/console/student-requests" className="flex items-center gap-2 rounded p-2 hover:bg-gray-100 hover:text-sky-600">
                        <ClipboardCheck size={18} />
                        <p className="text-sm">Student requests</p>
                    </Link>
                )}
                {isAdmin && (
                    <>
                        <Link href={"/console/appeal"} className="flex flex-row gap-2 items-center hover:text-sky-600 color hover:bg-gray-100 p-2 rounded">
                            <Mail size={18}/>
                            <p className="text-sm">Appeals</p>
                        </Link>
                        <p className="text-xs font-semibold">Catalog</p>
                        <Link href={"/console/students"} className="flex flex-row gap-2 items-center hover:text-sky-600 color hover:bg-gray-100 p-2 rounded">
                            <UserGroup size={18}/>
                            <p className="text-sm">Student List</p>
                        </Link>
                        <p className="text-xs font-semibold">Settings</p>
                        <Link href={"/console/users"} className="flex flex-row gap-2 items-center hover:text-sky-600 color hover:bg-gray-100 p-2 rounded">
                            <Users size={18}/>
                            <p className="text-sm">Users</p>
                        </Link>
                    </>
                )}
            </nav>
            <div className="mt-auto pt-4 border-t">
                <div className="flex flex-row gap-2 items-center hover:text-sky-600 color hover:bg-gray-100 p-2 rounded">
                    <LogOut size={18} />
                    <LogoutButton />
                </div>
            </div>
        </div>
    )
}
