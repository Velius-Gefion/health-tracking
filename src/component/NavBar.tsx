"use client";

import Image from "next/image"
import Link from "next/link"
import logo from "@/src/component/assets/anhs-logo.png"
import { useAuth } from "./AuthProvider";
import { Logout } from "../app/login/page";
import { useEffect, useState } from "react";
import { collection, doc, getDoc } from "firebase/firestore";
import { type User } from "firebase/auth";
import { db } from "../config/firebase";
import { usePathname } from "next/navigation";

export default function NavBar () {
    const { user } = useAuth();

    return (
        <div>
            {user ? <LoggedInNavBar user={user}/> : <LoggedOutNavBar/>}
        </div>
    )
}

function LoggedInNavBar({user} : { user : User }) {
    const pathname = usePathname();
    const inConsole = pathname.startsWith("/console");
    const [admin, setAdmin] = useState(false);

    useEffect(() => {
        const checkRole = async () => {
            const snapshot = await getDoc(doc(collection(db, "userProfile"), user.uid));
            setAdmin(snapshot.exists() && snapshot.data().role === "Admin");
        };
        checkRole();
    }, [user.uid]);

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
                {admin && (
                    <Link href={inConsole ? "/" : "/console"}>
                        <p className="text-black">{inConsole ? "Student view" : "Console"}</p>
                    </Link>
                )}
                <Link href={admin && inConsole ? "/console/account" : '/account'}>
                    <p className="text-black">Account</p>
                </Link>
                <Logout/>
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