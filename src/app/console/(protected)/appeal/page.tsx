"use client";

import { useAuth } from "@/src/component/AuthProvider";
import Sidebar from "@/src/component/SideBar";

export default function Appeal() {
    const { user } = useAuth();

    return (
        <div className="flex flex-row min-h-screen">
            <Sidebar/>
            <div className="flex-1 p-4">
                <p className="p-4">Signed in as {user?.email}</p>
            </div>
        </div>
    );
}