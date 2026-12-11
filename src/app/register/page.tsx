"use client";

import { auth, db } from "../../config/firebase";
import InputForm from "@/src/component/InputForm";
import Modal from "@/src/component/Modal";
import NavBar from "@/src/component/NavBar";
import { getDefaultUserRoleId } from "@/src/features/userRole";
import { FirebaseError } from "firebase/app";
import { createUserWithEmailAndPassword, type User } from "firebase/auth";
import { collection, doc, getDocs, limit, query, runTransaction, where } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export default function Register () {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [profileUser, setProfileUser] = useState<User | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const submitLock = useRef(false);

    const [open, setOpen] = useState(false);
    const [title, setTitle] = useState("");
    const [message, setMessage] = useState("");

    const handleRegister = async () => {
        if (submitLock.current) return;
        submitLock.current = true;
        setSubmitting(true);
        let user = profileUser;

        try {
            if (!user) {
                const credentials = await createUserWithEmailAndPassword(auth, email.trim(), password);
                user = credentials.user;
                setProfileUser(user);
                setPassword("");
            }

            if (auth.currentUser?.uid !== user.uid) {
                setProfileUser(null);
                user = null;
                throw new Error("Registration session changed");
            }

            const [roleId, activeStatuses] = await Promise.all([
                getDefaultUserRoleId(),
                getDocs(query(collection(db, "userStatus"), where("code", "==", "active"), limit(2))),
            ]);
            if (!roleId) throw new Error("Expected one userRole document with code 'user'");
            if (activeStatuses.size !== 1) throw new Error("Expected one userStatus document with code 'active'");

            const profileRef = doc(db, "userProfile", user.uid);
            const profile = {
                email: user.email ?? email.trim(),
                name: null,
                created_on: user.metadata.creationTime ?? new Date().toISOString(),
                role_id: roleId,
                status_id: activeStatuses.docs[0].id,
                last_signed_in: user.metadata.lastSignInTime ?? null,
            } satisfies UserProfileDocument;

            await runTransaction(db, async (transaction) => {
                if ((await transaction.get(profileRef)).exists()) return;
                transaction.set(profileRef, profile);
            });

            router.replace("/");
        } catch (errr) {
            if (user) {
                console.error("Unable to create the user profile", errr);
                setTitle("Profile setup incomplete");
                setMessage("Your account was created. Choose Finish setup to try saving your profile again.");
                setOpen(true);
                return;
            }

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
                setTitle("Warning");
                setMessage("Something went wrong. Please try again.");
                setOpen(true);
            }
        } finally {
            submitLock.current = false;
            setSubmitting(false);
        }
    }

    return (
        <div>
            <NavBar/>

            {profileUser ? (
                <div className="m-4 rounded border bg-white p-4">
                    <p className="mb-3">Finish setting up your account.</p>
                    <button type="button" onClick={handleRegister} disabled={submitting} className="rounded bg-teal-800 px-4 py-2 text-white disabled:opacity-60">
                        {submitting ? "Saving profile…" : "Finish setup"}
                    </button>
                </div>
            ) : <InputForm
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
                    title: submitting ? "Registering…" : "Register",
                    onPress: handleRegister
                }]}
            />}
            <Modal 
                open={open} 
                title={title}
                onClose={() => setOpen(false)} 
            >
                <p>{message}</p>
            </Modal>
        </div>
    )
}
