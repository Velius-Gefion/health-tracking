"use client";

import { useAuth } from "@/src/component/AuthProvider";
import FilterButtons from "@/src/component/FilterButtons";
import RolePicker from "@/src/component/RolePicker";
import SearchField from "@/src/component/SearchField";
import SideDrawer from "@/src/component/SideDrawer";
import Sidebar from "@/src/component/SideBar";
import { db } from "@/src/config/firebase";
import { banErrorMessage, banUser } from "@/src/features/userAdmin";
import { getUserRole, getUserRoleId, listUserRoles, updateUserRole, type UserRole } from "@/src/features/userRole";
import { getUserStatusId } from "@/src/features/userStatus";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import InviteUserDialog from "./InviteUserDialog";

type UserListEntry = Pick<UserProfile, "id" | "name" | "email"> & {
    role: string | null;
    roleId: string | null;
    roleCode: string | null;
    status: string | null;
    isBanned: boolean;
    lastSignedIn: Date | null;
};

const roleFilters = [
    { value: "all", label: "All" },
    { value: "user", label: "User" },
    { value: "manager", label: "Manager" },
    { value: "admin", label: "Admin" },
] as const;

type RoleFilter = (typeof roleFilters)[number]["value"];
const roleOrder = new Map<string, number>(roleFilters.map(({ value }, index) => [value, index]));

const userStatusNames = new Map<string, string>([["active", "Active"], ["inactive", "Inactive"], ["banned", "Banned"]]);

const signInDateFormat = new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeZone: "Asia/Manila",
});

function LastSignedIn({ date }: { date: Date | null }) {
    return date ? <time dateTime={date.toISOString()}>{signInDateFormat.format(date)}</time> : "—";
}

function UserDetails({ profile, roles, roleLoadFailed, canBan, onClose, onRoleSaved, onBanned }: {
    profile: UserListEntry;
    roles: UserRole[] | null;
    roleLoadFailed: boolean;
    canBan: boolean;
    onClose: () => void;
    onRoleSaved: (role: UserRole) => void;
    onBanned: (statusName: string) => void;
}) {
    const [roleId, setRoleId] = useState(profile.roleId ?? "");
    const [saving, setSaving] = useState(false);
    const [confirmBan, setConfirmBan] = useState(false);
    const [banning, setBanning] = useState(false);
    const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null);

    const canSave = !saving && !banning && roleId !== profile.roleId && roles?.some((role) => role.id === roleId);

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

    async function confirmUserBan() {
        if (!confirmBan || !canBan || banning || saving || profile.isBanned) return;
        setBanning(true);
        setFeedback(null);
        try {
            await banUser(profile.id);
            onBanned("Banned");
            setConfirmBan(false);
            setFeedback({ error: false, text: "User banned." });
        } catch (error) {
            setFeedback({ error: true, text: banErrorMessage(error) });
        } finally {
            setBanning(false);
        }
    }

    const details = [
        { label: "Name", value: profile.name || "—" },
        { label: "Email", value: profile.email || "—" },
        { label: "Status", value: profile.status || "—" },
        { label: "Last signed in", value: <LastSignedIn date={profile.lastSignedIn} /> },
    ];

    return (
        <SideDrawer
            title="User details"
            onClose={onClose}
            onSubmit={saveRole}
            closeLabel="Close"
            feedback={feedback && (
                <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "mb-3 text-red-700" : "mb-3 text-teal-800"}>
                    {feedback.text}
                </p>
            )}
            actions={(
                <button
                    type="submit"
                    disabled={!canSave}
                    className="rounded-lg bg-sky-800 px-4 py-2 font-medium text-white hover:bg-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-800 disabled:opacity-50"
                >
                    {saving ? "Saving…" : "Save role"}
                </button>
            )}
        >
            <div className="space-y-5 p-5 sm:p-6">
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
                            <RolePicker
                                label="Change role"
                                roles={roles}
                                value={roleId}
                                onChange={(id) => { setRoleId(id); setFeedback(null); }}
                                disabled={saving || banning}
                            />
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
                {canBan && !profile.isBanned && (
                    <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4">
                        {confirmBan ? (
                            <>
                                <p className="text-red-900">Ban {profile.name || profile.email || "this user"} from the portal?</p>
                                <div className="flex flex-wrap gap-2">
                                    <button type="button" disabled={banning || saving} onClick={confirmUserBan} className="rounded-lg bg-red-700 px-3 py-2 font-medium text-white hover:bg-red-800 disabled:opacity-50">
                                        {banning ? "Banning…" : "Confirm ban"}
                                    </button>
                                    <button type="button" disabled={banning} onClick={() => setConfirmBan(false)} className="rounded-lg border border-red-200 bg-white px-3 py-2 font-medium text-red-800 disabled:opacity-50">Cancel</button>
                                </div>
                            </>
                        ) : (
                            <button type="button" disabled={saving} onClick={() => setConfirmBan(true)} className="rounded-lg border border-red-300 bg-white px-3 py-2 font-medium text-red-800 hover:bg-red-100 disabled:opacity-50">Ban user</button>
                        )}
                    </div>
                )}
            </div>
        </SideDrawer>
    );
}

function UserList({ currentUserId }: { currentUserId: string }) {
    const [profiles, setProfiles] = useState<UserListEntry[] | null>(null);
    const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
    const [error, setError] = useState(false);
    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
    const [roles, setRoles] = useState<UserRole[] | null>(null);
    const [roleLoadFailed, setRoleLoadFailed] = useState(false);
    const [inviteOpen, setInviteOpen] = useState(false);
    const [profileRefresh, setProfileRefresh] = useState(0);
    const roleRequest = useRef<Promise<UserRole[]> | null>(null);

    const loadRoleOptions = useCallback(() => {
        if (roleRequest.current) return;

        const request = listUserRoles();
        roleRequest.current = request;
        void request.then((options) => {
            setRoles(options.sort((a, b) => {
                const aOrder = roleOrder.get(a.code?.trim().toLowerCase() ?? "") ?? roleOrder.size;
                const bOrder = roleOrder.get(b.code?.trim().toLowerCase() ?? "") ?? roleOrder.size;
                return aOrder - bOrder || (a.name ?? "").localeCompare(b.name ?? "");
            }));
        }).catch(() => {
            roleRequest.current = null;
            setRoleLoadFailed(true);
        });
    }, []);

    function retryRoleOptions() {
        if (!roleRequest.current) {
            setRoleLoadFailed(false);
            loadRoleOptions();
        }
    }

    function openProfile(profileId: string) {
        setSelectedProfileId(profileId);
        retryRoleOptions();
    }

    useEffect(() => {
        let active = true;

        async function loadProfiles() {
            try {
                const snapshot = await getDocs(collection(db, "userProfile"));
                const roles = new Map<string, ReturnType<typeof getUserRole>>();
                const statuses = new Map<string, Promise<{ name: string | null; banned: boolean } | null>>();
                const entries = await Promise.all(snapshot.docs.map(async (profile): Promise<UserListEntry> => {
                    const { name, email, role_id, status: storedStatus, status_id, last_signed_in } = profile.data();
                    const roleId = getUserRoleId(role_id);
                    if (roleId && !roles.has(roleId)) {
                        roles.set(roleId, getUserRole(roleId));
                    }
                    const statusId = getUserStatusId(storedStatus) ?? getUserStatusId(status_id);
                    if (statusId && !statuses.has(statusId)) {
                        statuses.set(statusId, getDoc(doc(db, "userStatus", statusId)).then((snapshot) => {
                            const status = snapshot.data();
                            const code = typeof status?.code === "string" ? status.code : statusId;
                            return { name: typeof status?.name === "string" ? status.name : userStatusNames.get(code) ?? null, banned: code === "banned" };
                        }).catch(() => null));
                    }
                    const [role, status] = await Promise.all([roleId ? roles.get(roleId) : undefined, statusId ? statuses.get(statusId) : undefined]);
                    const signInTime = typeof last_signed_in === "string" ? Date.parse(last_signed_in) : NaN;
                    return {
                        id: profile.id,
                        name: typeof name === "string" ? name : null,
                        email: typeof email === "string" ? email : "",
                        role: role?.name ?? null,
                        roleId,
                        roleCode: role?.code?.trim().toLowerCase() || role?.name?.trim().toLowerCase() || null,
                        status: status?.name ?? null,
                        isBanned: status?.banned ?? false,
                        lastSignedIn: Number.isFinite(signInTime) ? new Date(signInTime) : null,
                    };
                }));
                entries.sort((a, b) => a.email.localeCompare(b.email));

                if (active) {
                    setProfiles(entries);
                    setError(false);
                }
            } catch {
                if (active) setError(true);
            }
        }

        void loadProfiles();
        loadRoleOptions();
        return () => { active = false; };
    }, [loadRoleOptions, profileRefresh]);

    if (error && profiles === null) return <p role="alert">Unable to load users.</p>;
    if (profiles === null) return <p role="status">Loading users…</p>;

    const selectedProfile = profiles.find((profile) => profile.id === selectedProfileId);
    const query = search.trim().toLowerCase();
    const filteredProfiles = profiles.filter((profile) =>
        (roleFilter === "all" || profile.roleCode === roleFilter) &&
        (profile.email.toLowerCase().includes(query) || profile.name?.toLowerCase().includes(query)),
    );

    return (
        <div className="space-y-4">
            {error && <p role="alert" className="text-sm text-red-700">Couldn’t refresh the user list.</p>}
            <div className="flex flex-wrap items-center gap-3">
                <SearchField label="Search users by name or email" placeholder="Search name or email" value={search} onChange={setSearch} />
                <FilterButtons label="Filter users by role" options={roleFilters} value={roleFilter} onChange={setRoleFilter} />
                <button type="button" onClick={() => { setInviteOpen(true); retryRoleOptions(); }} className="rounded-lg bg-sky-800 px-4 py-2 text-sm font-medium text-white hover:bg-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-800 sm:ml-auto">New user</button>
            </div>
            <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
                <table aria-label="User profiles" className="w-full text-left text-sm">
                    <thead className="bg-gray-50">
                        <tr>
                            <th scope="col" className="px-4 py-3">Name</th>
                            <th scope="col" className="px-4 py-3">Email</th>
                            <th scope="col" className="px-4 py-3">Role</th>
                            <th scope="col" className="px-4 py-3">Status</th>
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
                                    openProfile(profile.id);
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
                                <td className={`px-4 py-3 ${profile.isBanned ? "font-medium text-red-700" : ""}`}>{profile.status || "—"}</td>
                                <td className="whitespace-nowrap px-4 py-3">
                                    <LastSignedIn date={profile.lastSignedIn} />
                                </td>
                            </tr>
                        ))}
                        {filteredProfiles.length === 0 && (
                            <tr>
                                <td colSpan={5} className="px-4 py-6 text-center text-slate-600">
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
                        roles={roles}
                        roleLoadFailed={roleLoadFailed}
                        canBan={selectedProfile.id !== currentUserId}
                        onClose={() => setSelectedProfileId(null)}
                        onBanned={(status) => setProfiles((current) => current?.map((profile) => profile.id === selectedProfile.id ? { ...profile, status, isBanned: true } : profile) ?? null)}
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
            {inviteOpen && (
                <InviteUserDialog
                    roles={roles}
                    roleLoadFailed={roleLoadFailed}
                    onClose={() => setInviteOpen(false)}
                    onCreated={() => setProfileRefresh((current) => current + 1)}
                />
            )}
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
                {/* <p className="mb-4 mt-1 text-sm text-gray-600">Signed in as {user?.email}</p> */}
                {user && <UserList key={user.uid} currentUserId={user.uid} />}
            </main>
        </div>
    );
}
