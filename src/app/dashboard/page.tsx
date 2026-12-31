"use client";

import dynamic from "next/dynamic";

import {
  Loading,
  Notice,
  Failure,
  Busy,
} from "./_components/Feedback";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";

import {
  Camera,
  LockKeyhole,
  Monitor,
  Moon,
  Sun,
} from "lucide-react";

import { api } from "@/lib/auth-api";

import {
  useDashboardAccess,
} from "@/lib/use-dashboard-access";

import DashboardShell, {
  type Controls,
} from "./_components/DashboardShell";

import MobileBottomNav from "./_components/MobileBottomNav";

const Academics = dynamic(
  () => import("./_components/Academics"),
  {
    loading: () => (
      <p
        role="status"
        className="p-4"
      >
        Loading…
      </p>
    ),
  }
);

import Courses from "./_components/Courses";

const Students = dynamic(
  () => import("./Students"),
  {
    loading: () => (
      <p
        role="status"
        className="p-4"
      >
        Loading…
      </p>
    ),
  }
);

const ManageMaterials = dynamic(
  () => import("./_components/ManageMaterials"),
  {
    loading: () => (
      <p
        role="status"
        className="p-4"
      >
        Loading…
      </p>
    ),
  }
);
const StudentMaterials = dynamic(
  () => import("./_components/StudentMaterials"),
  {
    loading: () => (
      <p
        role="status"
        className="p-4"
      >
        Loading…
      </p>
    ),
  }
);

const NoticeBoard = dynamic(
  () => import("./_components/NoticeBoard"),
  {
    loading: () => (
      <p
        role="status"
        className="p-4"
      >
        Loading…
      </p>
    ),
  }
);

// ==========================================
// Types
// ==========================================

type Profile = {
  name: string;
  avatar: string | null;
  password: boolean;
  google: boolean;
};

type Member = {
  email: string;
  studentId?: string;
  role: string;
  status: string;
};

// ==========================================
// Shared Tailwind Styles
// ==========================================

const card =
  "min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-700 dark:bg-[#19223b]";

const heading =
  "font-display text-xl font-bold tracking-tight";

const muted =
  "text-sm text-slate-600 dark:text-slate-300";

const input =
  "mt-2 block min-h-12 w-full min-w-0 rounded-xl border border-slate-300 bg-transparent px-3 text-base font-normal focus:ring-2 focus:ring-indigo-500 dark:border-slate-500";

const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold disabled:opacity-50 motion-safe:transition motion-safe:active:scale-[0.97]";

const primary =
  btn +
  " bg-indigo-600 text-white hover:bg-indigo-700";

const soft =
  btn +
  " bg-indigo-50 text-indigo-800 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-200";

const layout =
  "grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] motion-safe:animate-intro";

// ==========================================
// Edit Profile
// ==========================================

function EditProfile({
  user,
  profile,
  saved,
}: {
  user: Member;
  profile: Profile;
  saved: (p: Profile) => void;
}) {
  const [name, setName] =
    useState(profile.name);

  const [photo, setPhoto] =
    useState<string | null | undefined>();

  const [busy, setBusy] = useState(false);

  const [message, setMessage] = useState("");

  const preview =
    photo === undefined
      ? profile.avatar
      : photo;

  // ==========================================
  // Read Profile Photo
  // ==========================================

  function read(file?: File) {
    if (!file) return;

    if (
      ![
        "image/jpeg",
        "image/png",
        "image/webp",
      ].includes(file.type) ||
      file.size > 3 * 1024 * 1024
    ) {
      setMessage(
        "Choose a JPG, PNG or WebP up to 3 MB."
      );

      return;
    }

    setBusy(true);

    setMessage("");

    const reader = new FileReader();

    reader.onload = () =>
      setPhoto(String(reader.result));

    reader.onerror = () =>
      setMessage("Could not read the file.");

    reader.onloadend = () =>
      setBusy(false);

    reader.readAsDataURL(file);
  }

  // ==========================================
  // Save Profile
  // ==========================================

  async function save(e: FormEvent) {
    e.preventDefault();

    if (!name.trim() || busy) return;

    setBusy(true);

    setMessage("");

    try {
      const result = await api<
        Pick<Profile, "name" | "avatar">
      >(
        "/profile",
        {
          name: name.trim(),
          avatar: photo,
        },
        true,
        "PATCH"
      );

      saved({
        ...profile,
        ...result,
      });

      setName(result.name);

      setPhoto(undefined);

      setMessage("Profile saved.");
    } catch {
      setMessage(
        "Could not save. Check your connection, name and image."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={layout}>
      {/* Profile Summary */}

      <section className={card + " text-center"}>
        {/* Cover */}

        <div className="h-20 rounded-xl bg-linear-to-br from-indigo-950 via-indigo-700 to-violet-500" />

        {/* Avatar */}

        <div className="mx-auto -mt-16 grid size-24 place-items-center overflow-hidden rounded-full bg-indigo-600 text-3xl font-bold text-white ring-4 ring-white dark:ring-slate-800">
          {preview ? (
            <img
              src={preview}
              alt="Profile preview"
              className="size-full object-cover"
            />
          ) : (
            Array.from(name.trim())[0]?.toUpperCase()
          )}
        </div>

        <h1 className={heading}>
          {profile.name}
        </h1>

        <p className={muted}>
          {user.email}
        </p>

        <p className="capitalize">
          {user.role === "admin"
            ? "Administrator"
            : "Student"}{" "}
          · {user.status}
        </p>

        {user.role === "student" && (
          <p>
            Student ID ·{" "}
            {user.studentId || "Unavailable"}
          </p>
        )}
      </section>

      {/* Edit Profile Form */}

      <form className={card} onSubmit={save}>
        <h2 className={heading}>
          Edit profile
        </h2>

        <label className="block font-semibold">
          Full name

          <input
            className={input}
            required
            maxLength={80}
            value={name}
            disabled={busy}
            onChange={e => {
              setName(e.target.value);
              setMessage("");
            }}
          />
        </label>

        <label className="block min-w-0">
          <span className="flex items-center gap-2 font-semibold">
            <Camera size={18} />
            Profile photo
          </span>

          <input
            aria-label="Profile photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={busy}
            className="mt-2 block w-full min-w-0 text-sm file:mr-2 file:min-h-11 file:rounded-xl file:bg-indigo-100 file:px-3 file:text-indigo-800"
            onChange={e => {
              read(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>

        <p className={muted}>
          JPG, PNG or WebP · Up to 3 MB · Square crop
        </p>

        {preview && (
          <button
            type="button"
            className={soft}
            disabled={busy}
            onClick={() => {
              setPhoto(null);
              setMessage("");
            }}
          >
            Remove photo
          </button>
        )}

        <Notice
          text={message}
          success={message === "Profile saved."}
        />

        <button
          className={primary + " w-full"}
          disabled={busy || !name.trim()}
        >
          <Busy
            busy={busy}
            label="Save changes"
          />
        </button>
      </form>
    </div>
  );
}

// ==========================================
// Settings
// ==========================================

function Settings({
  profile,
  controls,
}: {
  profile: Profile;
  controls: Controls;
}) {
  const {
    mode,
    change,
    mini,
    collapse,
  } = controls;

  const [busy, setBusy] = useState(false);

  const [message, setMessage] = useState("");

  // ==========================================
  // Change Password
  // ==========================================

  async function update(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (busy) return;

    const form = e.currentTarget;

    const values = new FormData(form);

    const currentPassword = String(
      values.get("current")
    );

    const newPassword = String(
      values.get("next")
    );

    if (newPassword !== values.get("confirm")) {
      return setMessage(
        "Passwords do not match."
      );
    }

    if (currentPassword === newPassword) {
      return setMessage(
        "Choose a different password."
      );
    }

    setBusy(true);

    setMessage("");

    try {
      await api("/auth/change-password", {
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });

      form.reset();

      setMessage(
        "Password updated. Other sessions signed out."
      );
    } catch {
      setMessage(
        "Update failed. Check your current password and connection."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={layout}>
      {/* Appearance */}

      <section className={card}>
        <h1 className={heading}>
          Appearance
        </h1>

        <div className="grid grid-cols-3 gap-2">
          {(
            ["light", "dark", "system"] as const
          ).map(m => {
            const Icon =
              m === "light"
                ? Sun
                : m === "dark"
                  ? Moon
                  : Monitor;

            return (
              <button
                key={m}
                aria-pressed={mode === m}
                onClick={() => change(m)}
                className={
                  btn +
                  " flex-col border border-slate-300 py-3 capitalize aria-pressed:bg-indigo-600 aria-pressed:text-white"
                }
              >
                <Icon size={19} />
                {m}
              </button>
            );
          })}
        </div>

        <p className={muted}>
          System follows your device theme.
        </p>

        <button
          className={soft}
          onClick={collapse}
          aria-pressed={mini}
        >
          Desktop sidebar ·{" "}
          {mini ? "Compact" : "Expanded"}
        </button>

        <p className={muted}>
          Preferences are saved in this browser.
        </p>
      </section>

      {/* Account Security */}

      <section className={card}>
        <h2
          className={
            heading + " flex items-center gap-2"
          }
        >
          <LockKeyhole size={20} />

          Account security
        </h2>

        {profile.google && (
          <p className={muted}>
            Google sign-in is connected. Manage your
            Google password in your Google Account.
          </p>
        )}

        {profile.password ? (
          <form
            className="space-y-4"
            onSubmit={update}
          >
            {(
              [
                "current",
                "next",
                "confirm",
              ] as const
            ).map(key => (
              <label
                key={key}
                className="block font-semibold"
              >
                {key === "current"
                  ? "Current password"
                  : key === "next"
                    ? "New password"
                    : "Confirm new password"}

                <input
                  type="password"
                  name={key}
                  required
                  disabled={busy}
                  className={input}
                  autoComplete={
                    key === "current"
                      ? "current-password"
                      : "new-password"
                  }
                  minLength={
                    key === "current" ? 1 : 8
                  }
                  maxLength={128}
                />
              </label>
            ))}

            <p className={muted}>
              Use 8–128 characters. This signs out
              your other sessions.
            </p>

            <Notice
              text={message}
              success={message.startsWith(
                "Password updated."
              )}
            />

            <button
              className={primary + " w-full"}
              disabled={busy}
            >
              <Busy
                busy={busy}
                label="Change password"
              />
            </button>
          </form>
        ) : (
          <p className={muted}>
            No StudyMate password is linked to this
            account.
          </p>
        )}
      </section>
    </div>
  );
}

// ==========================================
// Main Dashboard
// ==========================================

export default function Dashboard() {
  const {
    user,
    error,
  } = useDashboardAccess();

  const [profile, setProfile] =
    useState<Profile>();

  const [failed, setFailed] =
    useState(false);

  const [attempt, retry] =
    useState(0);

  // ==========================================
  // Load Profile
  // ==========================================

  useEffect(() => {
    if (!user) return;

    let active = true;

    setFailed(false);

    api<Profile>(
      "/profile",
      undefined,
      true
    )
      .then(p => {
        if (!p?.name) {
          throw Error();
        }

        if (active) {
          setProfile(p);
        }
      })
      .catch(() => {
        if (active) {
          setFailed(true);
        }
      });

    return () => {
      active = false;
    };
  }, [user, attempt]);

  // ==========================================
  // Authentication
  // ==========================================

  if (!user) {
    return (
      <div className="grid min-h-dvh place-content-center gap-3 p-5 text-center">
        {error ? (
          <p role="alert">{error}</p>
        ) : (
          <Loading label="Checking access…" />
        )}

        {error && (
          <>
            <button
              className={primary}
              onClick={() => location.reload()}
            >
              Retry
            </button>

            <a href="/login">
              Sign in
            </a>
          </>
        )}
      </div>
    );
  }

  const admin = user.role === "admin";

  const name =
    profile?.name ||
    user.name.trim() ||
    (admin ? "Admin" : "Student");

  // ==========================================
  // Dashboard Layout
  // ==========================================

  return (
    <DashboardShell
      admin={admin}
      name={name}
      avatar={profile?.avatar}
    >
      {controls => {
        const {
          tab,
          select,
        } = controls;

        let content;

        // Student Management

        if (
          admin &&
          (
            tab === "students" ||
            tab === "approval"
          )
        ) {
          content = (
            <div className="min-w-0 overflow-x-auto">
              <Students
                key={tab}
                pending={tab === "approval"}
              />
            </div>
          );
        }

        // Profile and Settings

        else if (
          tab === "profile" ||
          tab === "settings"
        ) {
          content = failed ? (
            <Failure
              message="Profile unavailable."
              retry={() => retry(n => n + 1)}
            />
          ) : !profile ? (
            <Loading label="Loading profile…" />
          ) : tab === "profile" ? (
            <EditProfile
              user={user}
              profile={profile}
              saved={setProfile}
            />
          ) : (
            <Settings
              profile={profile}
              controls={controls}
            />
          );
        }

        else if (tab === "materials") {
          content = admin ? <ManageMaterials /> : <StudentMaterials />;
        }


// ==========================================
// ADMIN AND STUDENT NOTICE BOARD
// ==========================================

else if (tab === "notices") {
  content = (
    <NoticeBoard
      key={admin ? "admin" : "student"}

      admin={admin}
    />
  );
}

        // Admin Courses

        else if (
          admin &&
          tab === "courses"
        ) {
          content = <Academics />;
        }

        // Overview and Student Courses

        else {
          content = (
            <Courses
              admin={admin}
              name={name}
              overview={tab === "overview"}
              select={select}
            />
          );
        }

        return (
          <>
            {content}

            <MobileBottomNav
              admin={admin}
              tab={tab}
              select={select}
            />
          </>
        );
      }}
    </DashboardShell>
  );
}