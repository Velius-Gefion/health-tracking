"use client";

import { auth, db } from "../../config/firebase";
import Modal from "@/src/component/Modal";
import PortalAuthCard from "@/src/component/PortalAuthCard";
import { getDefaultUserRoleId } from "@/src/features/userRole";
import { findActiveUserStatusId } from "@/src/features/userStatus";
import { FirebaseError } from "firebase/app";
import { createUserWithEmailAndPassword, type User } from "firebase/auth";
import { doc, runTransaction } from "firebase/firestore";
import { UserRoundPlus } from "lucide-react";
import Link from "next/link";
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

            const [roleId, statusId] = await Promise.all([
                getDefaultUserRoleId(),
                findActiveUserStatusId(),
            ]);
            if (!roleId) throw new Error("Expected one userRole document with code 'user'");
            if (!statusId) throw new Error("No Active status was found in the Firestore userStatus collection.");

            const profileRef = doc(db, "userProfile", user.uid);
            const profile = {
                email: user.email ?? email.trim(),
                name: null,
                created_on: user.metadata.creationTime ?? new Date().toISOString(),
                role_id: roleId,
                status: statusId,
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
        <PortalAuthCard
            title={profileUser ? "Finish setup" : "Create an account"}
            description={profileUser ? "Finish saving your profile to start using the portal." : "Register with your email address to submit and track your concerns."}
            icon={<UserRoundPlus size={21} aria-hidden="true" />}
        >
            {profileUser ? (
                <button type="button" onClick={handleRegister} disabled={submitting} className="portal-button mt-6 w-full">
                    {submitting ? "Saving profile…" : "Finish setup"}
                </button>
            ) : (
                <form method="post" onSubmit={(event) => { event.preventDefault(); void handleRegister(); }} className="mt-6 space-y-5">
                    <label className="block space-y-1.5 text-sm font-medium">
                        <span className="block">Email address</span>
                        <input type="email" name="email" autoComplete="email" required value={email}
                            disabled={submitting} onChange={(event) => setEmail(event.target.value)} className="portal-field" />
                    </label>
                    <label className="block space-y-1.5 text-sm font-medium">
                        <span className="block">Password</span>
                        <input type="password" name="password" autoComplete="new-password" minLength={6} required value={password}
                            aria-describedby="registration-password-help" disabled={submitting}
                            onChange={(event) => setPassword(event.target.value)} className="portal-field" />
                        <span id="registration-password-help" className="block text-xs font-normal text-muted">Use at least 6 characters.</span>
                    </label>
                    <button type="submit" disabled={submitting} className="portal-button w-full">
                        {submitting ? "Registering…" : "Register"}
                    </button>
                </form>
            )}
            {!profileUser && <p className="mt-5 border-t border-line pt-5 text-sm text-muted">Already registered? <Link href="/login" className="portal-link">Log in</Link></p>}
            <Modal open={open} title={title} onClose={() => setOpen(false)} widthClassName="max-w-md">
                <p>{message}</p>
            </Modal>
        </PortalAuthCard>
    )
}
