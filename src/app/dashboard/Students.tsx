"use client";

import { Notice, Loading, Failure, Empty, Busy } from "./_components/Feedback";
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  RefreshCw,
  Search,
  X,
  Users,
  ChevronRight,
} from "lucide-react";

import { api } from "@/lib/auth-api";

// ==========================================
// Student Types
// ==========================================

type Status =
  | "pending"
  | "approved"
  | "suspended";

type Student = {
  _id: string;
  name: string;
  email: string;
  studentId: string;
  status: Status;
  reason?: string;
};

// ==========================================
// Student Action Configuration
// ==========================================

const target = {
  Approve: "approved",
  Reject: "rejected",
  Suspend: "suspended",
  Restore: "approved",
} as const;

type Action = keyof typeof target;

const actions: Record<
  Status,
  Action[]
> = {
  pending: [
    "Approve",
    "Reject",
  ],

  approved: [
    "Suspend",
  ],

  suspended: [
    "Restore",
  ],
};

// ==========================================
// Confirmation Messages
// ==========================================

const info = {
  Approve:
    "This student will gain access to the student dashboard.",

  Reject:
    "This releases the submitted ID. The student can apply again.",

  Suspend:
    "Student dashboard access will be blocked until restored.",

  Restore:
    "This student will regain dashboard access.",
};

// ==========================================
// Status Colors
// ==========================================

const colors = {
  pending:
    "bg-amber-100 text-amber-900",

  approved:
    "bg-emerald-100 text-emerald-900",

  suspended:
    "bg-rose-100 text-rose-900",
};

// ==========================================
// Shared Tailwind Styles
// ==========================================

const panel =
  "rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-[#19223b]";

const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 motion-safe:transition motion-safe:active:scale-[0.97]";

const soft =
  btn +
  " bg-indigo-50 text-indigo-800 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-200 dark:hover:bg-indigo-900";

const primary =
  btn +
  " bg-indigo-600 text-white hover:bg-indigo-700";

const danger =
  btn +
  " bg-rose-700 text-white hover:bg-rose-800";

const muted =
  "text-sm text-slate-600 dark:text-slate-300";

// Students per page

const size = 8;

// ==========================================
// Reusable Status Badge
// ==========================================

function Badge({
  status,
}: {
  status: Status;
}) {
  return (
    <span
      className={
        "inline-block rounded-full px-3 py-1 text-xs font-bold capitalize " +
        colors[status]
      }
    >
      {status}
    </span>
  );
}

// ==========================================
// Main Student Management Component
// ==========================================

export default function Students({
  pending,
}: {
  pending: boolean;
}) {
  // Student data

  const [rows, setRows] =
    useState<Student[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [revision, refresh] =
    useState(0);

  // Notifications

  const [error, setError] =
    useState("");

  const [toast, setToast] =
    useState("");

  // Search and filters

  const [filter, setFilter] =
    useState("all");

  const [query, setQuery] =
    useState("");

  const [page, setPage] =
    useState(1);

  // Selected student and action

  const [student, pick] =
    useState<Student>();

  const [action, choose] =
    useState<Action>();

  const [reason, setReason] =
    useState("");

  const [busy, setBusy] =
    useState(false);

  // References

  const modal =
    useRef<HTMLDialogElement>(null);

  const top =
    useRef<HTMLElement>(null);

  // ==========================================
  // Load Student Records
  // ==========================================

  useEffect(() => {
    let active = true;

    api<Student[]>(
      "/admin/students",
      undefined,
      true
    )
      .then((data) => {
        if (!Array.isArray(data)) {
          throw Error();
        }

        if (active) {
          setRows(data);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load students.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [revision]);

  // ==========================================
  // Automatic Success Message Dismissal
  // ==========================================

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timer = setTimeout(() => {
      setToast("");
    }, 4000);

    return () => {
      clearTimeout(timer);
    };
  }, [toast]);

  // ==========================================
  // Refresh Student Data
  // ==========================================

  function reload() {
    setError("");

    setLoading(true);

    refresh((n) => n + 1);
  }

  // ==========================================
  // Open Student Details Modal
  // ==========================================

  function open(s: Student) {
    pick(s);

    choose(undefined);

    setReason("");

    modal.current?.showModal();
  }

  // ==========================================
  // Reason Validation
  // ==========================================

  const needsReason =
    action === "Reject" ||
    action === "Suspend";

  // ==========================================
  // Save Student Review
  // ==========================================

  async function save() {
    if (
      !student ||
      !action ||
      busy ||
      (
        needsReason &&
        !reason.trim()
      )
    ) {
      return;
    }

    setBusy(true);

    setToast("");

    try {
      await api(
        "/admin/students/" +
          student._id,

        {
          studentId:
            student.studentId,

          status:
            target[action],

          reason: needsReason
            ? reason.trim()
            : "",
        },

        true,

        "PATCH"
      );

      setToast(
        student.name +
          " · " +
          (
            action === "Restore"
              ? "restored"
              : target[action]
          )
      );

      reload();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Update failed. Refresh before retrying."
      );
    } finally {
      setBusy(false);

      modal.current?.close();

      top.current?.scrollIntoView();
    }
  }

  // ==========================================
  // Search and Filter Logic
  // ==========================================

  const status = pending
    ? "pending"
    : filter;

  const term = query
    .trim()
    .toLowerCase();

  const visible = rows.filter(
    (s) =>
      (
        status === "all" ||
        s.status === status
      ) &&
      [
        s.name,
        s.email,
        s.studentId,
      ].some((v) =>
        v
          .toLowerCase()
          .includes(term)
      )
  );

  // ==========================================
  // Pagination Logic
  // ==========================================

  const pages = Math.max(
    1,
    Math.ceil(visible.length / size)
  );

  const current = Math.min(
    page,
    pages
  );

  const slice = visible.slice(
    (current - 1) * size,
    current * size
  );

  // Pending application count

  const count = rows.filter(
    (s) => s.status === "pending"
  ).length;

  // Change page

  function go(n: number) {
    setPage(n);

    top.current?.scrollIntoView();
  }

  // ==========================================
  // Main User Interface
  // ==========================================

  return (
    <section
      ref={top}
      className="scroll-mt-20 space-y-4 wrap-anywhere motion-safe:animate-intro"
    >
      {/* ==================================
          Page Header
      ================================== */}

      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-xl font-extrabold sm:text-2xl">
            {pending
              ? "Student approval"
              : "Manage students"}
          </h1>

          <p className={muted}>
            HSTU · CSE 24 · Submitted student IDs
          </p>
        </div>

        {/* Refresh button */}

        <button
          className={soft}
          disabled={loading}
          onClick={reload}
        >
          <RefreshCw
            size={16}
            className={
              loading
                ? "motion-safe:animate-spin"
                : ""
            }
          />

          Refresh
        </button>
      </header>

      {/* ==================================
          Success Notification
      ================================== */}

      {toast && (
        <Notice text={toast} success />
      )}

      {/* ==================================
          Error Notification
      ================================== */}

      {error && (
        <Failure message={error} retry={reload} />
      )}

      {/* ==================================
          Loading Skeleton
      ================================== */}

      {loading ? (
        <Loading label="Loading student records…" />
      ) : (
        !error && (
          <>
            {/* ============================
                Student Statistics
            ============================ */}

            {pending ? (
              <p
                className={
                  panel +
                  " p-4 font-semibold"
                }
              >
                {count} awaiting review
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  "all",
                  "pending",
                  "approved",
                  "suspended",
                ].map((key) => (
                  <button
                    key={key}
                    aria-pressed={
                      filter === key
                    }
                    className={
                      panel +
                      " p-3 text-left capitalize hover:border-indigo-400 aria-pressed:ring-2 aria-pressed:ring-indigo-500 motion-safe:transition motion-safe:hover:-translate-y-0.5"
                    }
                    onClick={() => {
                      setFilter(key);

                      setPage(1);
                    }}
                  >
                    <span className={muted}>
                      {key}
                    </span>

                    <strong className="block text-2xl">
                      {key === "all"
                        ? rows.length
                        : rows.filter(
                            (s) =>
                              s.status === key
                          ).length}
                    </strong>
                  </button>
                ))}
              </div>
            )}

            {/* ============================
                Search Box
            ============================ */}

            <label
              className={
                panel +
                " flex min-h-12 items-center gap-2 px-3 focus-within:ring-2 focus-within:ring-indigo-500"
              }
            >
              <Search size={18} />

              <input
                type="search"
                aria-label="Search students"
                value={query}
                placeholder="Name, email or student ID"
                className="min-w-0 flex-1 bg-transparent text-base outline-none"
                onChange={(e) => {
                  setQuery(
                    e.target.value
                  );

                  setPage(1);
                }}
              />
            </label>

            {/* ============================
                Empty State
            ============================ */}

            {!visible.length ? (
              <Empty text={term ? "No matching students." : pending ? "No applications awaiting review." : "No students in this list."} reset={term ? () => setQuery("") : undefined} />
            ) : (
              <>
                {/* ========================
                    Desktop Student Table
                ======================== */}

                <div
                  className={
                    panel +
                    " hidden overflow-hidden md:block"
                  }
                >
                  <table className="w-full table-fixed text-left text-sm">
                    <thead className="bg-slate-100 dark:bg-slate-800">
                      <tr>
                        <th className="w-[38%] p-4">
                          Student
                        </th>

                        <th className="p-3">
                          Student ID
                        </th>

                        <th className="w-32 p-3">
                          Status
                        </th>

                        <th className="w-28 p-3">
                          Action
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {slice.map(
                        (s) => (
                          <tr
                            key={s._id}
                            className="border-t border-slate-200 hover:bg-indigo-50 dark:border-slate-700 dark:hover:bg-slate-800"
                          >
                            {/* Student information */}

                            <td className="p-4">
                              <strong>
                                {s.name}
                              </strong>

                              <p
                                className={muted}
                              >
                                {s.email}
                              </p>
                            </td>

                            {/* Student ID */}

                            <td className="p-3">
                              {s.studentId}
                            </td>

                            {/* Status */}

                            <td className="p-3">
                              <Badge
                                status={
                                  s.status
                                }
                              />
                            </td>

                            {/* Action */}

                            <td className="p-3">
                              <button
                                className={
                                  soft
                                }
                                onClick={() =>
                                  open(s)
                                }
                              >
                                {pending
                                  ? "Review"
                                  : "Details"}
                              </button>
                            </td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>

                {/* ========================
                    Mobile Student Cards
                ======================== */}

                <div className="space-y-3 md:hidden">
                  {slice.map((s) => (
                    <article
                      key={s._id}
                      className={
                        panel +
                        " space-y-3 p-4 motion-safe:animate-intro"
                      }
                    >
                      {/* Name and status */}

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong>
                          {s.name}
                        </strong>

                        <Badge
                          status={s.status}
                        />
                      </div>

                      {/* Email */}

                      <p className={muted}>
                        {s.email}
                      </p>

                      {/* Student ID */}

                      <p className="text-sm font-semibold">
                        ID · {s.studentId}
                      </p>

                      {/* Mobile action */}

                      <button
                        className={
                          soft + " w-full"
                        }
                        onClick={() =>
                          open(s)
                        }
                      >
                        {pending
                          ? "Review application"
                          : "View details"}

                        <ChevronRight
                          size={16}
                        />
                      </button>
                    </article>
                  ))}
                </div>

                {/* ========================
                    Pagination
                ======================== */}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    className={soft}
                    disabled={
                      current === 1
                    }
                    onClick={() =>
                      go(current - 1)
                    }
                  >
                    Previous
                  </button>

                  <span className={muted}>{current} / {pages} · {visible.length} {visible.length === 1 ? "result" : "results"}</span>

                  <button
                    className={soft}
                    disabled={
                      current === pages
                    }
                    onClick={() =>
                      go(current + 1)
                    }
                  >
                    Next
                  </button>
                </div>
              </>
            )}
          </>
        )
      )}

      {/* ==================================
          Student Details Modal
      ================================== */}

      <dialog
        ref={modal}
        aria-labelledby="student-title"
        onCancel={(e) => {
          if (busy) {
            e.preventDefault();
          }
        }}
        onClose={() =>
          pick(undefined)
        }
        className={
          panel +
          " fixed inset-0 m-auto max-h-[88dvh] w-[92vw] max-w-md overflow-y-auto overscroll-contain p-5 text-inherit backdrop:bg-slate-950/60"
        }
      >
        {student && (
          <div className="space-y-4 motion-safe:animate-intro">
            {/* Modal header */}

            <div className="flex items-center justify-between gap-2">
              <h2
                id="student-title"
                className="text-xl font-bold"
              >
                {action
                  ? action + " student?"
                  : "Student details"}
              </h2>

              <button
                className={btn}
                disabled={busy}
                aria-label="Close"
                onClick={() =>
                  modal.current?.close()
                }
              >
                <X size={20} />
              </button>
            </div>

            {/* Student information */}

            <div className="space-y-2">
              <Badge
                status={student.status}
              />

              <p className="font-bold">
                {student.name}
              </p>

              <p className={muted}>
                {student.email}
              </p>

              <p>
                ID · {student.studentId}
              </p>

              {/* Existing reason */}

              {student.reason && (
                <p className={muted}>
                  Reason · {student.reason}
                </p>
              )}
            </div>

            {/* ============================
                Available Actions
            ============================ */}

            {!action ? (
              <div className="flex flex-wrap gap-2">
                {actions[
                  student.status
                ].map((a) => (
                  <button
                    key={a}
                    className={
                      a === "Reject" ||
                      a === "Suspend"
                        ? danger
                        : primary
                    }
                    onClick={() => {
                      setReason("");

                      choose(a);
                    }}
                  >
                    {a}
                  </button>
                ))}
              </div>
            ) : (
              <>
                {/* Confirmation message */}

                <p
                  role="status"
                  className={muted}
                >
                  {info[action]}
                </p>

                {/* Reason input */}

                {needsReason && (
                  <label className="block font-semibold">
                    Reason

                    <textarea
                      required
                      maxLength={300}
                      rows={3}
                      value={reason}
                      disabled={busy}
                      onChange={(e) =>
                        setReason(
                          e.target.value
                        )
                      }
                      className="mt-2 block w-full rounded-xl border border-slate-400 bg-transparent p-3 text-base font-normal"
                    />

                    <span className={muted}>
                      {reason.length}/300
                    </span>
                  </label>
                )}

                {/* Confirmation buttons */}

                <div className="flex flex-wrap gap-2">
                  <button
                    className={soft}
                    disabled={busy}
                    onClick={() =>
                      choose(undefined)
                    }
                  >
                    Back
                  </button>

                  <button className={needsReason ? danger : primary} disabled={busy || (needsReason && !reason.trim())} onClick={save}><Busy busy={busy} label={"Confirm " + action.toLowerCase()} /></button>
                </div>
              </>
            )}
          </div>
        )}
      </dialog>
    </section>
  );
}