"use client";

import { useAuth } from "@/src/component/AuthProvider";
import Sidebar from "@/src/component/SideBar";
import { db } from "@/src/config/firebase";
import { getUserRole, getUserRoleId, listUserRoles, updateUserRole, type UserRole } from "@/src/features/userRole";
import { collection, getDocs } from "firebase/firestore";
import { Search, X } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";

type UserListEntry = Pick<UserProfile, "id" | "name" | "email"> & {
    role: string | null;
    roleId: string | null;
    roleCode: string | null;
    lastSignedIn: Date | null;
};

const roleFilters = [
    { code: "all", label: "All" },
    { code: "user", label: "User" },
    { code: "manager", label: "Manager" },
    { code: "admin", label: "Admin" },
] as const;

type RoleFilter = (typeof roleFilters)[number]["code"];
const roleOrder = new Map<string, number>(roleFilters.map(({ code }, index) => [code, index]));

const signInDateFormat = new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeZone: "Asia/Manila",
});

function LastSignedIn({ date }: { date: Date | null }) {
    return date ? <time dateTime={date.toISOString()}>{signInDateFormat.format(date)}</time> : "—";
}

function UserDetails({ profile, onClose, onRoleSaved }: {
    profile: UserListEntry;
    onClose: () => void;
    onRoleSaved: (role: UserRole) => void;
}) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [roles, setRoles] = useState<UserRole[] | null>(null);
    const [roleLoadFailed, setRoleLoadFailed] = useState(false);
    const [roleId, setRoleId] = useState(profile.roleId ?? "");
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (dialog && !dialog.open) dialog.showModal();
    }, []);

    useEffect(() => {
        let active = true;
        void listUserRoles().then((options) => {
            if (!active) return;
            setRoles(options.sort((a, b) => {
                const aOrder = roleOrder.get(a.code?.trim().toLowerCase() ?? "") ?? roleOrder.size;
                const bOrder = roleOrder.get(b.code?.trim().toLowerCase() ?? "") ?? roleOrder.size;
                return aOrder - bOrder || (a.name ?? "").localeCompare(b.name ?? "");
            }));
        }).catch(() => {
            if (active) setRoleLoadFailed(true);
        });
        return () => { active = false; };
    }, []);

    const canSave = !saving && roleId !== profile.roleId && roles?.some((role) => role.id === roleId);

    async function saveRole(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!canSave) return;

        setSaving(true);
        setFeedback(null);
        try {
            const role = await updateUserRole(profile.id, profile.roleId, roleId);
            if (!role) {
                setFeedback({ error: true, text: "The user or role changed. Refresh the page and try again." });
                return;
            }

            onRoleSaved(role);
            setFeedback({ error: false, text: "Role updated." });
        } catch {
            setFeedback({ error: true, text: "Couldn’t save the role. Please try again." });
        } finally {
            setSaving(false);
        }
    }

    const details = [
        { label: "Name", value: profile.name || "—" },
        { label: "Email", value: profile.email || "—" },
        { label: "Last signed in", value: <LastSignedIn date={profile.lastSignedIn} /> },
    ];

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="user-details-title"
            className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-lg overflow-hidden border-l border-slate-200 bg-white p-0 text-slate-950 shadow-xl backdrop:bg-slate-950/45"
            onClose={onClose}
            onClick={(event) => {
                if (event.target === event.currentTarget) event.currentTarget.close();
            }}
        >
            <div className="flex h-full flex-col">
                <header className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
                    <h2 id="user-details-title" className="text-lg font-semibold">User details</h2>
                    <button
                        type="button"
                        aria-label="Close user details"
                        className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-sky-700"
                        onClick={() => dialogRef.current?.close()}
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </header>
                <form onSubmit={saveRole} className="flex min-h-0 flex-1 flex-col text-sm">
                    <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain p-5 sm:p-6">
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <h3 className="font-semibold">Role</h3>
                                {roleLoadFailed ? (
                                    <p role="alert" className="text-red-700">Couldn’t load roles. Reopen the panel to try again.</p>
                                ) : roles === null ? (
                                    <p role="status" className="text-slate-600">Loading roles…</p>
                                ) : roles.length === 0 ? (
                                    <p role="status" className="text-slate-600">No roles are available.</p>
                                ) : (
                                    <fieldset disabled={saving} className="inline-flex min-w-0 flex-wrap gap-1 rounded-full border border-slate-200 bg-slate-100 p-1 disabled:opacity-60">
                                        <legend className="sr-only">Change role</legend>
                                        {roles.map((role) => (
                                            <label key={role.id}>
                                                <input
                                                    type="radio"
                                                    name="user-role"
                                                    value={role.id}
                                                    checked={roleId === role.id}
                                                    onChange={() => { setRoleId(role.id); setFeedback(null); }}
                                                    className="peer sr-only"
                                                />
                                                <span className="block cursor-pointer rounded-full px-3 py-1.5 font-medium text-slate-600 hover:text-slate-950 peer-checked:bg-sky-800 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sky-800">
                                                    {role.name}
                                                </span>
                                            </label>
                                        ))}
                                    </fieldset>
                                )}
                            </div>
                            <p className="mt-2 text-slate-600">Current role: {profile.role || "—"}</p>
                        </div>

                        <dl className="divide-y divide-slate-200 rounded-xl border border-slate-200">
                            {details.map(({ label, value }) => (
                                <div key={label} className="grid gap-1 px-4 py-3 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-4">
                                    <dt className="text-slate-600">{label}</dt>
                                    <dd className="wrap-anywhere font-medium">{value}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>

                    <footer className="shrink-0 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
                        {feedback && (
                            <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "mb-3 text-red-700" : "mb-3 text-teal-800"}>
                                {feedback.text}
                            </p>
                        )}
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => dialogRef.current?.close()}
                                className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-800"
                            >
                                Close
                            </button>
                            <button
                                type="submit"
                                disabled={!canSave}
                                className="rounded-lg bg-sky-800 px-4 py-2 font-medium text-white hover:bg-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-800 disabled:opacity-50"
                            >
                                {saving ? "Saving…" : "Save role"}
                            </button>
                        </div>
                    </footer>
                </form>
            </div>
        </dialog>
    );
}

function UserList({ currentUserId }: { currentUserId: string }) {
    const [profiles, setProfiles] = useState<UserListEntry[] | null>(null);
    const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
    const [error, setError] = useState(false);
    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");

    useEffect(() => {
        let active = true;

        async function loadProfiles() {
            try {
                const snapshot = await getDocs(collection(db, "userProfile"));
                const roles = new Map<string, ReturnType<typeof getUserRole>>();
                const entries = await Promise.all(snapshot.docs.map(async (profile): Promise<UserListEntry> => {
                    const { name, email, role_id, last_signed_in } = profile.data();
                    const roleId = getUserRoleId(role_id);
                    if (roleId && !roles.has(roleId)) {
                        roles.set(roleId, getUserRole(roleId));
                    }
                    const role = roleId ? await roles.get(roleId) : undefined;
                    const signInTime = typeof last_signed_in === "string" ? Date.parse(last_signed_in) : NaN;
                    return {
                        id: profile.id,
                        name: typeof name === "string" ? name : null,
                        email: typeof email === "string" ? email : "",
                        role: role?.name ?? null,
                        roleId,
                        roleCode: role?.code?.trim().toLowerCase() || role?.name?.trim().toLowerCase() || null,
                        lastSignedIn: Number.isFinite(signInTime) ? new Date(signInTime) : null,
                    };
                }));
                entries.sort((a, b) => a.email.localeCompare(b.email));

                if (active) setProfiles(entries);
            } catch {
                if (active) setError(true);
            }
        }

        void loadProfiles();
        return () => { active = false; };
    }, []);

    if (error) return <p role="alert">Unable to load users.</p>;
    if (profiles === null) return <p role="status">Loading users…</p>;

    const selectedProfile = profiles.find((profile) => profile.id === selectedProfileId);
    const query = search.trim().toLowerCase();
    const filteredProfiles = profiles.filter((profile) =>
        (roleFilter === "all" || profile.roleCode === roleFilter) &&
        (profile.email.toLowerCase().includes(query) || profile.name?.toLowerCase().includes(query)),
    );

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
                <label className="relative w-full sm:w-72">
                    <span className="sr-only">Search users by name or email</span>
                    <Search size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-500" />
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search name or email"
                        className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm focus-visible:outline-2 focus-visible:outline-sky-700"
                    />
                </label>
                <div role="group" aria-label="Filter users by role" className="inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-1">
                    {roleFilters.map(({ code, label }) => (
                        <button
                            key={code}
                            type="button"
                            aria-pressed={roleFilter === code}
                            onClick={() => setRoleFilter(code)}
                            className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 aria-pressed:bg-sky-100 aria-pressed:text-sky-900 focus-visible:outline-2 focus-visible:outline-sky-700"
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>
            <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
                <table aria-label="User profiles" className="w-full text-left text-sm">
                    <thead className="bg-gray-50">
                        <tr>
                            <th scope="col" className="px-4 py-3">Name</th>
                            <th scope="col" className="px-4 py-3">Email</th>
                            <th scope="col" className="px-4 py-3">Role</th>
                            <th scope="col" className="px-4 py-3">Last signed in</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {filteredProfiles.map((profile) => (
                            <tr
                                key={profile.id}
                                className="cursor-pointer hover:bg-slate-50 focus-within:bg-slate-50"
                                onClick={(event) => {
                                    event.currentTarget.querySelector("button")?.focus();
                                    setSelectedProfileId(profile.id);
                                }}
                            >
                                <td className="px-4 py-3">
                                    <button
                                        type="button"
                                        aria-haspopup="dialog"
                                        aria-label={`View details for ${profile.name || profile.email || "this user"}`}
                                        className="inline-flex items-center gap-1 rounded-sm text-left font-medium focus-visible:outline-2 focus-visible:outline-offset-4"
                                    >
                                        {profile.name || "—"}
                                        {/* <ChevronRight size={16} aria-hidden="true" className="shrink-0" /> */}
                                    </button>
                                </td>
                                <td className="px-4 py-3">{profile.email || "—"}</td>
                                <td className="px-4 py-3">{profile.role || "—"}</td>
                                <td className="whitespace-nowrap px-4 py-3">
                                    <LastSignedIn date={profile.lastSignedIn} />
                                </td>
                            </tr>
                        ))}
                        {filteredProfiles.length === 0 && (
                            <tr>
                                <td colSpan={4} className="px-4 py-6 text-center text-slate-600">
                                    <span role="status">
                                        {profiles.length === 0 ? "No users found." : "No users match your search or filter."}
                                    </span>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
                {selectedProfile && (
                    <UserDetails
                        key={selectedProfile.id}
                        profile={selectedProfile}
                        onClose={() => setSelectedProfileId(null)}
                        onRoleSaved={(role) => {
                            const id = selectedProfile.id;
                            setProfiles((current) => current?.map((profile) => profile.id === id ? {
                                ...profile,
                                role: role.name,
                                roleId: role.id,
                                roleCode: role.code?.trim().toLowerCase() || null,
                            } : profile) ?? null);
                            if (id === currentUserId && role.code !== "admin") window.location.reload();
                        }}
                    />
                )}
            </div>
        </div>
    );
}

export default function Users() {
    const { user } = useAuth();

    return (
        <div className="flex flex-row min-h-screen">
            <Sidebar />
            <main className="min-w-0 flex-1 p-4">
                <h1 className="text-2xl font-semibold">Users</h1>
                <p className="mb-4 mt-1 text-sm text-gray-600">Signed in as {user?.email}</p>
                {user && <UserList key={user.uid} currentUserId={user.uid} />}
            </main>
        </div>
    );
}
