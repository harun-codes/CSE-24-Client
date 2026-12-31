"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  Settings,
  Save,
  Upload,
} from "lucide-react";

import { api } from "@/lib/auth-api";

// ==========================================
// SITE SETTINGS TYPE
// ==========================================

export type Site = {
  name: string;

  university: string;

  department: string;

  batch: string;

  theme: "system" | "dark" | "light";

  logo: string;

  registration: boolean;

  maintenance: boolean;

  version: number;
};

// ==========================================
// SITE SETTINGS HOOK
// ==========================================

export function useSite(
  admin: boolean,
) {
  const [site, setSite] =
    useState<Site>();

  const [error, fail] =
    useState(false);

  useEffect(() => {
    let live = true;

    let sequence = 0;

    async function read() {
      const current = ++sequence;

      try {
        const value =
          await api<Site>(
            "/site",
          );

        if (
          live &&
          sequence === current
        ) {
          setSite((old) =>
            old &&
            old.version >= value.version
              ? old
              : value,
          );

          fail(false);
        }
      } catch {
        if (
          live &&
          sequence === current
        ) {
          fail(true);
        }
      }
    }

    void read();

    const timer = admin
      ? undefined
      : window.setInterval(
          read,
          30000,
        );

    return () => {
      live = false;

      window.clearInterval(timer);
    };
  }, [admin]);

  return {
    site,
    setSite,
    error,
  };
}

// ==========================================
// FORM CONFIGURATION
// ==========================================

const fields = {
  name: "Website name",

  university: "University name",

  department: "Department name",

  batch: "Batch name",
};

const input =
  "mt-2 block min-h-11 w-full rounded-xl " +
  "border border-slate-300 bg-transparent p-3 " +
  "text-sm outline-none focus:ring-2 " +
  "focus:ring-indigo-500 dark:border-slate-600";

// ==========================================
// SETTINGS COMPONENT
// ==========================================

export default function SiteSettings({
  site,
  onSave,
}: {
  site: Site;

  onSave: (value: Site) => void;
}) {
  const [draft, set] =
    useState(site);

  const [busy, lock] =
    useState(false);

  const [message, say] =
    useState("");

  // ========================================
  // LOGO UPLOAD
  // ========================================

  function logo(file?: File) {
    if (!file) return;

    if (
      ![
        "image/jpeg",
        "image/png",
        "image/webp",
      ].includes(file.type) ||

      file.size > 3145728
    ) {
      say(
        "Use JPG, PNG or WebP up to 3 MB.",
      );

      return;
    }

    const reader = new FileReader();

    lock(true);

    say("");

    reader.onload = () => {
      set((old) => ({
        ...old,

        logo: String(reader.result),
      }));
    };

    reader.onerror = () => {
      say("Cannot read image.");
    };

    reader.onloadend = () => {
      lock(false);
    };

    reader.readAsDataURL(file);
  }

  // ========================================
  // SAVE SETTINGS
  // ========================================

  async function save() {
    lock(true);

    say("");

    try {
      const value = await api<Site>(
        "/admin/site",

        draft,

        true,

        "PATCH",
      );

      set(value);

      onSave(value);

      say(
        "Settings saved successfully.",
      );
    } catch {
      say(
        "Save failed. Reload to check the latest settings.",
      );
    } finally {
      lock(false);
    }
  }

  // ========================================
  // SETTINGS UI
  // ========================================

  return (
    <form
      className="
        mb-6 rounded-2xl
        border border-slate-200
        bg-white p-5 shadow-sm
        sm:p-6 dark:border-slate-700
        dark:bg-[#19223b]
      "
      onSubmit={(event) => {
        event.preventDefault();

        void save();
      }}
    >
      {/* HEADER */}

      <div className="mb-6 flex items-center gap-3">
        <div
          className="
            grid size-12 place-items-center
            rounded-2xl bg-indigo-100
            text-indigo-600
            dark:bg-indigo-950
            dark:text-indigo-300
          "
        >
          <Settings size={24} />
        </div>

        <div>
          <h2 className="text-xl font-bold">
            Website Settings
          </h2>

          <p className="mt-1 text-sm opacity-70">
            Manage branding and student access.
          </p>
        </div>
      </div>

      <fieldset
        disabled={busy}
        className="grid gap-5 sm:grid-cols-2"
      >
        {/* TEXT FIELDS */}

        {(
          Object.keys(fields) as (
            keyof typeof fields
          )[]
        ).map((key) => (
          <label
            key={key}
            className="text-sm font-semibold"
          >
            {fields[key]}

            <input
              required
              maxLength={100}
              className={input}
              value={draft[key]}
              onChange={(event) =>
                set({
                  ...draft,

                  [key]:
                    event.target.value,
                })
              }
            />
          </label>
        ))}

        {/* DEFAULT THEME */}

        <label className="text-sm font-semibold">
          Default theme

          <select
            className={
              input +
              " dark:bg-slate-900"
            }
            value={draft.theme}
            onChange={(event) =>
              set({
                ...draft,

                theme:
                  event.target.value as Site["theme"],
              })
            }
          >
            <option value="system">
              System
            </option>

            <option value="light">
              Light
            </option>

            <option value="dark">
              Dark
            </option>
          </select>
        </label>

        {/* LOGO INPUT */}

        <label className="min-w-0 text-sm font-semibold">
          Website logo

          <div
            className="
              mt-2 flex items-center
              gap-2 rounded-xl border
              border-slate-300 p-3
              dark:border-slate-600
            "
          >
            <Upload
              size={18}
              className="shrink-0 text-indigo-500"
            />

            <input
              type="file"
              className="min-w-0 w-full text-sm"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => {
                logo(
                  event.target.files?.[0],
                );

                event.target.value = "";
              }}
            />
          </div>
        </label>

        {/* LOGO PREVIEW */}

        {draft.logo && (
          <div className="flex items-center gap-4 sm:col-span-2">
            <img
              className="size-16 rounded-xl object-contain"
              src={draft.logo}
              alt="Logo preview"
            />

            <button
              type="button"
              className="text-sm font-semibold text-rose-500"
              onClick={() =>
                set({
                  ...draft,
                  logo: "",
                })
              }
            >
              Remove logo
            </button>
          </div>
        )}

        {/* REGISTRATION CONTROL */}

        <label
          className="
            flex cursor-pointer
            items-center justify-between
            gap-4 rounded-xl border
            border-slate-200 p-4
            dark:border-slate-700
          "
        >
          <div>
            <strong>
              Allow registration
            </strong>

            <p className="mt-1 text-xs opacity-70">
              Allow new student accounts.
            </p>
          </div>

          <input
            type="checkbox"
            className="size-5 accent-indigo-600"
            checked={draft.registration}
            onChange={(event) =>
              set({
                ...draft,

                registration:
                  event.target.checked,
              })
            }
          />
        </label>

        {/* MAINTENANCE MODE */}

        <label
          className="
            flex cursor-pointer
            items-center justify-between
            gap-4 rounded-xl border
            border-slate-200 p-4
            dark:border-slate-700
          "
        >
          <div>
            <strong>
              Maintenance mode
            </strong>

            <p className="mt-1 text-xs opacity-70">
              Temporarily block student study access.
            </p>
          </div>

          <input
            type="checkbox"
            className="size-5 accent-amber-600"
            checked={draft.maintenance}
            onChange={(event) =>
              set({
                ...draft,

                maintenance:
                  event.target.checked,
              })
            }
          />
        </label>

        {/* MAINTENANCE WARNING */}

        {draft.maintenance && (
          <div
            className="
              rounded-xl bg-amber-50
              p-4 text-sm text-amber-800
              sm:col-span-2
              dark:bg-amber-950
              dark:text-amber-300
            "
          >
            Saving will block student study
            access. Admin access will remain
            available.
          </div>
        )}

        {/* SAVE BUTTON */}

        <div className="sm:col-span-2">
          <button
            type="submit"
            className="
              inline-flex min-h-11
              items-center justify-center
              gap-2 rounded-xl
              bg-indigo-600 px-5 py-3
              text-sm font-semibold
              text-white shadow-sm
              hover:bg-indigo-700
              disabled:opacity-50
            "
          >
            <Save size={18} />

            {busy
              ? "Please wait…"
              : "Save Settings"}
          </button>
        </div>
      </fieldset>

      {message && (
        <p
          role="status"
          className={
            "mt-4 text-sm font-semibold " +
            (
              message.startsWith("Settings saved")
                ? "text-emerald-600 dark:text-emerald-300"
                : "text-rose-500"
            )
          }
        >
          {message}
        </p>
      )}
    </form>
  );
}