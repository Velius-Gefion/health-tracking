import { Logout } from "../app/login/page";
import Image from "next/image"
import Link from "next/link"
import logo from "@/src/component/assets/anhs-logo.png"
import { Clipboard, LogOut, Mail, User, UserGroup, Users } from "lucide-react";

export default function Sidebar () {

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
                <Link href={"/console/appeal"} className="flex flex-row gap-2 items-center hover:text-sky-600 color hover:bg-gray-100 p-2 rounded">
                    <Mail size={18}/>
                    <p className="text-sm">Appeal</p>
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
            </nav>
            <div className="mt-auto pt-4 border-t">
                <div className="flex flex-row gap-2 items-center hover:text-sky-600 color hover:bg-gray-100 p-2 rounded">
                    <LogOut size={18} />
                    <Logout />
                </div>
            </div>
        </div>
    )
}