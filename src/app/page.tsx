"use client";


// import InputForm from "../component/InputForm";
import Image from "next/image";
import Link from "next/link";
import logo from "../component/assets/anhs-logo.png";
import NavBar from "../component/NavBar";
import { useAuth } from "@/src/component/AuthProvider";
import AppealForm from "@/src/component/AppealForm";
import { db } from "@/src/config/firebase";
import { newestConcernFirst, type Concern } from "@/src/features/concern";
import type { User } from "firebase/auth";
import { addDoc, collection, onSnapshot, query, where } from "firebase/firestore";
import { type FormEvent, useEffect, useState } from "react";
import LoadingScreen from "../component/LoadingScreen";
import ConcernCard from "../component/ConcernCard";

const fieldClassName = "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-800";

function StudentConcerns({ user }: { user: User }) {
  const [concerns, setConcerns] = useState<Concern[] | null>(null);
  const [historyError, setHistoryError] = useState(false);
  const [studentNumber, setStudentNumber] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null);

  useEffect(() => {
    const studentConcerns = query(collection(db, "concerns"), where("user_id", "==", user.uid));
    return onSnapshot(studentConcerns, (snapshot) => {
      const entries = snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }) as Concern);
      entries.sort(newestConcernFirst);
      setConcerns(entries);
    }, () => setHistoryError(true));
  }, [user.uid]);

  async function submitConcern(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const concernMessage = message.trim();
    if (!concernMessage) {
      setFeedback({ error: true, text: "Enter a description of your concern." });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const concern: Omit<Concern, "id"> = {
        user_id: user.uid,
        student_id: studentNumber.trim() || null,
        message: concernMessage,
        status: "pending",
        created_on: new Date().toISOString(),
      };
      await addDoc(collection(db, "concerns"), concern);
      setMessage("");
      setFeedback({ error: false, text: "Concern submitted." });
    } catch {
      setFeedback({ error: true, text: "Couldn’t submit your concern. Please try again." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-teal-50/60 font-sans text-slate-950">
      <NavBar />
      <main className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        {/* <header className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Health concerns</h1>
          <p className="mt-2 wrap-anywhere text-sm text-slate-600">Signed in as {user.displayName ?? user.email ?? "an ANHS user"}</p>
        </header> */}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section aria-labelledby="new-concern" className="rounded-2xl border border-teal-900/10 bg-white p-5 shadow-sm sm:p-6">
            <h2 id="new-concern" className="text-lg font-semibold">New concern</h2>
            <form method="post" onSubmit={submitConcern} className="mt-5 space-y-4">
              <label className="block space-y-1.5 text-sm font-medium">
                <span className="block">Student number <span className="font-normal text-slate-600">(optional)</span></span>
                <input value={studentNumber} onChange={(event) => setStudentNumber(event.target.value)} disabled={submitting} className={fieldClassName} />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                <span className="block">Your concern</span>
                <textarea value={message} onChange={(event) => setMessage(event.target.value)} required disabled={submitting} rows={6} className={`${fieldClassName} block resize-y`} />
              </label>
              {feedback && (
                <p role={feedback.error ? "alert" : "status"} className={`text-sm ${feedback.error ? "text-red-700" : "text-teal-800"}`}>
                  {feedback.text}
                </p>
              )}
              <button type="submit" disabled={submitting} className="w-full rounded-lg bg-teal-800 px-5 py-3 text-sm font-medium text-white hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800 disabled:opacity-60 sm:w-auto">
                {submitting ? "Submitting…" : "Submit concern"}
              </button>
            </form>
          </section>

          <section aria-labelledby="previous-concerns" className="rounded-2xl border border-teal-900/10 bg-white/60 p-5 sm:p-6">
            <h2 id="previous-concerns" className="text-lg font-semibold">Previous concerns</h2>
            {historyError ? (
              <p role="alert" className="mt-4 text-sm text-red-700">Couldn’t load your concerns. Please refresh the page to try again.</p>
            ) : concerns === null ? (
              <p role="status" className="mt-4 text-sm text-slate-600">Loading concerns…</p>
            ) : concerns.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600">You haven’t submitted any concerns yet.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {concerns.map((concern) => <li key={concern.id}><ConcernCard concern={concern} /></li>)}
              </ul>
            )}
          </section>
        </div>
        <Link href="/appeals" className="mt-6 inline-block text-sm font-medium text-teal-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4">Your appeals</Link>
      </main>
    </div>
  );
}
export default function Home() {
  const { user, bannedUser, loading: checking } = useAuth();

  if (checking) {
    return <LoadingScreen/>;
  }

  if (bannedUser) return <AppealForm key={bannedUser.uid} email={bannedUser.email} userId={bannedUser.uid} />;

  if (user) {
    return <StudentConcerns key={user.uid} user={user} />;
  }

  return (
    <div className="flex min-h-dvh flex-col bg-teal-50/60 font-sans text-slate-950">
      <NavBar />

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-5 py-10 sm:px-8 lg:py-16">
        <div className="grid w-full items-center gap-10 rounded-3xl border border-teal-900/10 bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-[1.2fr_1fr] lg:gap-12 lg:p-12">
          <div>
            <h1 className="max-w-lg text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              ANHS Health Tracking Portal
            </h1>
            <p className="mt-5 max-w-sm text-base leading-relaxed text-slate-600 sm:text-lg">
              The school health portal for ANHS students and staff.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/login"
                className="inline-flex min-h-12 items-center justify-center rounded-lg bg-teal-800 px-6 py-3 font-medium text-white transition-colors hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="inline-flex min-h-12 items-center justify-center rounded-lg border border-teal-800/30 px-6 py-3 font-medium text-teal-900 transition-colors hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800"
              >
                Create an account
              </Link>
            </div>
          </div>

          <div className="hidden aspect-square max-h-96 items-center justify-center rounded-2xl bg-linear-to-br from-teal-800 to-slate-950 p-8 lg:flex">
            <div className="flex aspect-square w-3/4 max-w-64 items-center justify-center rounded-full border border-white/25 bg-white/10 p-8">
              <Image src={logo} alt="" sizes="192px" className="h-auto w-full object-contain drop-shadow-lg" />
            </div>
          </div>
        </div>
      </main>

    </div>
  );
}
