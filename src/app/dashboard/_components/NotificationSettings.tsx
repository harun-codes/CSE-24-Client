"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  api,
} from "@/lib/auth-api";

// ==========================================
// Notification Preference Labels
// ==========================================

const labels = {
  notices: "Notice updates",

  changes: "Schedule changes",

  exams: "Exams",

  assignments: "Assignments",

  deadlines: "Other deadlines",

  h72: "3 days before",

  h24: "1 day before",

  h3: "3 hours before",
};

type Key = keyof typeof labels;

type Prefs = Record<Key, boolean>;

// ==========================================
// API Configuration
// ==========================================

const path =
  "/study/notices/notifications/preferences";

// ==========================================
// Shared Styles
// ==========================================

const panel =
  "mb-4 rounded-2xl border " +
  "border-slate-200 p-4 " +
  "dark:border-slate-700";

const btn =
  "rounded-xl bg-indigo-600 " +
  "px-4 py-2 text-sm " +
  "font-semibold text-white " +
  "disabled:opacity-50";

const field =
  "min-w-0 rounded-xl border " +
  "bg-white p-2 " +
  "dark:bg-slate-800 " +
  "dark:border-slate-600";

// ==========================================
// STUDENT NOTIFICATION SETTINGS
// ==========================================

export default function NotificationSettings() {
  const [data, set] =
    useState<Prefs>();

  const [busy, lock] =
    useState(false);

  const [msg, say] =
    useState("");

  const [tick, retry] =
    useState(0);

  // ========================================
  // Load Saved Preferences
  // ========================================

  useEffect(() => {
    let active = true;

    api<Prefs>(
      path,
      undefined,
      true,
    )
      .then((preferences) => {
        if (active) {
          set(preferences);

          say("");
        }
      })
      .catch(() => {
        if (active) {
          say(
            "Could not load preferences.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, [tick]);

  // ========================================
  // Save Preferences
  // ========================================

  async function save() {
    if (!data || busy) return;

    lock(true);

    say("");

    try {
      const result = await api<Prefs>(
        path,
        data,
        true,
        "POST",
      );

      set(result);

      window.dispatchEvent(
        new Event("sm:sync"),
      );

      say("Preferences saved.");
    } catch {
      say(
        "Could not save. Please retry.",
      );
    } finally {
      lock(false);
    }
  }

  // ========================================
  // Preferences UI
  // ========================================

  return (
    <details className={panel}>
      <summary
        className="
          cursor-pointer
          font-semibold
        "
      >
        Notification preferences
      </summary>

      {data ? (
        <fieldset
          disabled={busy}
          className="mt-4 space-y-4"
        >
          <p className="text-sm">
            Choose inbox updates and reminder
            times. Turning an option off hides
            matching notifications.
          </p>

          {/* Preference Options */}

          <div
            className="
              grid gap-3
              sm:grid-cols-2
            "
          >
            {(
              Object.keys(labels) as Key[]
            ).map((key) => (
              <label
                key={key}
                className="
                  flex items-center
                  gap-2
                "
              >
                <input
                  type="checkbox"
                  className="
                    size-4
                    accent-indigo-600
                  "
                  checked={data[key]}
                  onChange={(event) => {
                    set({
                      ...data,

                      [key]:
                        event.target.checked,
                    });

                    say("");
                  }}
                />

                {labels[key]}
              </label>
            ))}
          </div>

          {/* Save Button */}

          <button
            type="button"
            className={btn}
            onClick={save}
          >
            {busy
              ? "Saving…"
              : "Save preferences"}
          </button>
        </fieldset>
      ) : msg ? (
        <button
          type="button"
          className={btn}
          onClick={() =>
            retry(
              (value) => value + 1,
            )
          }
        >
          Retry
        </button>
      ) : (
        "Loading…"
      )}

      {/* Status Message */}

      <p
        role="status"
        className="mt-2 text-sm"
      >
        {msg}
      </p>
    </details>
  );
}

// ==========================================
// ADMIN REMINDER TYPES
// ==========================================

type Schedule = {
  kind: string;

  due: number | null;

  revision: string;
};

type Result = {
  reminder: Schedule | null;
};

type ReminderProps = {
  row: {
    _id: string;

    version: number;

    category: string;
  };
};

// ==========================================
// ADMIN REMINDER EDITOR
// ==========================================

export function ReminderEditor({
  row,
}: ReminderProps) {
  const [loaded, ready] =
    useState(false);

  const [data, set] =
    useState<Schedule | null>(null);

  const [kind, choose] = useState(
    [
      "Exam",
      "Assignment",
    ].includes(row.category)
      ? row.category
      : "Deadline",
  );

  const [time, change] =
    useState("");

  const [busy, lock] =
    useState(false);

  const [msg, say] =
    useState("");

  // ========================================
  // Load, Save or Cancel Reminder
  // ========================================

  async function run(
    action: "load" | "save" | "cancel",
  ) {
    if (busy) return;

    const due = Date.parse(
      time + ":00+06:00",
    );

    // Validate Bangladesh Time

    if (
      action === "save" &&
      (
        !Number.isFinite(due) ||
        due <= Date.now()
      )
    ) {
      say(
        "Select a future time in Bangladesh.",
      );

      return;
    }

    lock(true);

    say("");

    try {
      const result = await api<Result>(
        "/admin/notice-board/notifications/schedule",

        {
          id: row._id,

          version: row.version,

          action,

          kind,

          due:
            action === "save"
              ? due
              : null,

          revision:
            data?.revision ?? null,
        },

        true,

        "POST",
      );

      const reminder =
        result.reminder;

      set(reminder);

      ready(true);

      if (reminder) {
        choose(reminder.kind);
      }

      // Convert the stored time to
      // Bangladesh local input format.

      change(
        reminder?.due
          ? new Date(
              reminder.due +
                21600000,
            )
              .toISOString()
              .slice(0, 16)
          : "",
      );

      if (action === "load") {
        say("");
      } else if (action === "cancel") {
        say("Reminder cancelled.");
      } else {
        say("Reminder saved.");
      }
    } catch {
      say(
        "Check publication and expiry times. Reload if the schedule changed.",
      );
    } finally {
      lock(false);
    }
  }

  // ========================================
  // Admin Reminder UI
  // ========================================

  return (
    <details
      className={panel}
      onToggle={(event) => {
        if (
          event.currentTarget.open &&
          !loaded
        ) {
          void run("load");
        }
      }}
    >
      <summary
        className="
          cursor-pointer
          font-semibold
        "
      >
        Exam or deadline reminder
      </summary>

      <fieldset
        disabled={busy}
        className="mt-3 space-y-3"
      >
        {loaded && (
          <>
            <p className="text-sm">
              Use Bangladesh time. Choose a time
              after publication and no later
              than expiry.
            </p>

            {/* Reminder Form */}

            <div
              className="
                grid gap-2
                sm:grid-cols-2
              "
            >
              {/* Reminder Type */}

              <select
                aria-label="Reminder type"
                className={field}
                value={kind}
                onChange={(event) =>
                  choose(
                    event.target.value,
                  )
                }
              >
                <option>Exam</option>

                <option>Assignment</option>

                <option>Deadline</option>
              </select>

              {/* Event Date and Time */}

              <input
                aria-label="Event time in Dhaka"
                className={field}
                type="datetime-local"
                value={time}
                onChange={(event) =>
                  change(
                    event.target.value,
                  )
                }
              />
            </div>

            {/* Save Reminder */}

            <button
              type="button"
              className={btn}
              onClick={() =>
                run("save")
              }
            >
              Save reminder
            </button>

            {/* Cancel Reminder */}

            {data?.due != null && (
              <button
                type="button"
                className="
                  mx-3
                  text-red-600
                "
                onClick={() =>
                  run("cancel")
                }
              >
                Cancel reminder
              </button>
            )}
          </>
        )}

        {/* Reload Reminder */}

        <button
          type="button"
          className="ml-2 text-sm"
          onClick={() =>
            run("load")
          }
        >
          {busy
            ? "Loading…"
            : "Reload"}
        </button>
      </fieldset>

      {/* Status Message */}

      <p role="status">
        {msg}
      </p>
    </details>
  );
}