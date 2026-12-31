"use client";

import { useEffect, useState } from "react";

import {
  Megaphone,
  RefreshCw,
  Send,
  Archive,
  RotateCcw,
  Clock3,
  Paperclip,
  Download,
  Pin,
  Users,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
} from "lucide-react";

import { api } from "@/lib/auth-api";

import ManageNotices from "./ManageNotices";

import StudentNoticeAccess from "./StudentNoticeAccess";

import { useNoticeAction } from "./NoticeActionModal";

import { NoticeFilters, ReadButton, NoticeReport } from "./NoticeTools";

import { ReminderEditor } from "./NotificationSettings";

import AssignmentCountdown from "./AssignmentCountdown";
import BookmarkButton from "./BookmarkButton";


// ==========================================
// Notice Types
// ==========================================

export type Row = {
  _id: string;
  version: number;
  title: string;
  body: string;
  category: string;
  priority?: string;
  target: string;
  state: string;
  pinned?: boolean;
  publishAt?: string;
  expiresAt?: string;
  assignmentDueAt?: string | null;
  fileCount?: number;
  read?: boolean;
};

type List = {
  rows: Row[];
  more: boolean;
  unread?: number;

  audiences: {
    id: string;
    label: string;
  }[];
};

type FileData = {
  name: string;
  data: string;
  size?: number;
};

// ==========================================
// Constants
// ==========================================

const loadError = "Unable to load notices. Refresh to retry.";

const tabs = [
  ["manage", "Manage Drafts"],
  ["draft", "Publish"],
  ["live", "Scheduled & Live"],
  ["archive", "Archive"],
  ["access", "Student Access"],
];

// ==========================================
// Shared Styles
// ==========================================

const btn =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "border border-slate-200 " +
  "px-4 py-2 text-sm font-semibold " +
  "motion-safe:transition " +
  "disabled:cursor-not-allowed " +
  "disabled:opacity-40 " +
  "dark:border-slate-600";

const primary =
  btn + " border-indigo-600 bg-indigo-600 " + "text-white hover:bg-indigo-700";

const secondary = btn + " hover:bg-slate-100 " + "dark:hover:bg-slate-700";

const field =
  "mt-2 block min-h-11 w-full " +
  "rounded-xl border border-slate-300 " +
  "bg-white px-3 py-2 text-sm " +
  "outline-none focus:ring-2 " +
  "focus:ring-indigo-500 " +
  "dark:border-slate-600 " +
  "dark:bg-slate-800";

const muted = "text-sm text-slate-500 dark:text-slate-400";

const badge =
  "inline-flex items-center gap-1 " +
  "rounded-lg px-3 py-1 " +
  "text-xs font-semibold";

// ==========================================
// Bangladesh Date and Time Helpers
// ==========================================

function date(value: string) {
  return new Date(value).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function time(value: string) {
  return value ? Date.parse(value + ":00+06:00") : null;
}

// ==========================================
// Notice Status Styles
// ==========================================

function statusStyle(state: string) {
  switch (state) {
    case "Published":
      return (
        "bg-emerald-100 text-emerald-800 " +
        "dark:bg-emerald-950 dark:text-emerald-300"
      );

    case "Scheduled":
      return (
        "bg-blue-100 text-blue-800 " + "dark:bg-blue-950 dark:text-blue-300"
      );

    case "Expired":
      return "bg-red-100 text-red-800 " + "dark:bg-red-950 dark:text-red-300";

    case "Archived":
      return (
        "bg-slate-200 text-slate-700 " + "dark:bg-slate-700 dark:text-slate-200"
      );

    default:
      return (
        "bg-amber-100 text-amber-800 " + "dark:bg-amber-950 dark:text-amber-300"
      );
  }
}

// ==========================================
// Main Notice Board Component
// ==========================================

export default function NoticeBoard({ admin }: { admin: boolean }) {
  const { ask, noticeModal } = useNoticeAction();

  // ========================================
  // Component States
  // ========================================

  const [view, choose] = useState(admin ? "manage" : "live");

  const [tick, refresh] = useState(0);

  const [message, say] = useState("");

  const [busy, lock] = useState(false);

  const [page, go] = useState(1);

  const [data, set] = useState<List>();

  const [choices, keep] = useState<List["audiences"]>([]);

  const [query, filter] = useState("");

  const root = admin ? "/admin/notice-board" : "/study/notices";

  // ========================================
  // Apply Search and Filters
  // ========================================

  function apply(value: string) {
    filter(value);

    go(1);

    refresh((current) => current + 1);
  }

  // ========================================
  // Change Tab and Refresh
  // ========================================

  function change(value: string) {
    if (value !== view) {
      filter("");

      keep([]);
    }

    choose(value);

    go(1);

    set(undefined);

    say("");

    refresh((current) => current + 1);
  }

  // ========================================
  // Load Notices and Auto Refresh
  // ========================================

  useEffect(() => {
    if (view === "manage" || view === "access") {
      return;
    }

    let active = true;

    let timer: number | undefined;

    async function load() {
      try {
        const result = await api<List>(
          root + "?view=" + view + "&page=" + page + "&" + query,

          undefined,

          true,
        );

        if (!active) return;

        if (page > 1 && !result.rows.length) {
          go(page - 1);

          return;
        }

        // Preserve audience filters

        keep(result.audiences ?? []);

        say((previous) => (previous === loadError ? "" : previous));

        set(result);
      } catch {
        if (active) {
          set(undefined);

          say(loadError);
        }
      } finally {
        if (active) {
          timer = window.setTimeout(load, 30000);
        }
      }
    }

    void load();

    return () => {
      active = false;

      window.clearTimeout(timer);
    };
  }, [view, page, tick, root, query]);

  // ========================================
  // Notice and Assignment Action Handler
  // ========================================

  async function update(
    row: Row,
    action: string,
    start = "",
    end = "",
    deadline = "",
  ) {
    if (busy) return;

    const a = time(start);

    const b = time(end);

    const due = time(deadline);

    // ======================================
    // Publication and Expiry Validation
    // ======================================

    if (
      (a !== null && (!Number.isFinite(a) || a <= Date.now())) ||
      (b !== null && (!Number.isFinite(b) || b <= (a ?? Date.now())))
    ) {
      say("Use a future time and an expiry after publication.");

      return;
    }

    // ======================================
    // Assignment Deadline Validation
    // ======================================

    if (
      action === "publish" &&
      row.category === "Assignment" &&
      (due === null ||
        !Number.isFinite(due) ||
        due <= (a ?? Date.now()) ||
        (b !== null && due > b))
    ) {
      say("Choose a deadline after publication and no later than expiry.");

      return;
    }

    // ======================================
    // Custom Confirmation Modal
    // ======================================

    ask({
      action,

      row,

      start: a,

      end: b,

      run: async () => {
        lock(true);

        say("");

        try {
          await api(
            root + "/" + row._id,

            {
              action,

              version: row.version,

              start: a,

              end: b,

              assignmentDueAt: due,
            },

            true,

            "PATCH",
          );

          if (action === "restore") {
            change("manage");

            say("Notice returned to drafts successfully.");
          } else if (action === "archive") {
            change("archive");

            say("Notice archived successfully.");
          } else if (a !== null) {
            change("live");

            say("Notice scheduled successfully.");
          } else {
            change("live");

            say("Notice published successfully.");
          }
        } finally {
          lock(false);
        }
      },
    });
  }

  // ========================================
  // Main Notice Board UI
  // ========================================

  return (
    <section className="space-y-5 text-slate-900 dark:text-white">
      {/* Custom Notice Modal */}

      {noticeModal}

      {/* Admin Navigation */}

      {admin ? (
        <nav
          aria-label="Notice management"
          className="
            flex flex-wrap gap-2
            rounded-2xl border
            border-slate-200
            bg-white p-3
            dark:border-slate-700
            dark:bg-[#19223b]
          "
        >
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              disabled={busy}
              aria-pressed={view === id}
              className={view === id ? primary : secondary}
              onClick={() => change(id)}
            >
              {label}
            </button>
          ))}
        </nav>
      ) : (
        <header className="flex items-center gap-3">
          <span
            className="
              grid size-12
              place-items-center
              rounded-2xl
              bg-indigo-100
              text-indigo-600
              dark:bg-indigo-950
              dark:text-indigo-300
            "
          >
            <Megaphone size={25} />
          </span>

          <div>
            <h1 className="text-2xl font-bold">Notice Board</h1>

            <p className={muted}>Academic updates and announcements</p>
          </div>
        </header>
      )}

      {/* Draft and Student Access Management */}

      {view === "manage" && admin ? (
        <ManageNotices />
      ) : view === "access" && admin ? (
        <StudentNoticeAccess />
      ) : (
        <>
          {/* Refresh Toolbar */}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              className={secondary}
              disabled={busy}
              onClick={() => change(view)}
            >
              <RefreshCw size={17} />
              Refresh
            </button>

            <span className={muted}>Refreshes every 30 seconds</span>
          </div>

          {/* Status Message */}

          {message && (
            <div
              role="status"
              className="
                rounded-xl
                bg-indigo-50 p-4
                text-sm text-indigo-800
                dark:bg-indigo-950
                dark:text-indigo-200
              "
            >
              {message}
            </div>
          )}

          {/* Loading State */}

          {!data && !message && (
            <div className="flex items-center justify-center gap-2 py-12">
              <LoaderCircle size={23} className="motion-safe:animate-spin" />
              Loading notices…
            </div>
          )}

          {/* Search and Filters */}

          <NoticeFilters
            key={view}
            options={choices}
            draft={view === "draft"}
            apply={apply}
          />

          {/* Student Mark All as Read */}

          {!admin && data && (
            <ReadButton
              count={data.unread}
              done={() => refresh((value) => value + 1)}
            />
          )}

          {/* Empty State */}

          {data && !data.rows.length && (
            <div
              className="
                rounded-2xl border
                border-slate-200
                bg-white p-10
                text-center shadow-sm
                dark:border-slate-700
                dark:bg-[#19223b]
              "
            >
              <Megaphone size={40} className="mx-auto mb-4 text-slate-400" />

              <h3 className="font-semibold">No notices here yet</h3>

              <p className={muted}>New notices will appear here.</p>
            </div>
          )}

          {/* Notice List */}

          {data?.rows.map((row) => (
            <div key={row._id + ":" + row.version} className="space-y-3">
              <NoticeCard
                row={row}
                root={root}
                admin={admin}
                busy={busy}
                update={update}
              />

              {admin ? (
                <>
                  {/* Automatic Assignment Reminder */}

                  {["Published", "Scheduled"].includes(row.state) &&
                    (row.category === "Assignment" && row.assignmentDueAt ? (
                      <div
                        className="
        flex items-start gap-3
        rounded-xl border
        border-emerald-200
        bg-emerald-50
        p-4

        dark:border-emerald-800
        dark:bg-emerald-950/40
      "
                      >
                        <CalendarClock
                          size={20}
                          className="
          mt-0.5 shrink-0
          text-emerald-600
          dark:text-emerald-400
        "
                        />

                        <div>
                          <p
                            className="
            text-sm font-semibold
            text-emerald-800
            dark:text-emerald-300
          "
                          >
                            Automatic reminders enabled
                          </p>

                          <p
                            className="
            mt-1 text-xs leading-5
            text-emerald-700
            dark:text-emerald-400
          "
                          >
                            Reminders follow the assignment deadline and each
                            student's notification preferences.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <ReminderEditor row={row} />
                    ))}

                  {/* Notice Read Report */}

                  <NoticeReport row={row} />
                </>
              ) : (
                <ReadButton
                  row={row}
                  done={() => refresh((value) => value + 1)}
                />
              )}
            </div>
          ))}

          {/* Pagination */}

          {(page > 1 || data?.more) && (
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                className={secondary}
                disabled={busy || page <= 1}
                onClick={() => {
                  set(undefined);

                  go(page - 1);
                }}
              >
                <ChevronLeft size={17} />
                Previous
              </button>

              <span className="text-sm">Page {page}</span>

              <button
                type="button"
                className={secondary}
                disabled={busy || !data?.more}
                onClick={() => {
                  set(undefined);

                  go(page + 1);
                }}
              >
                Next
                <ChevronRight size={17} />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

// ==========================================
// Notice Card Props
// ==========================================

type CardProps = {
  row: Row;

  root: string;

  admin: boolean;

  busy: boolean;

  update: (
    row: Row,
    action: string,
    start?: string,
    end?: string,
    deadline?: string,
  ) => Promise<void>;
};

// ==========================================
// Notice Card Component
// ==========================================

export function NoticeCard({ row, root, admin, busy, update }: CardProps) {
  // ========================================
  // Notice Card States
  // ========================================

  const [start, from] = useState("");

  const [end, to] = useState("");

  const [deadline, setDeadline] = useState("");

  const [files, set] = useState<FileData[]>();

  const [error, say] = useState("");

  const [loading, load] = useState(false);

  // ========================================
  // Load Attachments
  // ========================================

  async function open() {
    if (loading) return;

    say("");

    load(true);

    try {
      const result = await api<FileData[]>(
        root + "/" + row._id + "/files?version=" + row.version,

        undefined,

        true,
      );

      set(result);
    } catch {
      set(undefined);

      say("Files unavailable. Refresh notices.");
    } finally {
      load(false);
    }
  }

  // ========================================
  // Notice Card UI
  // ========================================

  return (
    <article
      className={
        "min-w-0 space-y-4 rounded-2xl " +
        "border bg-white p-5 shadow-sm " +
        "dark:bg-[#19223b] " +
        (row.pinned
          ? "border-indigo-400 ring-1 ring-indigo-400"
          : "border-slate-200 dark:border-slate-700")
      }
    >
      {/* Notice Badges */}

      <div className="flex flex-wrap items-center gap-2">
        <span
          className={
            badge +
            " bg-indigo-100 text-indigo-700" +
            " dark:bg-indigo-950 dark:text-indigo-300"
          }
        >
          {row.category}
        </span>

        <span className={badge + " " + statusStyle(row.state)}>
          {row.state}
        </span>

        <span
          className={
            badge +
            (row.priority === "Urgent"
              ? " bg-red-100 text-red-700"
              : row.priority === "Important"
                ? " bg-orange-100 text-orange-700"
                : " bg-slate-100 text-slate-700")
          }
        >
          {row.priority ?? "Normal"}
        </span>

        {row.pinned && (
          <span className={badge + " bg-violet-100 text-violet-700"}>
            <Pin size={14} />
            Pinned
          </span>
        )}
      </div>

      {/* Notice Title */}

      <h2 className="break-words text-lg font-bold leading-snug">
        {row.title}
      </h2>

      {/* Target Audience */}

      <div className={muted + " flex items-center gap-2"}>
        <Users size={17} />

        {row.target}
      </div>

      {/* Notice Description */}

      <p
        className="
          whitespace-pre-wrap
          break-words text-sm
          leading-7
          text-slate-700
          dark:text-slate-200
        "
      >
        {row.body}
      </p>

      {/* Assignment Submission Information */}

      {row.category === "Assignment" && row.assignmentDueAt && (
        <div
          className="
              rounded-xl
              border border-indigo-200
              bg-indigo-50
              p-4

              dark:border-indigo-800
              dark:bg-indigo-950
            "
        >
          <div
            className="
                flex flex-wrap
                items-center gap-2
                text-sm font-semibold
                text-indigo-800
                dark:text-indigo-200
              "
          >
            <CalendarClock size={18} />
            Submission Deadline
          </div>

          <p
            className="
                mt-2 text-sm
                font-bold
                text-slate-900
                dark:text-white
              "
          >
            {date(row.assignmentDueAt)}
            {" Dhaka"}
          </p>

          {/* Live Assignment Countdown */}

<div className="mt-2">
  <AssignmentCountdown
    due={row.assignmentDueAt}
  />
</div>

          <p
            className="
                mt-2 text-xs
                font-medium
                text-slate-600
                dark:text-slate-300
              "
          >
            Submission method: Offline
          </p>
        </div>
      )}

      {/* Publication Date */}

      {row.publishAt && (
        <div className={muted + " flex items-center gap-2"}>
          <CalendarClock size={17} />
          Publish · {date(row.publishAt)}
          {" Dhaka"}
        </div>
      )}

      {/* Expiry Date */}

      {row.expiresAt && (
        <div className={muted + " flex items-center gap-2"}>
          <Clock3 size={17} />
          Expiry · {date(row.expiresAt)}
          {" Dhaka"}
        </div>
      )}

      {!admin && (
  <div className="mt-3">
    <BookmarkButton
      kind={
        row.category === "Assignment"
          ? "assignment"
          : row.category === "Exam"
            ? "exam"
            : "notice"
      }
      id={row._id}
      title={row.title}
    />
  </div>
)}

      {/* Attachment Button */}

      {!!row.fileCount && (
        <button
          type="button"
          className={secondary}
          disabled={loading}
          onClick={() => void open()}
        >
          {loading ? (
            <LoaderCircle size={17} className="animate-spin" />
          ) : (
            <Paperclip size={17} />
          )}
          Attachments ({row.fileCount})
        </button>
      )}

      {/* Attachment Download List */}

      {files?.map((file, index) => (
        <a
          key={index}
          className="
            flex items-center gap-3
            rounded-xl border
            border-slate-200 p-3
            text-sm text-indigo-600
            hover:bg-indigo-50
            dark:border-slate-700
            dark:text-indigo-300
            dark:hover:bg-indigo-950
          "
          download={file.name}
          href={"data:application/octet-stream;base64," + file.data}
        >
          <Download size={18} className="shrink-0" />

          <span className="break-all">{file.name}</span>
        </a>
      ))}

      {/* Attachment Error */}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      {/* Admin Actions */}

      {admin && (
        <fieldset
          disabled={busy}
          className="
            space-y-4 border-t
            border-slate-200 pt-4
            dark:border-slate-700
          "
        >
          {row.state === "Draft" ? (
            <>
              {/* Publication and Expiry Inputs */}

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  Publish Date & Time
                  <input
                    type="datetime-local"
                    className={field}
                    value={start}
                    onChange={(event) => from(event.target.value)}
                  />
                  <span className="mt-1 block text-xs font-normal text-slate-500 dark:text-slate-400">
                    Leave empty to publish now.
                  </span>
                </label>

                <label className="block text-sm font-semibold">
                  Expiry Date & Time
                  <input
                    type="datetime-local"
                    className={field}
                    value={end}
                    onChange={(event) => to(event.target.value)}
                  />
                  <span className="mt-1 block text-xs font-normal text-slate-500 dark:text-slate-400">
                    Leave empty for no expiry.
                  </span>
                </label>
              </div>

              {/* Assignment Deadline Input */}

              {row.category === "Assignment" && (
                <div
                  className="
                    rounded-2xl
                    border border-indigo-200
                    bg-indigo-50/60
                    p-4

                    dark:border-indigo-800
                    dark:bg-indigo-950/40
                  "
                >
                  <label className="block text-sm font-semibold">
                    <span className="flex items-center gap-2">
                      <CalendarClock size={18} />
                      Offline Submission Deadline
                      <span className="text-red-500">*</span>
                    </span>

                    <input
                      type="datetime-local"
                      className={field}
                      required
                      value={deadline}
                      onChange={(event) => setDeadline(event.target.value)}
                    />
                  </label>

                  <p
                    className="
                      mt-2 text-xs
                      leading-5
                      text-slate-600
                      dark:text-slate-300
                    "
                  >
                    Students must submit this assignment offline. Select the
                    final submission date and time.
                  </p>
                </div>
              )}

              {/* Bangladesh Time Information */}

              <p className={muted}>
                All dates and times use Bangladesh time (UTC+6).
              </p>

              {/* Publish or Schedule Button */}

              <button
                type="button"
                className={primary}
                onClick={() =>
                  void update(row, "publish", start, end, deadline)
                }
              >
                {start ? <CalendarClock size={18} /> : <Send size={18} />}

                {start ? "Schedule" : "Publish Now"}
              </button>
            </>
          ) : (
            <div className="flex flex-wrap gap-3">
              {/* Archive Button */}

              {["Scheduled", "Published"].includes(row.state) && (
                <button
                  type="button"
                  className={secondary}
                  onClick={() => void update(row, "archive")}
                >
                  <Archive size={17} />
                  Archive
                </button>
              )}

              {/* Return to Draft Button */}

              <button
                type="button"
                className={secondary}
                onClick={() => void update(row, "restore")}
              >
                <RotateCcw size={17} />
                Return to Draft
              </button>
            </div>
          )}
        </fieldset>
      )}
    </article>
  );
}
