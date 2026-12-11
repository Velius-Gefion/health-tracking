"use client";

import { useAuth } from "@/src/component/AuthProvider";
import ConcernCard from "@/src/component/ConcernCard";
import InputForm from "@/src/component/InputForm";
import NavBar from "@/src/component/NavBar";
import Sidebar from "@/src/component/SideBar";
import { db } from "@/src/config/firebase";
import type { Concern } from "@/src/features/concern";
import { collection, getDocs } from "firebase/firestore";
import { useEffect, useState } from "react";

export default function Console () {
    const { user } = useAuth();

    const [concernList, setConcernList ] = useState<Concern[]>([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [concernData] = await Promise.all([
                    getDocs(collection(db, "concerns")),
                ]);
    
                const filteredConcernData = concernData.docs.map((doc) => ({ ...doc.data(), id: doc.id }) as Concern);
    
                setConcernList(filteredConcernData);
            } catch (error) {
                console.error(error);
            }
        };

        fetchData();
    }, [])

    if (!user) {
        <div>
            <InputForm 
                header = {{ name: "Login" }}
                fields={[
                    {
                        label: { name: "Email: "},
                        placeholder: "sample@example.com", 
                        type: "email"
                    }, {
                        label: { name: "Password: " },
                        placeholder: "Password",
                        type: "password"
                    }
                ]}
                buttons={[{
                    title: "Log in",
                    onPress: () => {}
                }]}
            />
        </div>
    }

    return (
        <div className="flex flex-row min-h-screen">
            {/* <NavBar/> */}
            <Sidebar/>
            <div className="flex-1 p-4">
                {concernList.map(c => (
                    <ConcernCard key={c.id} concern={c}/>
                ))}
            </div>
        </div>
    )
}
