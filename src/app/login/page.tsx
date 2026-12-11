"use client";

import { auth } from "../../config/firebase";
import InputForm from "@/src/component/InputForm";
import Modal from "@/src/component/Modal";
import NavBar from "@/src/component/NavBar";
import { FirebaseError } from "firebase/app";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Login () {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [open, setOpen] = useState(false);
    const [title, setTitle] = useState("");
    const [message, setMessage] = useState("");
    
    const handleLogin = async () => {
        try {
            await signInWithEmailAndPassword(auth, email, password);
            router.replace("/");
        } catch (errr) {
            if (errr instanceof FirebaseError) {
                console.error("Error during login", errr.message);
                if (errr.code === "auth/invalid-credential") {
                    setOpen(true);
                    setTitle("Error during login");
                    setMessage("Invalid credentials. Please check your email and password.");
                }
            } else {
                setOpen(true);
                setTitle("Error");
                setMessage("Unexpected error during login");
                console.error("Unexpected error during login", errr);
            }
        }    
    }

    return (
        <div>
            <NavBar/>

            <InputForm 
                header = {{ name: "Login" }}
                fields={[
                    {
                        label: { name: "Email: "},
                        placeholder: "sample@example.com", 
                        type: "email",
                        required: true,
                        value: email,
                        onChange: setEmail,
                    }, {
                        label: { name: "Password: " },
                        placeholder: "Password",
                        type: "password",
                        required: true,
                        value: password,
                        onChange: setPassword,
                    }
                ]}
                buttons={[{
                    title: "Log in",
                    onPress: handleLogin
                }]}
            />

            <Modal 
                open={open} 
                title={title}
                onClose={() => setOpen(false)} 
                children={
                    <p>{message}</p>
                }
            />
        </div>
    )
}


export const Logout = () => {
    const router = useRouter();   
    
    const logout = async () => {
        try {
            await signOut(auth);
            router.replace("/");
        } catch (errr) {
            console.error(errr);
        }
    }

    return (
        <a onClick={logout}>
            Logout
        </a>
    )
}