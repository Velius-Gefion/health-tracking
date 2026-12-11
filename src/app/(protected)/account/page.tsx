"use client";

import { useAuth } from "@/src/component/AuthProvider";
import NavBar from "@/src/component/NavBar";

export default function Account() {
    const { user } = useAuth();

    return (
        <div>
            <NavBar />
            <p className="p-4">Signed in as {user?.email}</p>
             
        </div>
    );
}