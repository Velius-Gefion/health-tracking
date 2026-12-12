"use client";

import SideDrawer from "@/src/component/SideDrawer";
import RolePicker from "@/src/component/RolePicker";
import { auth } from "@/src/config/firebase";
import { createInvitedUser } from "@/src/features/userAdmin";
import type { UserRole } from "@/src/features/userRole";
import { FirebaseError } from "firebase/app";
import { sendPasswordResetEmail } from "firebase/auth";
import { Mail } from "lucide-react";
import { type FormEvent, useState } from "react";

const inputClassName = "mt-1.5 w-full rounded-lg border border-edge px-3 py-2 focus-visible:outline-2 focus-visible:outline-focus disabled:bg-subtle";

export default function InviteUserDialog({ roles, roleLoadFailed, onClose, onCreated }: {
    roles: UserRole[] | null;
    roleLoadFailed: boolean;
    onClose: () => void;
    onCreated: () => void;
}) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [roleId, setRoleId] = useState<string | null>(null);
    const [invitedEmail, setInvitedEmail] = useState<string | null>(null);
    const [sent, setSent] = useState(false);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const availableRoles = roles?.filter((role) => role.code === "user" || role.code === "manager" || role.code === "admin");
    const selectedRoleId = roleId ?? availableRoles?.find((role) => role.code === "user")?.id;

    async function inviteUser(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending || sent || (!invitedEmail && !selectedRoleId)) return;

        setPending(true);
        setError(null);
        let recipient = invitedEmail;
        try {
            if (!recipient && selectedRoleId) {
                const { data } = await createInvitedUser({ name: name.trim(), email: email.trim(), roleId: selectedRoleId });
                recipient = data.email;
                setInvitedEmail(recipient);
                onCreated();
            }

            if (!recipient) return;
            await sendPasswordResetEmail(auth, recipient);
            setSent(true);
        } catch (error) {
            setError(recipient
                ? "The account is ready. Try sending the setup email again."
                : error instanceof FirebaseError && ["functions/already-exists", "functions/invalid-argument", "functions/failed-precondition"].includes(error.code)
                    ? error.message
                    : "Couldn’t create the account. Please try again.");
        } finally {
            setPending(false);
        }
    }

    return (
        <SideDrawer
            title="New user"
            onClose={onClose}
            onSubmit={inviteUser}
            dismissible={!pending}
            closeOnBackdrop={false}
            closeLabel={invitedEmail ? "Close" : "Cancel"}
            feedback={(
                <>
                    {error && <p role="alert" className="mb-3 text-danger-ink">{error}</p>}
                    {sent && <p role="status" className="mb-3 wrap-anywhere text-success-ink">Setup email requested for {invitedEmail}.</p>}
                </>
            )}
            actions={!sent && (
                <button type="submit" disabled={pending || (!invitedEmail && !selectedRoleId)} className="rounded-lg bg-primary px-4 py-2 font-medium text-white hover:bg-primary-hover disabled:opacity-50">
                    {pending ? "Working…" : invitedEmail ? "Retry email" : "Create user"}
                </button>
            )}
        >
            <div className="divide-y divide-line px-5 sm:px-6">
                <section aria-labelledby="invite-account-title" className="space-y-4 py-5">
                    <h3 id="invite-account-title" className="font-semibold">Account</h3>
                    <label className="block font-medium">
                        Full name <span className="font-normal text-muted">(optional)</span>
                        <input autoComplete="off" value={name} onChange={(event) => setName(event.target.value)} maxLength={128} disabled={pending || !!invitedEmail} className={inputClassName} />
                    </label>
                    <label className="block font-medium">
                        Email address
                        <input type="email" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} disabled={pending || !!invitedEmail} className={inputClassName} />
                    </label>
                </section>
                <section aria-labelledby="invite-role-title" className="space-y-3 py-5">
                    <h3 id="invite-role-title" className="font-semibold">Role</h3>
                    {roleLoadFailed ? <p role="alert" className="text-danger-ink">Couldn’t load roles. Reopen the panel to try again.</p>
                        : !availableRoles ? <p role="status" className="text-muted">Loading roles…</p>
                        : availableRoles.length === 0 ? <p role="status" className="text-muted">No roles are available.</p>
                        : (
                            <RolePicker
                                label="Role for the new user"
                                roles={availableRoles}
                                value={selectedRoleId}
                                onChange={setRoleId}
                                disabled={pending || !!invitedEmail}
                            />
                        )}
                </section>
                <section aria-labelledby="invite-email-title" className="space-y-3 py-5">
                    <h3 id="invite-email-title" className="font-semibold">Email</h3>
                    <div className="flex items-start gap-3 rounded-xl border border-info-line bg-info p-4">
                        <Mail size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-info-ink" />
                        <div>
                            <p className="font-medium">Send setup email</p>
                            <p className="mt-1 leading-relaxed text-muted">The new user chooses their password using the link in the email.</p>
                        </div>
                    </div>
                </section>
            </div>
        </SideDrawer>
    );
}
