"use client";

import { auth, db } from "../../config/firebase";
import InputForm from "@/src/component/InputForm";
import Modal from "@/src/component/Modal";
import NavBar from "@/src/component/NavBar";
import { FirebaseError } from "firebase/app";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { setDoc, doc} from 'firebase/firestore'
import { useState } from "react";

export default function Register () {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [open, setOpen] = useState(false);
    const [title, setTitle] = useState("");
    const [message, setMessage] = useState("");

    const handleRegister = async () => {
        try {
            const userCredentials = await createUserWithEmailAndPassword(auth, email, password);
            const userId = userCredentials.user.uid;
            const userDocRef = doc(db, "userProfile", userId);
    
            await setDoc(userDocRef, {
                email: userCredentials.user.email,
                name: null,
                phoneNumber: null,
                role: "User",
            });
        } catch (errr) {
            if (errr instanceof FirebaseError) {
                switch (errr.code) {
                    case "auth/email-already-in-use":
                        setTitle("Warning");
                        setMessage("That email is already registered. Try logging in instead.");
                        setOpen(true);
                        break;
                    case "auth/invalid-email":
                        setTitle("Warning");
                        setMessage("Please enter a valid email address.");
                        setOpen(true);
                        break;
                    case "auth/weak-password":
                        setTitle("Warning");
                        setMessage("Password must be at least 6 characters.");
                        setOpen(true);
                        break;
                    case "auth/missing-password":
                        setTitle("Warning");
                        setMessage("Please enter a password.");
                        setOpen(true);
                        break;
                    case "auth/network-request-failed":
                        setTitle("Warning");
                        setMessage("Network error. Check your connection and try again.");
                        setOpen(true);
                        break;
                    default:
                        console.error(errr);
                        setTitle("Warning");
                        setMessage("Something went wrong. Please try again.");
                        setOpen(true);
                }
            } else {
                console.error(errr);
                //setError("Something went wrong. Please try again.");
            }
        }
    }

    return (
        <div>
            <NavBar/>

            <InputForm 
                header = {{ name: "Register" }}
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
                    title: "Register",
                    onPress: handleRegister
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