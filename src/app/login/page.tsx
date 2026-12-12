"use client";

import { auth, db } from "../../config/firebase";
import NavBar from "@/src/component/NavBar";
import { isUserBanned } from "@/src/features/userStatus";
import { FirebaseError } from "firebase/app";
import { sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDocFromServer, runTransaction } from "firebase/firestore";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useRef, useState } from "react";

const resetMessage = "If an account exists for that email, you’ll receive a link to reset your password.";
const fieldClassName = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-800";

export default function Login() {
    const router = useRouter();
    const emailInput = useRef<HTMLInputElement>(null);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [recovering, setRecovering] = useState(false);
    const [pending, setPending] = useState(false);
    const [feedback, setFeedback] = useState<{ kind: "error" | "success"; text: string } | null>(null);

    function toggleRecovery() {
        setRecovering(!recovering);
        setPassword("");
        setFeedback(null);
        emailInput.current?.focus();
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending) return;
        setPending(true);
        setFeedback(null);

        try {
            if (recovering) {
                await sendPasswordResetEmail(auth, email.trim());
                setFeedback({ kind: "success", text: resetMessage });
                return;
            }

            const { user } = await signInWithEmailAndPassword(auth, email.trim(), password);
            const profileRef = doc(db, "userProfile", user.uid);
            let banned;
            try {
                const profile = await getDocFromServer(profileRef);
                banned = await isUserBanned(profile.data());
            } catch (error) {
                if (auth.currentUser?.uid === user.uid) await signOut(auth);
                throw error;
            }
            if (banned) {
                router.replace("/");
                return;
            }

            const lastSignInTime = user.metadata.lastSignInTime;

            if (lastSignInTime) {
                await runTransaction(db, async (transaction) => {
                    const profile = await transaction.get(profileRef);
                    if (!profile.exists()) return;

                    const previousTime = Date.parse(profile.data().last_signed_in);
                    if (previousTime >= Date.parse(lastSignInTime)) return;

                    transaction.update(profileRef, { last_signed_in: lastSignInTime });
                }).catch((error) => console.error("Unable to save last sign-in time", error));
            }

            router.replace("/");
        } catch (error) {
            const code = error instanceof FirebaseError ? error.code : undefined;
            if (recovering && code === "auth/user-not-found") {
                setFeedback({ kind: "success", text: resetMessage });
                return;
            }

            let text = recovering ? "We couldn’t send a reset link. Please try again." : "We couldn’t log you in. Please try again.";
            switch (code) {
                case "auth/invalid-credential":
                case "auth/wrong-password":
                case "auth/user-not-found":
                    text = "Check your email and password and try again.";
                    break;
                case "auth/invalid-email":
                    text = "Enter a valid email address.";
                    break;
                case "auth/user-disabled":
                    text = "This account is disabled. Contact the school for help.";
                    break;
                case "auth/too-many-requests":
                    text = "Too many attempts. Please wait a few minutes and try again.";
                    break;
                case "auth/network-request-failed":
                    text = "Check your internet connection and try again.";
                    break;
            }
            setFeedback({ kind: "error", text });
        } finally {
            setPending(false);
        }
    }

    return (
        <div className="flex min-h-dvh flex-col bg-teal-50/60 font-sans text-slate-950">
            <NavBar />
            <main className="mx-auto flex w-full max-w-md flex-1 items-center px-5 py-10 sm:py-16">
                <section className="w-full rounded-2xl border border-teal-900/10 bg-white p-6 shadow-sm sm:p-8" aria-labelledby="login-title">
                    <h1 id="login-title" className="text-3xl font-semibold tracking-tight">
                        {recovering ? "Reset your password" : "Log in"}
                    </h1>
                    {recovering && <p className="mt-2 text-sm leading-relaxed text-slate-600">Enter the email address you use for the ANHS portal.</p>}

                    <form method="post" onSubmit={handleSubmit} className="mt-6 space-y-5">
                        <label className="block space-y-1.5 text-sm font-medium">
                            <span className="block">Email address</span>
                            <input
                                ref={emailInput}
                                name="email"
                                type="email"
                                autoComplete={recovering ? "email" : "username"}
                                required
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                className={fieldClassName}
                            />
                        </label>
                        {!recovering && (
                            <label className="block space-y-1.5 text-sm font-medium">
                                <span className="block">Password</span>
                                <input
                                    name="password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    className={fieldClassName}
                                />
                            </label>
                        )}

                        {feedback && (
                            <p
                                role={feedback.kind === "error" ? "alert" : "status"}
                                className={`rounded-lg px-3 py-2 text-sm ${feedback.kind === "error" ? "bg-red-50 text-red-800" : "bg-teal-50 text-teal-900"}`}
                            >
                                {feedback.text}
                            </p>
                        )}

                        <button type="submit" disabled={pending} className="w-full rounded-lg bg-teal-800 px-4 py-3 font-medium text-white hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800 disabled:cursor-wait disabled:opacity-70">
                            {recovering ? (pending ? "Sending…" : "Send reset link") : (pending ? "Logging in…" : "Log in")}
                        </button>
                    </form>

                    <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm font-medium text-teal-800">
                        <button type="button" disabled={pending} onClick={toggleRecovery} className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-60">
                            {recovering ? "Back to log in" : "Forgot password?"}
                        </button>
                        {!recovering && <Link href="/register" className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-4">Create an account</Link>}
                    </div>
                </section>
            </main>
        </div>
    );
}
