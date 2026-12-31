"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  ClipboardList,
  Paperclip,
  CalendarClock,
} from "lucide-react";

import {
  api,
} from "@/lib/auth-api";

import NoticeBoard, {
  type Row,
} from "./NoticeBoard";

import AssignmentCountdown from "./AssignmentCountdown";

import BookmarkButton from "./BookmarkButton";

// ==========================================
// Types
// ==========================================

type Props = {
  admin?: boolean;

  viewAll?: () => void;
};

type Result = {
  rows: Row[];

  more: boolean;
};

// ==========================================
// Shared Styles
// ==========================================

const panel =
  "rounded-2xl border " +
  "border-slate-200 bg-white " +
  "p-4 text-slate-900 shadow-sm " +
  "dark:border-slate-700 " +
  "dark:bg-[#19223b] " +
  "dark:text-white";

const btn =
  "rounded-xl px-3 py-2 " +
  "text-sm font-semibold " +
  "disabled:opacity-40 " +
  "hover:bg-indigo-100 " +
  "dark:hover:bg-slate-700 " +
  "aria-pressed:bg-indigo-600 " +
  "aria-pressed:text-white";

// ==========================================
// Bangladesh Date Formatter
// ==========================================

const fmt = new Intl.DateTimeFormat(
  "en-GB",
  {
    timeZone: "Asia/Dhaka",

    dateStyle: "medium",

    timeStyle: "short",
  },
);

// ==========================================
// Main Assignment Component
// ==========================================

export default function Assignments({
  admin = false,

  viewAll,
}: Props) {
  // ========================================
  // Admin Assignment Management
  // ========================================

  if (admin) {
    return (
      <div className="space-y-4">
        <section className={panel}>
          <h2
            className="
              flex items-center
              gap-2 text-lg
              font-bold
            "
          >
            <ClipboardList
              size={23}
              className="text-indigo-500"
            />

            Manage assignments
          </h2>

          <p
            className="
              mt-2 text-sm
              leading-6
              text-slate-600
              dark:text-slate-300
            "
          >
            Choose Assignment in Manage Drafts.
            Select the audience, add instructions
            and save. Set the offline submission
            deadline in Publish.
          </p>

          <div
            className="
              mt-4 rounded-xl
              border border-indigo-200
              bg-indigo-50
              p-3 text-sm
              text-indigo-800

              dark:border-indigo-800
              dark:bg-indigo-950
              dark:text-indigo-200
            "
          >
            <div className="flex items-center gap-2 font-semibold">
              <CalendarClock size={18} />

              Automatic reminders
            </div>

            <p className="mt-1 leading-6">
              Assignment reminders follow the
              submission deadline and each
              student's notification preferences.
            </p>
          </div>
        </section>

        {/* Existing Notice Management */}

        <NoticeBoard admin />
      </div>
    );
  }

  // ========================================
  // Student Assignment Management
  // ========================================

  return (
    <StudentAssignments
      viewAll={viewAll}
    />
  );
}

// ==========================================
// Student Assignments Component
// ==========================================

function StudentAssignments({
  viewAll,
}: {
  viewAll?: () => void;
}) {
  const [past, choose] =
    useState(false);

  const [page, go] =
    useState(1);

  const [data, set] =
    useState<Result>();

  const [failed, fail] =
    useState(false);

  const [tick, bump] =
    useState(0);

  // ========================================
  // Load Assignment Data
  // ========================================

  useEffect(() => {
    let active = true;

    let running = false;

    let pending = false;

    async function load() {
      if (!active) return;

      // Prevent overlapping API requests.

      if (running) {
        pending = true;

        return;
      }

      running = true;

      try {
        const view = past
          ? "past-assignments"
          : "assignments";

        const result =
          await api<Result>(
            "/study/notices?view=" +
              view +
              "&page=" +
              page,

            undefined,

            true,
          );

        if (!active) return;

        // Recover from an empty page.

        if (
          page > 1 &&
          !result.rows.length
        ) {
          go(page - 1);

          return;
        }

        set(result);

        fail(false);
      } catch {
        if (active) {
          set(undefined);

          fail(true);
        }
      } finally {
        running = false;

        if (active && pending) {
          pending = false;

          void load();
        }
      }
    }

    // Initial Load

    void load();

    // ======================================
    // Real-Time Notification Integration
    // ======================================

    window.addEventListener(
      "sm:inbox",
      load,
    );

    return () => {
      active = false;

      window.removeEventListener(
        "sm:inbox",
        load,
      );
    };
  }, [
    past,
    page,
    tick,
  ]);

  // ========================================
  // Automatic Deadline Refresh
  // ========================================

  useEffect(() => {
    if (
      past ||
      !data?.rows.length
    ) {
      return;
    }

    // The backend returns the nearest
    // upcoming assignment first.

    const due = Date.parse(
      data.rows[0].assignmentDueAt ?? "",
    );

    if (!Number.isFinite(due)) {
      return;
    }

    const delay = due - Date.now();

    // Avoid browser timer overflow.

    if (delay > 2147480000) {
      return;
    }

    const timer = window.setTimeout(
      () => {
        window.dispatchEvent(
          new Event("sm:sync"),
        );
      },

      delay <= 0
        ? 30000
        : delay + 250,
    );

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    past,
    data,
  ]);

  // ========================================
  // Pagination and View Change
  // ========================================

  function move(
    next: number,
    mode = past,
  ) {
    set(undefined);

    fail(false);

    go(next);

    choose(mode);
  }

  // ========================================
  // Dashboard Overview Limit
  // ========================================

  const rows = viewAll
    ? data?.rows.slice(0, 3)
    : data?.rows;

  // ========================================
  // Assignment UI
  // ========================================

  return (
    <section
      className={
        panel +
        " mb-5 space-y-4"
      }
    >
      {/* Assignment Header */}

      <div
        className="
          flex flex-wrap
          items-center
          justify-between gap-2
        "
      >
        <h2
          className="
            flex items-center
            gap-2 text-lg
            font-bold
          "
        >
          <ClipboardList
            className="text-indigo-500"
            size={22}
          />

          {viewAll
            ? "Upcoming assignments"
            : "Assignments"}
        </h2>

        {/* Overview View All */}

        {viewAll ? (
          <button
            type="button"
            className={
              btn +
              " text-indigo-600" +
              " dark:text-indigo-300"
            }
            onClick={viewAll}
          >
            View all →
          </button>
        ) : (
          <div
            className="
              flex flex-wrap
              gap-1
            "
          >
            {/* Upcoming Filter */}

            <button
              type="button"
              className={btn}
              aria-pressed={!past}
              onClick={() => {
                if (past) {
                  move(1, false);
                }
              }}
            >
              Upcoming
            </button>

            {/* Past Filter */}

            <button
              type="button"
              className={btn}
              aria-pressed={past}
              onClick={() => {
                if (!past) {
                  move(1, true);
                }
              }}
            >
              Deadline passed
            </button>
          </div>
        )}
      </div>

      {/* Error State */}

      {failed ? (
        <div
          role="alert"
          className="
            rounded-xl
            bg-red-50
            p-4 text-sm
            text-red-700
            dark:bg-red-950
            dark:text-red-300
          "
        >
          Could not load assignments.

          <button
            type="button"
            className={btn}
            onClick={() =>
              bump(
                (value) => value + 1,
              )
            }
          >
            Retry
          </button>
        </div>
      ) : !rows ? (
        <div
          role="status"
          className="space-y-3 py-3"
        >
          <div
            className="
              h-24 rounded-xl
              bg-slate-100
              motion-safe:animate-pulse
              dark:bg-slate-800
            "
          />

          <span className="sr-only">
            Loading assignments…
          </span>
        </div>
      ) : !rows.length ? (
        <div
          className="
            rounded-xl
            border border-dashed
            border-slate-200
            py-8 text-center
            dark:border-slate-700
          "
        >
          <ClipboardList
            size={36}
            className="
              mx-auto mb-3
              text-slate-400
            "
          />

          <p
            className="
              text-sm font-medium
              text-slate-500
              dark:text-slate-400
            "
          >
            No {past ? "past" : "upcoming"}{" "}
            assignments.
          </p>
        </div>
      ) : null}

      {/* Assignment List */}

      {rows?.map((row) => (
        <article
          key={
            row._id +
            ":" +
            row.version
          }
          className="
            rounded-xl border
            border-slate-200
            p-4

            motion-safe:transition-colors
            hover:border-indigo-300

            dark:border-slate-700
            dark:hover:border-indigo-500
          "
        >
          {/* Audience and Submission Method */}

          <div className="flex flex-wrap items-center gap-2">
            <span
              className="
                rounded-lg
                bg-indigo-100
                px-3 py-1
                text-xs font-semibold
                text-indigo-700

                dark:bg-indigo-950
                dark:text-indigo-300
              "
            >
              {row.target}
            </span>

            <span
              className="
                rounded-lg
                bg-slate-100
                px-3 py-1
                text-xs font-semibold
                text-slate-700

                dark:bg-slate-700
                dark:text-slate-200
              "
            >
              Offline submission
            </span>
          </div>

          {/* Assignment Title */}

          <h3
            className="
              my-3 break-words
              text-base font-bold
              leading-snug
            "
          >
            {row.title}
          </h3>

          {/* Assignment Description */}

          {!viewAll && (
            <p
              className="
                mb-4 whitespace-pre-wrap
                break-words
                text-sm leading-7
                text-slate-700
                dark:text-slate-200
              "
            >
              {row.body}
            </p>
          )}

          <div className="my-3">
  <BookmarkButton
    kind="assignment"
    id={row._id}
    title={row.title}
  />
</div>

          {/* Live Countdown */}

          {row.assignmentDueAt && (
            <div>
              <AssignmentCountdown
                due={row.assignmentDueAt}
              />
            </div>
          )}

          {/* Deadline and Details */}

          <div
            className="
              mt-2 flex flex-wrap
              items-center
              justify-between
              gap-3 text-sm
            "
          >
            {row.assignmentDueAt && (
              <time
                dateTime={
                  row.assignmentDueAt
                }
                className={
                  "flex items-center gap-2 " +
                  (
                    past
                      ? "font-medium text-red-600 dark:text-red-400"
                      : "font-medium text-slate-600 dark:text-slate-300"
                  )
                }
              >
                <CalendarClock size={16} />

                Deadline ·{" "}

                {fmt.format(
                  new Date(
                    row.assignmentDueAt,
                  ),
                )}

                {" Dhaka"}
              </time>
            )}

            {/* Direct Assignment Details */}

            <a
              className="
                inline-flex
                items-center gap-1
                font-semibold
                text-indigo-600
                hover:underline
                dark:text-indigo-300
              "
              href={
                `#notice/${row._id}/${row.version}`
              }
            >
              {!!row.fileCount && (
                <>
                  <Paperclip size={15} />

                  {row.fileCount} ·{" "}
                </>
              )}

              View details →
            </a>
          </div>
        </article>
      ))}

      {/* Pagination */}

      {!viewAll &&
        data &&
        (
          page > 1 ||
          data.more
        ) && (
          <div
            className="
              flex items-center
              justify-between gap-2
            "
          >
            <button
              type="button"
              className={btn}
              disabled={page === 1}
              onClick={() =>
                move(page - 1)
              }
            >
              Previous
            </button>

            <span className="text-sm">
              Page {page}
            </span>

            <button
              type="button"
              className={btn}
              disabled={!data.more}
              onClick={() =>
                move(page + 1)
              }
            >
              Next
            </button>
          </div>
        )}
    </section>
  );
}