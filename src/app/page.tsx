"use client";


// import InputForm from "../component/InputForm";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ClipboardPlus, History } from "lucide-react";
import logo from "../component/assets/anhs-logo.png";
import NavBar from "../component/NavBar";
import { useAuth } from "@/src/component/AuthProvider";
import AppealForm from "@/src/component/AppealForm";
import { db } from "@/src/config/firebase";
import { watchUserConcerns, type Concern } from "@/src/features/concern";
import type { User } from "firebase/auth";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { type FormEvent, useEffect, useState } from "react";
import LoadingScreen from "../component/LoadingScreen";
import ConcernCard from "../component/ConcernCard";

function StudentConcerns({ user }: { user: User }) {
  const [concerns, setConcerns] = useState<Concern[] | null>(null);
  const [historyError, setHistoryError] = useState(false);
  const [studentNumber, setStudentNumber] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null);

  useEffect(() => watchUserConcerns(user.uid, setConcerns, () => setHistoryError(true)), [user.uid]);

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
      await addDoc(collection(db, "concerns"), { ...concern, updated_on: serverTimestamp() });
      setMessage("");
      setFeedback({ error: false, text: "Concern submitted." });
    } catch {
      setFeedback({ error: true, text: "Couldn’t submit your concern. Please try again." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <NavBar />
      <main className="portal-container space-y-6 py-8 sm:space-y-8 sm:py-12">
        {/* <header className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Health concerns</h1>
          <p className="mt-2 wrap-anywhere text-sm text-slate-600">Signed in as {user.displayName ?? user.email ?? "an ANHS user"}</p>
        </header> */}
        <header>
          <h1 className="portal-heading">Health concerns</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">Submit a concern and check its status or staff replies here.</p>
        </header>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-7">
          <section aria-labelledby="new-concern" className="portal-panel">
            <h2 id="new-concern" className="flex items-center gap-3 text-lg font-semibold">
              <ClipboardPlus size={20} aria-hidden="true" className="text-info-ink" /> New concern
            </h2>
            <form method="post" onSubmit={submitConcern} className="mt-5 space-y-4">
              <label className="block space-y-1.5 text-sm font-medium">
                <span className="block">Student number <span className="font-normal text-muted">(optional)</span></span>
                <input value={studentNumber} onChange={(event) => setStudentNumber(event.target.value)} disabled={submitting} className="portal-field" />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                <span className="block">Your concern</span>
                <textarea value={message} onChange={(event) => setMessage(event.target.value)} required disabled={submitting} rows={6} className="portal-field block resize-y" />
              </label>
              {feedback && (
                <p role={feedback.error ? "alert" : "status"} className={`rounded-xl px-3 py-2 text-sm ${feedback.error ? "bg-danger text-danger-ink" : "bg-success text-success-ink"}`}>
                  {feedback.text}
                </p>
              )}
              <button type="submit" disabled={submitting} className="portal-button w-full sm:w-auto">
                {submitting ? "Submitting…" : "Submit concern"}
              </button>
            </form>
          </section>

          <section aria-labelledby="previous-concerns" className="portal-panel bg-subtle">
            <h2 id="previous-concerns" className="flex items-center gap-3 text-lg font-semibold">
              <History size={20} aria-hidden="true" className="text-info-ink" /> Previous concerns
            </h2>
            {historyError ? (
              <p role="alert" className="mt-4 text-sm text-danger-ink">Couldn’t load your concerns. Please refresh the page to try again.</p>
            ) : concerns === null ? (
              <p role="status" className="mt-4 text-sm text-muted">Loading concerns…</p>
            ) : concerns.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-edge bg-surface p-4 text-sm text-muted">You haven’t submitted any concerns yet.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {concerns.map((concern) => <li key={concern.id}><ConcernCard concern={concern} /></li>)}
              </ul>
            )}
          </section>
        </div>
      </main>
    </>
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
    <>
      <NavBar />

      <main className="portal-container flex flex-1 items-center py-8 sm:py-14">
        <div className="grid w-full overflow-hidden rounded-3xl border border-line bg-surface shadow-sm md:grid-cols-[1.15fr_0.85fr]">
          <div className="flex flex-col justify-center p-6 sm:p-10 lg:min-h-[28rem] lg:p-14">
            <h1 className="max-w-xl text-4xl leading-[1.06] font-semibold tracking-[-0.055em] text-balance sm:text-5xl lg:text-6xl">
              ANHS Health Tracking Portal
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-muted sm:text-lg">
              Submit a health concern and follow up with school staff in one place.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/login"
                className="portal-button"
              >
                Log in <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/register"
                className="portal-button-secondary"
              >
                Create an account
              </Link>
            </div>
          </div>

          <div className="portal-crest relative hidden min-h-72 place-items-center overflow-hidden md:grid" aria-hidden="true">
            <div className="absolute size-80 rounded-full border border-white/15" />
            <div className="absolute size-60 rounded-full border border-white/20 bg-white/5" />
            <div className="relative grid size-36 place-items-center rounded-full border border-white/80 bg-white p-5 shadow-xl lg:size-40">
              <Image src={logo} alt="" sizes="120px" className="h-auto w-full object-contain" />
            </div>
          </div>
        </div>
      </main>

    </>
  );
}
