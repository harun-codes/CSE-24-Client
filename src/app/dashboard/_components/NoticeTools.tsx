"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  CheckCheck,
  Search,
  ChartColumn,
  RotateCcw,
  Clock3,
  Users,
  BookOpen,
  Mail,
  LoaderCircle,
} from "lucide-react";

import { api } from "@/lib/auth-api";

// ==========================================
// TYPES
// ==========================================

type Audience = {
  id: string;

  label: string;
};

type Item = {
  _id: string;

  version: number;

  read?: boolean;
};

type Report = {
  live: boolean;

  read: number;

  total: number;

  recorded: number;

  rows: {
    name: string;

    studentId?: string;

    current: boolean;

    at?: string;

    bulk?: boolean;
  }[];

  events: {
    action: string;

    at: string;

    by?: string;

    start?: string;

    end?: string;
  }[];
};

// ==========================================
// CONFIGURATION
// ==========================================

const root = "/study/notices";

const event = "studymate:notice-read";

const categories = [
  "General",
  "Academic",
  "Exam",
  "Assignment",
  "Routine",
  "Event",
  "Holiday",
];

const priorities = [
  "Normal",
  "Important",
  "Urgent",
];

// ==========================================
// COMMON STYLES
// ==========================================

const style =
  "min-h-11 min-w-0 rounded-xl " +
  "border border-slate-300 " +
  "bg-white px-3 py-2 text-sm " +
  "text-slate-900 outline-none " +
  "focus:ring-2 focus:ring-indigo-500 " +
  "disabled:opacity-40 " +
  "dark:border-slate-600 " +
  "dark:bg-slate-800 dark:text-white";

const btn =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "bg-indigo-600 px-4 py-2 " +
  "text-sm font-semibold text-white " +
  "transition-colors hover:bg-indigo-700 " +
  "disabled:cursor-not-allowed " +
  "disabled:opacity-40";

const card =
  "rounded-2xl border border-slate-200 " +
  "bg-white p-4 shadow-sm " +
  "dark:border-slate-700 " +
  "dark:bg-[#19223b]";

const muted =
  "text-xs text-slate-500 " +
  "dark:text-slate-400";

// ==========================================
// DATE FORMAT
// ==========================================

function date(value: string) {
  return new Date(value).toLocaleString(
    "en-GB",

    {
      timeZone: "Asia/Dhaka",

      day: "2-digit",

      month: "short",

      year: "numeric",

      hour: "2-digit",

      minute: "2-digit",

      hour12: true,
    }
  );
}

// ==========================================
// COMPONENT 01
// SIDEBAR UNREAD BADGE
// ==========================================

export function NoticeBadge() {
  const [count, set] =
    useState(0);

  useEffect(() => {
    let sequence = 0;

    function load() {
      const id = ++sequence;

      void api<{
        count: number;
      }>(
        root + "/unread",

        undefined,

        true
      )
        .then((result) => {
          if (sequence === id) {
            set(result.count);
          }
        })

        .catch(() => {
          if (sequence === id) {
            set(0);
          }
        });
    }

    // INITIAL LOAD

    load();

    // AUTO REFRESH

    const timer = window.setInterval(
      load,

      30000
    );

    // IMMEDIATE UPDATE AFTER READING

    window.addEventListener(
      event,

      load
    );

    window.addEventListener(
      "focus",

      load
    );

    return () => {
      sequence++;

      window.clearInterval(timer);

      window.removeEventListener(
        event,

        load
      );

      window.removeEventListener(
        "focus",

        load
      );
    };
  }, []);

  if (count <= 0) {
    return null;
  }

  return (
    <span
      aria-label={
        count + " unread notices"
      }

      className="
        inline-flex min-h-5
        min-w-5 shrink-0
        items-center justify-center
        rounded-full bg-red-600
        px-2 py-0.5
        text-xs font-bold
        text-white shadow-sm
      "
    >
      {count > 99
        ? "99+"
        : count}
    </span>
  );
}

// ==========================================
// COMPONENT 02
// ADVANCED NOTICE FILTERS
// ==========================================

export function NoticeFilters({
  apply,

  options,

  draft,
}: {
  apply: (value: string) => void;

  options: Audience[];

  draft: boolean;
}) {
  const [error, say] =
    useState("");

  return (
    <form
      className={card}

      onReset={() => {
        say("");

        apply("");
      }}

      onSubmit={(event) => {
        event.preventDefault();

        const query =
          new URLSearchParams();

        const form =
          new FormData(
            event.currentTarget
          );

        form.forEach((value, key) => {
          if (value) {
            query.set(
              key,

              String(value)
            );
          }
        });

        const from = query.get("from");

        const to = query.get("to");

        if (
          from &&
          to &&
          from > to
        ) {
          say(
            "Start date cannot be after end date."
          );

          return;
        }

        say("");

        apply(query.toString());
      }}
    >
      {/* FILTER HEADER */}

      <div
        className="
          mb-4 flex items-center gap-2
        "
      >
        <Search
          size={19}

          className="text-indigo-500"
        />

        <h3 className="font-semibold">
          Search & Filters
        </h3>
      </div>

      {/* FILTER FIELDS */}

      <div
        className="
          grid gap-4
          sm:grid-cols-2
          xl:grid-cols-4
        "
      >
        {/* SEARCH */}

        <label
          className="
            block text-sm font-medium
          "
        >
          Search

          <input
            type="search"

            name="q"

            maxLength={100}

            aria-label="Search notices"

            placeholder="Search title or details"

            className={
              style +
              " mt-2 w-full"
            }
          />
        </label>

        {/* CATEGORY */}

        <label
          className="
            block text-sm font-medium
          "
        >
          Category

          <select
            name="category"

            aria-label="Category"

            className={
              style +
              " mt-2 w-full"
            }
          >
            <option value="">
              All categories
            </option>

            {categories.map((category) => (
              <option
                key={category}

                value={category}
              >
                {category}
              </option>
            ))}
          </select>
        </label>

        {/* PRIORITY */}

        <label
          className="
            block text-sm font-medium
          "
        >
          Priority

          <select
            name="priority"

            aria-label="Priority"

            className={
              style +
              " mt-2 w-full"
            }
          >
            <option value="">
              All priorities
            </option>

            {priorities.map((priority) => (
              <option
                key={priority}

                value={priority}
              >
                {priority}
              </option>
            ))}
          </select>
        </label>

        {/* AUDIENCE */}

        <label
          className="
            block text-sm font-medium
          "
        >
          Audience

          <select
            name="audience"

            aria-label="Audience"

            className={
              style +
              " mt-2 w-full"
            }
          >
            <option value="">
              All audiences
            </option>

            {options.map((option) => (
              <option
                key={option.id}

                value={option.id}
              >
                {option.label}
              </option>
            ))}
          </select>
        </label>

        {/* FROM DATE */}

        <label
          className="
            block text-sm font-medium
          "
        >
          {draft
            ? "Updated From"
            : "Published From"}

          <input
            type="date"

            name="from"

            className={
              style +
              " mt-2 block w-full"
            }
          />
        </label>

        {/* TO DATE */}

        <label
          className="
            block text-sm font-medium
          "
        >
          {draft
            ? "Updated To"
            : "Published To"}

          <input
            type="date"

            name="to"

            className={
              style +
              " mt-2 block w-full"
            }
          />
        </label>

        {/* PINNED FILTER */}

        <label
          className="
            flex cursor-pointer
            items-center gap-3
            rounded-xl border
            border-slate-200
            px-4 py-3
            sm:mt-6
            dark:border-slate-700
          "
        >
          <input
            type="checkbox"

            name="pin"

            value="1"

            className="
              size-5 accent-indigo-600
            "
          />

          <span className="text-sm font-medium">
            Pinned only
          </span>
        </label>

        {/* ACTION BUTTONS */}

        <div
          className="
            flex flex-wrap
            items-end gap-2
          "
        >
          <button
            type="submit"

            className={btn}
          >
            <Search size={17} />

            Search
          </button>

          <button
            type="reset"

            className={
              style +
              " inline-flex items-center gap-2"
            }
          >
            <RotateCcw size={16} />

            Clear
          </button>
        </div>
      </div>

      <p className={muted + " mt-3"}>
        Dates use Bangladesh time (UTC+6).
      </p>

      {error && (
        <p
          role="alert"

          className="
            mt-3 text-sm text-red-600
          "
        >
          {error}
        </p>
      )}
    </form>
  );
}

// ==========================================
// COMPONENT 03
// MARK AS READ AND MARK ALL
// ==========================================

export function ReadButton({
  row,

  count,

  done,
}: {
  row?: Item;

  count?: number;

  done: () => void;
}) {
  const [busy, lock] =
    useState(false);

  const [error, say] =
    useState("");

  const [confirm, ask] =
    useState(false);

  // ========================================
  // SAVE READING STATUS
  // ========================================

  async function mark() {
    if (busy) return;

    if (!row && !confirm) {
      ask(true);

      return;
    }

    lock(true);

    say("");

    try {
      await api(
        root + "/read",

        row
          ? {
              id: row._id,

              version: row.version,
            }

          : {
              all: true,
            },

        true
      );

      // UPDATE SIDEBAR BADGE

      window.dispatchEvent(
        new Event(event)
      );

      ask(false);

      done();
    } catch {
      say(
        "Could not mark as read. Refresh and retry."
      );
    } finally {
      lock(false);
    }
  }

  // ========================================
  // ALREADY READ
  // ========================================

  if (row?.read) {
    return (
      <div
        className="
          flex items-center
          justify-end
        "
      >
        <span
          className="
            inline-flex items-center
            gap-2 rounded-full
            bg-emerald-100 px-3 py-1.5
            text-sm font-semibold
            text-emerald-700
            dark:bg-emerald-950
            dark:text-emerald-300
          "
        >
          <CheckCheck size={17} />

          Read
        </span>
      </div>
    );
  }

  // ========================================
  // UNREAD USER INTERFACE
  // ========================================

  return (
    <div
      className={
        "flex flex-wrap items-center " +
        "justify-between gap-3 " +
        (
          row
            ? ""
            : card
        )
      }
    >
      <span
        className="
          inline-flex items-center
          gap-2 text-sm font-semibold
          text-indigo-600
          dark:text-indigo-300
        "
      >
        <Mail size={18} />

        {row
          ? "Unread"
          : (count ?? 0) +
            " unread notices"}
      </span>

      {/* INLINE CONFIRMATION */}

      {confirm && (
        <div
          className="
            w-full rounded-xl
            bg-amber-50 p-3
            text-sm text-amber-800
            dark:bg-amber-950
            dark:text-amber-200
          "
        >
          This will mark all available
          notices as read, including other
          pages and filtered-out notices.
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"

          className={btn}

          disabled={
            busy ||
            (!row && !count)
          }

          onClick={() =>
            void mark()
          }
        >
          {busy ? (
            <LoaderCircle
              size={17}

              className="animate-spin"
            />
          ) : (
            <CheckCheck size={17} />
          )}

          {busy
            ? "Saving..."

            : row
              ? "Mark as Read"

              : confirm
                ? "Confirm All"

                : "Mark All as Read"}
        </button>

        {confirm && (
          <button
            type="button"

            className={style}

            disabled={busy}

            onClick={() => ask(false)}
          >
            Cancel
          </button>
        )}
      </div>

      {error && (
        <span
          role="alert"

          className="
            w-full text-sm text-red-600
          "
        >
          {error}
        </span>
      )}
    </div>
  );
}

// ==========================================
// COMPONENT 04
// ADMIN READ REPORT AND HISTORY
// ==========================================

export function NoticeReport({
  row,
}: {
  row: Item;
}) {
  const [data, set] =
    useState<Report>();

  const [busy, lock] =
    useState(false);

  const [error, say] =
    useState("");

  // ========================================
  // LOAD REPORT
  // ========================================

  async function open() {
    if (busy) return;

    if (data) {
      set(undefined);

      return;
    }

    lock(true);

    say("");

    try {
      const result =
        await api<Report>(
          "/admin/notice-board/" +
            row._id +
            "/report",

          undefined,

          true
        );

      set(result);
    } catch {
      say(
        "Report unavailable. Refresh and retry."
      );
    } finally {
      lock(false);
    }
  }

  const percentage =
    data && data.total > 0

      ? Math.round(
          (data.read * 100) /
            data.total
        )

      : 0;

  // ========================================
  // REPORT USER INTERFACE
  // ========================================

  return (
    <div className="space-y-3">
      <button
        type="button"

        className={btn}

        disabled={busy}

        aria-expanded={!!data}

        onClick={() => void open()}
      >
        {busy ? (
          <LoaderCircle
            size={18}

            className="animate-spin"
          />
        ) : (
          <ChartColumn size={18} />
        )}

        {busy
          ? "Loading..."

          : data
            ? "Close Report"

            : "Read Report & History"}
      </button>

      {error && (
        <p
          role="alert"

          className="text-sm text-red-600"
        >
          {error}
        </p>
      )}

      {data && (
        <div
          className={
            card + " space-y-5"
          }
        >
          {/* REPORT HEADER */}

          <h3
            className="
              flex items-center gap-2
              text-lg font-bold
            "
          >
            <ChartColumn size={21} />

            Notice Read Report
          </h3>

          {/* LIVE REPORT */}

          {data.live ? (
            <>
              <div
                className="
                  grid gap-3
                  sm:grid-cols-3
                "
              >
                {/* TOTAL STUDENTS */}

                <div
                  className="
                    rounded-xl
                    bg-indigo-50 p-4
                    text-indigo-800
                    dark:bg-indigo-950
                    dark:text-indigo-200
                  "
                >
                  <Users size={21} />

                  <p className="mt-2 text-sm">
                    Total Students
                  </p>

                  <strong className="text-2xl">
                    {data.total}
                  </strong>
                </div>

                {/* READ STUDENTS */}

                <div
                  className="
                    rounded-xl
                    bg-emerald-50 p-4
                    text-emerald-800
                    dark:bg-emerald-950
                    dark:text-emerald-200
                  "
                >
                  <BookOpen size={21} />

                  <p className="mt-2 text-sm">
                    Read
                  </p>

                  <strong className="text-2xl">
                    {data.read}
                  </strong>
                </div>

                {/* UNREAD STUDENTS */}

                <div
                  className="
                    rounded-xl
                    bg-amber-50 p-4
                    text-amber-800
                    dark:bg-amber-950
                    dark:text-amber-200
                  "
                >
                  <Mail size={21} />

                  <p className="mt-2 text-sm">
                    Unread
                  </p>

                  <strong className="text-2xl">
                    {data.total - data.read}
                  </strong>
                </div>
              </div>

              {/* READ PERCENTAGE */}

              <div>
                <div
                  className="
                    mb-2 flex items-center
                    justify-between
                    text-sm font-semibold
                  "
                >
                  <span>
                    Read Progress
                  </span>

                  <span className="text-indigo-600">
                    {data.total
                      ? percentage + "%"
                      : "—"}
                  </span>
                </div>

                <progress
                  className="
                    h-3 w-full
                    overflow-hidden
                    rounded-full
                    accent-indigo-600
                  "

                  value={data.read}

                  max={data.total || 1}
                />
              </div>
            </>
          ) : (
            <p className={muted}>
              Recorded acknowledgements:
              {" "}
              {data.recorded}
            </p>
          )}

          {/* STUDENT TABLE */}

          <div
            className="
              max-h-80 overflow-auto
              rounded-xl border
              border-slate-200
              dark:border-slate-700
            "
          >
            <table
              className="
                w-full min-w-[550px]
                text-left text-sm
              "
            >
              <thead
                className="
                  sticky top-0
                  bg-slate-100
                  dark:bg-slate-800
                "
              >
                <tr>
                  <th className="p-3">
                    Student
                  </th>

                  <th className="p-3">
                    Student ID
                  </th>

                  <th className="p-3">
                    Status
                  </th>

                  <th className="p-3">
                    Read Time
                  </th>
                </tr>
              </thead>

              <tbody>
                {data.rows.map(
                  (student, index) => (
                    <tr
                      key={index}

                      className="
                        border-t
                        border-slate-200
                        dark:border-slate-700
                      "
                    >
                      <td className="p-3">
                        {student.name}

                        {data.live &&
                          !student.current && (
                            <span
                              className={
                                muted +
                                " block"
                              }
                            >
                              Former audience
                            </span>
                          )}
                      </td>

                      <td className="p-3">
                        {student.studentId ?? "—"}
                      </td>

                      <td className="p-3">
                        <span
                          className={
                            "rounded-lg px-2 py-1 " +
                            "text-xs font-semibold " +
                            (
                              student.at
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            )
                          }
                        >
                          {student.at
                            ? "Read"
                            : "Unread"}
                        </span>
                      </td>

                      <td className="p-3">
                        {student.at ? (
                          <>
                            {date(student.at)}

                            <span
                              className={
                                muted +
                                " mt-1 block"
                              }
                            >
                              {student.bulk
                                ? "Bulk"
                                : "Individual"}
                            </span>
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>

            {!data.rows.length && (
              <p
                className={
                  muted +
                  " p-4 text-center"
                }
              >
                No reading records available.
              </p>
            )}
          </div>

          {/* NOTICE HISTORY */}

          <div>
            <h3
              className="
                mb-4 flex items-center
                gap-2 font-bold
              "
            >
              <Clock3 size={19} />

              Notice Activity History
            </h3>

            <div
              className="
                ml-2 space-y-4
                border-l-2
                border-indigo-200
                pl-5
                dark:border-indigo-800
              "
            >
              {data.events.map(
                (item, index) => (
                  <div
                    key={index}

                    className="relative"
                  >
                    <span
                      className="
                        absolute -left-[27px]
                        top-1 size-3
                        rounded-full
                        bg-indigo-500
                      "
                    />

                    <p
                      className="
                        text-sm font-semibold
                      "
                    >
                      {item.action}
                    </p>

                    <p className={muted}>
                      {date(item.at)}
                    </p>

                    {item.start && (
                      <p className={muted}>
                        Publication:{" "}
                        {date(item.start)}
                      </p>
                    )}

                    {item.end && (
                      <p className={muted}>
                        Expiry:{" "}
                        {date(item.end)}
                      </p>
                    )}
                  </div>
                )
              )}
            </div>

            <p className={muted + " mt-4"}>
              All times use Bangladesh time.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}