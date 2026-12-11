"use client";


import InputForm from "../component/InputForm";
import NavBar from "../component/NavBar";
import { auth } from "@/src/config/firebase";
import { onAuthStateChanged, type User } from "firebase/auth";
import { useEffect, useState } from "react";
import LoadingScreen from "../component/LoadingScreen";



export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setChecking(false);
    });
    return unsubscribe;
  }, [])

  if (checking) {
    return <LoadingScreen/>;
  }

  if (user) {
    return (
      <div>
        <NavBar />
        <p>Logged in as {user.displayName ?? user.email}</p>
      </div>
    );
  }

  return (
    <div className="">
      <NavBar/>

      <InputForm
        header={{ name: "Health Concern" }}
        fields={[
            { placeholder: "Student Number:" },
            { placeholder: "Enter your concern", minHeight: "160px" },
        ]}
        buttons={[
          { 
            title: "Submit", 
            className: "bg-blue-500 text-white border-black hover:bg-blue-400", 
            onPress: () => console.log("submitted") 
          }, { 
            title: "Submit", 
            className: "bg-blue-500 text-white border-black hover:bg-blue-400", 
            onPress: () => console.log("submitted") 
          }, { 
            title: "Submit", 
            className: "bg-blue-500 text-white border-black hover:bg-blue-400", 
            onPress: () => console.log("submitted") 
          }, { 
            title: "Submit", 
            className: "bg-blue-500 text-white border-black hover:bg-blue-400", 
            onPress: () => console.log("submitted") 
          },
        ]}
        buttonLayout="grid3"
      />
    </div>
  );
}
