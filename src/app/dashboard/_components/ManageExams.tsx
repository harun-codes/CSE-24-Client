"use client";

import {
  useState,
  useEffect,
  useRef,
} from "react";

import {
  GraduationCap,
  CalendarDays,
  Clock3,
  BookOpen,
  Send,
  Save,
  Pencil,
  Archive,
  Trash2,
  Ban,
  X,
  Paperclip,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { api } from "@/lib/auth-api";

// ======================================================
// CONFIGURATION
// ======================================================

const url = "/admin/notice-board/exams";

// ======================================================
// INITIAL FORM
// ======================================================

const empty = {
  title: "",
  batch: "",
  course: "",
  kind: "Midterm",
  start: "",
  marks: "",
  duration: "",
  room: "",
  syllabus: "",
  instructions: "",
  publishAt: "",
};

// ======================================================
// TYPES
// ======================================================

type Row = {
  _id: string;

  version: number;

  state: string;

  status: string;

  publishAt: string | null;

  fileCount: number;

  exam: Omit<
    typeof empty,
    "publishAt" | "start" | "duration" | "marks"
  > & {
    start: number;
    duration: number | null;
    marks: number;
    courseLabel: string;
  };
};

type List = {
  types: string[];

  terms: {
    batch: string;

    courses: {
      id: string;
      label: string;
    }[];
  }[];

  rows: Row[];

  more: boolean;
};

type Task = {
  label: string;

  title: string;

  data: Record<string, unknown>;
};

// ======================================================
// DATE AND TIME
// ======================================================

const local = (ms: number) =>
  new Date(ms + 21600000)
    .toISOString()
    .slice(0, 16);

const time = (value: string) =>
  Date.parse(value + ":00+06:00");

const formatDate = (ms: number) =>
  new Intl.DateTimeFormat(
    "en-GB",
    {
      timeZone: "Asia/Dhaka",
      dateStyle: "medium",
      timeStyle: "short",
    },
  ).format(ms);

// ======================================================
// STYLES
// ======================================================

const card =
  "rounded-2xl border border-slate-200 " +
  "bg-white p-5 shadow-sm " +
  "dark:border-slate-700 dark:bg-slate-900";

const input =
  "mt-2 block w-full min-w-0 rounded-xl " +
  "border border-slate-300 bg-white p-3 " +
  "text-sm font-normal outline-none " +
  "transition focus:border-indigo-500 " +
  "focus:ring-2 focus:ring-indigo-500/20 " +
  "disabled:opacity-60 " +
  "dark:border-slate-600 dark:bg-slate-900 " +
  "dark:text-slate-100";

const btn =
  "inline-flex items-center justify-center gap-2 " +
  "rounded-xl border border-slate-200 " +
  "px-4 py-3 text-sm font-semibold " +
  "transition hover:bg-slate-50 " +
  "disabled:cursor-not-allowed disabled:opacity-50 " +
  "dark:border-slate-700 dark:hover:bg-slate-800";

const primary =
  "inline-flex items-center justify-center gap-2 " +
  "rounded-xl bg-indigo-600 px-5 py-3 " +
  "text-sm font-semibold text-white shadow-sm " +
  "transition hover:bg-indigo-700 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const label =
  "block min-w-0 text-sm font-semibold";

const muted =
  "text-sm text-slate-500 dark:text-slate-400";

// ======================================================
// STATUS BADGE
// ======================================================

function statusStyle(state: string) {
  switch (state) {
    case "Published":
      return (
        "bg-emerald-100 text-emerald-700 " +
        "dark:bg-emerald-950 dark:text-emerald-300"
      );

    case "Scheduled":
      return (
        "bg-blue-100 text-blue-700 " +
        "dark:bg-blue-950 dark:text-blue-300"
      );

    case "Draft":
      return (
        "bg-amber-100 text-amber-700 " +
        "dark:bg-amber-950 dark:text-amber-300"
      );

    case "Cancelled":
      return (
        "bg-red-100 text-red-700 " +
        "dark:bg-red-950 dark:text-red-300"
      );

    default:
      return (
        "bg-slate-100 text-slate-600 " +
        "dark:bg-slate-800 dark:text-slate-300"
      );
  }
}

// ======================================================
// FILE CONVERSION
// ======================================================

function encode(file: File) {
  return new Promise<string>(
    (resolve, reject) => {
      const reader = new FileReader();

      reader.onerror = () =>
        reject(
          new Error("Cannot read file."),
        );

      reader.onload = () =>
        resolve(
          String(reader.result).split(",")[1],
        );

      reader.readAsDataURL(file);
    },
  );
}

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function ManageExams() {
  const [list, setList] =
    useState<List>();

  const [page, setPage] =
    useState(1);

  const [revision, reload] =
    useState(0);

  const [form, set] =
    useState(empty);

  const [edit, select] =
    useState<Row | null>(null);

  const [task, ask] =
    useState<Task | null>(null);

  const [busy, lock] =
    useState(false);

  const [error, warn] =
    useState("");

  const [message, say] =
    useState("");

  const dialog =
    useRef<HTMLDialogElement>(null);

  const file =
    useRef<HTMLInputElement>(null);

  const remove =
    useRef<HTMLInputElement>(null);

  const top =
    useRef<HTMLElement>(null);

  const live =
    edit?.state === "Published";

  // ====================================================
  // LOAD EXAMS
  // ====================================================

  useEffect(() => {
    let valid = true;

    setList(undefined);

    warn("");

    api<List>(
      url + "?page=" + page,
      undefined,
      true,
    )
      .then((result) => {
        if (valid) {
          setList(result);
        }
      })
      .catch(() => {
        if (valid) {
          warn("Could not load exams.");
        }
      });

    return () => {
      valid = false;
    };
  }, [page, revision]);

  // ====================================================
  // CUSTOM MODAL
  // ====================================================

  useEffect(() => {
    if (task) {
      dialog.current?.showModal();
    } else {
      dialog.current?.close();
    }
  }, [task]);

  // ====================================================
  // EDIT OR RESET
  // ====================================================

  function change(row: Row | null) {
    select(row);

    const exam = row?.exam;

    set(
      exam && row
        ? {
            ...exam,

            start: local(exam.start),

            marks: String(exam.marks),

            duration: String(
              exam.duration ?? "",
            ),

            publishAt:
              row.state === "Scheduled" &&
              row.publishAt
                ? local(
                    Date.parse(row.publishAt),
                  )
                : "",
          }
        : empty,
    );

    if (file.current) {
      file.current.value = "";
    }

    if (remove.current) {
      remove.current.checked = false;
    }

    warn("");
    say("");

    top.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  // ====================================================
  // FORM BINDING
  // ====================================================

  function bind(
    key: keyof typeof empty,
  ) {
    return {
      className: input,

      value: form[key],

      onChange: (
        event: {
          target: {
            value: string;
          };
        },
      ) =>
        set({
          ...form,

          [key]: event.target.value,

          ...(key === "batch"
            ? { course: "" }
            : {}),
        }),
    };
  }

  // ====================================================
  // PREPARE ACTION
  // ====================================================

  function prepare(draft: boolean) {
    const action = draft
      ? "draft"
      : "publish";

    const publishAt =
      !draft &&
      !live &&
      form.publishAt
        ? time(form.publishAt)
        : null;

    const start = time(form.start);

    if (
      !Number.isFinite(start) ||
      start <= Date.now()
    ) {
      warn(
        "Please select a future exam date and time.",
      );

      return;
    }

    if (
      publishAt !== null &&
      (
        !Number.isFinite(publishAt) ||
        publishAt <= Date.now() ||
        publishAt >= start
      )
    ) {
      warn(
        "Publication must be before the exam.",
      );

      return;
    }

    warn("");
    say("");

    ask({
      label: draft
        ? "Save draft"
        : live
          ? "Update exam"
          : publishAt
            ? "Schedule notice"
            : "Publish now",

      title:
        form.title +
        " · " +
        formatDate(start) +
        " Dhaka",

      data: {
        ...form,

        action,

        id: edit?._id,

        version: edit?.version,

        start,

        duration: form.duration
          ? Number(form.duration)
          : null,

        marks: Number(form.marks),

        publishAt,
      },
    });
  }

  // ====================================================
  // CONFIRM ACTION
  // ====================================================

  async function confirmTask() {
    if (!task || busy) {
      return;
    }

    lock(true);
    warn("");
    say("");

    try {
      const data = {
        ...task.data,
      };

      if (
        data.action === "draft" ||
        data.action === "publish"
      ) {
        const selectedFile =
          file.current?.files?.[0];

        if (selectedFile) {
          if (
            selectedFile.size > 1048576
          ) {
            throw new Error(
              "Maximum file size is 1 MB.",
            );
          }

          data.file = {
            name: selectedFile.name,

            data: await encode(
              selectedFile,
            ),
          };
        } else if (
          remove.current?.checked
        ) {
          data.file = null;
        }
      }

      await api(
        url,
        data,
        true,
        "POST",
      );

      ask(null);

      change(null);

      say(
        "Exam notice updated successfully.",
      );

      setPage(1);

      reload((value) => value + 1);
    } catch (error) {
      warn(
        error instanceof Error
          ? error.message
          : "Could not save exam.",
      );
    } finally {
      lock(false);
    }
  }

  // ====================================================
  // BATCH AND COURSE OPTIONS
  // ====================================================

  const terms = list?.terms ?? [];

  const batches = [
    ...new Set(
      terms.map((term) => term.batch),
    ),
  ];

  const courses = terms
    .filter(
      (term) =>
        term.batch === form.batch,
    )
    .flatMap(
      (term) => term.courses,
    );

  const destructive =
    task?.data.action === "delete" ||
    task?.data.action === "cancel";

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <section
      ref={top}
      className={
        "scroll-mt-24 space-y-6 " +
        "text-slate-900 dark:text-slate-100"
      }
    >
      {/* ============================================== */}
      {/* SUCCESS MESSAGE */}
      {/* ============================================== */}

      {message && (
        <div
          role="status"
          className={
            "rounded-xl border border-emerald-200 " +
            "bg-emerald-50 p-4 text-sm " +
            "font-medium text-emerald-700 " +
            "dark:border-emerald-800 " +
            "dark:bg-emerald-950 " +
            "dark:text-emerald-300"
          }
        >
          {message}
        </div>
      )}

      {/* ============================================== */}
      {/* ERROR MESSAGE */}
      {/* ============================================== */}

      {error && !task && (
        <div
          role="alert"
          className={
            "flex flex-wrap items-center " +
            "justify-between gap-3 rounded-xl " +
            "border border-red-200 bg-red-50 " +
            "p-4 text-sm text-red-700 " +
            "dark:border-red-900 dark:bg-red-950 " +
            "dark:text-red-300"
          }
        >
          {error}

          <button
            type="button"
            className={btn}
            onClick={() =>
              reload((value) => value + 1)
            }
          >
            Reload
          </button>
        </div>
      )}

      {/* ============================================== */}
      {/* EXAM FORM */}
      {/* ============================================== */}

      <form
        className={card}
        onSubmit={(event) => {
          event.preventDefault();

          const submitter = (
            event.nativeEvent as SubmitEvent
          ).submitter;

          prepare(
            submitter?.getAttribute("value") ===
              "draft",
          );
        }}
      >
        <div className="mb-6 flex items-center gap-4">
          <div
            className={
              "flex h-14 w-14 shrink-0 items-center " +
              "justify-center rounded-2xl " +
              "bg-indigo-100 text-indigo-600 " +
              "dark:bg-indigo-950 dark:text-indigo-300"
            }
          >
            <GraduationCap size={28} />
          </div>

          <div>
            <h2 className="text-xl font-bold">
              {edit
                ? "Edit exam notice"
                : "Create exam notice"}
            </h2>

            <p className={muted}>
              Publish exam schedules and syllabus
              for students.
            </p>
          </div>
        </div>

        <fieldset
          disabled={busy || !list}
          className="grid min-w-0 gap-5 md:grid-cols-2"
        >
          {/* TITLE */}

          <label className={label}>
            Exam Title *

            <input
              {...bind("title")}
              required
              maxLength={180}
              placeholder="CSE 259 Midterm Examination"
            />
          </label>

          {/* EXAM TYPE */}

          <label className={label}>
            Exam Type *

            <select
              {...bind("kind")}
              required
            >
              {list?.types.map((kind) => (
                <option
                  key={kind}
                  value={kind}
                >
                  {kind}
                </option>
              ))}
            </select>
          </label>

          {/* BATCH */}

          <label className={label}>
            Batch *

            <select
              {...bind("batch")}
              required
              disabled={live}
            >
              <option value="">
                Select batch
              </option>

              {batches.map((batch) => (
                <option
                  key={batch}
                  value={batch}
                >
                  {batch}
                </option>
              ))}
            </select>
          </label>

          {/* COURSE */}

          <label className={label}>
            Course · Level-Semester *

            <select
              {...bind("course")}
              required
              disabled={live || !form.batch}
            >
              <option value="">
                Select course
              </option>

              {courses.map((course) => (
                <option
                  key={course.id}
                  value={course.id}
                >
                  {course.label}
                </option>
              ))}
            </select>
          </label>

          {/* EXAM DATE */}

          <label className={label}>
            Exam Date & Starting Time *

            <input
              {...bind("start")}
              type="datetime-local"
              required
            />
          </label>

          {/* TOTAL MARKS */}

          <label className={label}>
            Total Marks *

            <input
              {...bind("marks")}
              type="number"
              min="0.01"
              step="0.01"
              max="10000"
              required
              placeholder="30"
            />
          </label>

          {/* DURATION */}

          <label className={label}>
            Duration in Minutes (Optional)

            <input
              {...bind("duration")}
              type="number"
              min="1"
              max="1440"
              placeholder="90"
            />
          </label>

          {/* ROOM */}

          <label className={label}>
            Room / Venue (Optional)

            <input
              {...bind("room")}
              maxLength={100}
              placeholder="Room 301"
            />
          </label>

          {/* SYLLABUS */}

          <label
            className={
              label + " md:col-span-2"
            }
          >
            Exam Syllabus *

            <textarea
              {...bind("syllabus")}
              rows={5}
              required
              maxLength={3000}
              placeholder={
                "Chapter 1 – Introduction\n" +
                "Chapter 2 – Number Systems\n" +
                "Chapter 3 – Floating Point"
              }
            />

            <span
              className={
                muted +
                " mt-1 block text-right font-normal"
              }
            >
              {form.syllabus.length} / 3000
            </span>
          </label>

          {/* INSTRUCTIONS */}

          <label
            className={
              label + " md:col-span-2"
            }
          >
            Additional Instructions (Optional)

            <textarea
              {...bind("instructions")}
              rows={3}
              maxLength={1000}
              placeholder="Bring your student ID card."
            />
          </label>

          {/* ATTACHMENT */}

          <div className="min-w-0 md:col-span-2">
            <label className={label}>
              Syllabus Attachment (Optional)

              <input
                ref={file}
                className={input}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
              />
            </label>

            <p className={muted + " mt-2"}>
              PDF, JPG or PNG · Maximum 1 MB
            </p>

            {!!edit?.fileCount && (
              <label className="mt-3 flex items-center gap-2 text-sm">
                <input
                  ref={remove}
                  type="checkbox"
                  className="h-4 w-4 accent-indigo-600"
                />

                Remove existing attachment
              </label>
            )}
          </div>

          {/* PUBLISH SCHEDULE */}

          {!live && (
            <label
              className={
                label + " md:col-span-2"
              }
            >
              Publish Date & Time (Optional)

              <input
                {...bind("publishAt")}
                type="datetime-local"
              />

              <span
                className={
                  muted + " mt-2 block font-normal"
                }
              >
                Leave empty to publish immediately.
              </span>
            </label>
          )}

          {/* TIMEZONE */}

          <div
            className={
              "flex items-center gap-2 rounded-xl " +
              "bg-indigo-50 p-4 text-sm " +
              "text-indigo-700 md:col-span-2 " +
              "dark:bg-indigo-950/60 " +
              "dark:text-indigo-300"
            }
          >
            <Clock3
              size={18}
              className="shrink-0"
            />

            All dates and times use Bangladesh
            time (UTC+6).
          </div>

          {/* ACTIONS */}

          <div
            className={
              "flex flex-wrap items-center gap-3 " +
              "border-t border-slate-200 pt-5 " +
              "md:col-span-2 dark:border-slate-700"
            }
          >
            <button
              className={primary}
              type="submit"
              value="publish"
            >
              <Send size={18} />

              {live
                ? "Update Exam"
                : form.publishAt
                  ? "Schedule Exam"
                  : "Publish Now"}
            </button>

            {(!edit ||
              edit.state === "Draft") && (
              <button
                type="submit"
                value="draft"
                className={btn}
              >
                <Save size={18} />

                Save Draft
              </button>
            )}

            {edit && (
              <button
                type="button"
                className={btn}
                onClick={() => change(null)}
              >
                <X size={18} />

                Discard Changes
              </button>
            )}
          </div>
        </fieldset>
      </form>

      {/* ============================================== */}
      {/* EXAM LIST */}
      {/* ============================================== */}

      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">
          Exam Notices
        </h2>

        <button
          type="button"
          className={btn}
          disabled={busy}
          onClick={() =>
            reload((value) => value + 1)
          }
        >
          Refresh
        </button>
      </div>

      {/* LOADING */}

      {!list && !error && (
        <div className={card}>
          <div className="animate-pulse space-y-4">
            <div className="h-5 w-32 rounded bg-slate-200 dark:bg-slate-700" />

            <div className="h-6 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />

            <div className="h-4 w-1/2 rounded bg-slate-200 dark:bg-slate-700" />
          </div>
        </div>
      )}

      {/* EMPTY STATE */}

      {list && !list.rows.length && (
        <div className={card + " py-12 text-center"}>
          <GraduationCap
            size={44}
            className="mx-auto mb-4 text-indigo-500"
          />

          <h3 className="text-lg font-semibold">
            No exam notices found
          </h3>

          <p className={muted + " mt-2"}>
            Create your first exam notice above.
          </p>
        </div>
      )}

      {/* EXAM CARDS */}

      {list?.rows.map((row) => {
        const exam = row.exam;

        const active =
          row.status === "released";

        const upcoming =
          exam.start > Date.now() &&
          row.state !== "Cancelled";

        function action(
          label: string,
          value: string,
        ) {
          warn("");

          ask({
            label,

            title: exam.title,

            data: {
              action: value,
              id: row._id,
              version: row.version,
            },
          });
        }

        return (
          <article
            key={row._id}
            className={card + " space-y-5"}
          >
            {/* BADGES */}

            <div className="flex flex-wrap gap-2">
              <span
                className={
                  "rounded-lg bg-indigo-100 px-3 " +
                  "py-1 text-xs font-semibold " +
                  "text-indigo-700 " +
                  "dark:bg-indigo-950 " +
                  "dark:text-indigo-300"
                }
              >
                {exam.kind}
              </span>

              <span
                className={
                  "rounded-lg px-3 py-1 text-xs " +
                  "font-semibold " +
                  statusStyle(row.state)
                }
              >
                {row.state}
              </span>

              {row.state === "Published" &&
                !upcoming && (
                  <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    Started
                  </span>
                )}
            </div>

            {/* TITLE */}

            <div>
              <h3 className="break-words text-lg font-bold">
                {exam.title}
              </h3>

              <div className={muted + " mt-2"}>
                {exam.batch} · {exam.courseLabel}
              </div>
            </div>

            {/* EXAM DETAILS */}

            <div
              className={
                "grid gap-4 rounded-xl " +
                "bg-slate-50 p-4 sm:grid-cols-2 " +
                "dark:bg-slate-800/60"
              }
            >
              <div>
                <div className={muted}>
                  Exam Date & Time
                </div>

                <div className="mt-2 flex items-center gap-2 font-semibold">
                  <CalendarDays
                    size={18}
                    className="text-indigo-500"
                  />

                  {formatDate(exam.start)}
                </div>
              </div>

              <div>
                <div className={muted}>
                  Total Marks
                </div>

                <div className="mt-2 font-semibold">
                  {exam.marks} Marks
                </div>
              </div>

              {exam.duration && (
                <div>
                  <div className={muted}>
                    Duration
                  </div>

                  <div className="mt-2 font-semibold">
                    {exam.duration} Minutes
                  </div>
                </div>
              )}

              {exam.room && (
                <div>
                  <div className={muted}>
                    Room / Venue
                  </div>

                  <div className="mt-2 break-words font-semibold">
                    {exam.room}
                  </div>
                </div>
              )}
            </div>

            {/* SCHEDULE */}

            {row.state === "Scheduled" &&
              row.publishAt && (
                <div className="text-sm text-blue-600 dark:text-blue-300">
                  Scheduled publication ·{" "}
                  {formatDate(
                    Date.parse(row.publishAt),
                  )}
                </div>
              )}

            {/* SYLLABUS */}

            <details
              className={
                "rounded-xl border border-slate-200 " +
                "p-4 dark:border-slate-700"
              }
            >
              <summary className="cursor-pointer font-semibold text-indigo-600 dark:text-indigo-300">
                <BookOpen
                  size={18}
                  className="mr-2 inline"
                />

                View Syllabus
              </summary>

              <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7">
                {exam.syllabus}
              </p>

              {exam.instructions && (
                <div className="mt-4">
                  <h4 className="font-semibold">
                    Instructions
                  </h4>

                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7">
                    {exam.instructions}
                  </p>
                </div>
              )}
            </details>

            {/* ATTACHMENT COUNT */}

            {!!row.fileCount && (
              <div className="flex items-center gap-2 text-sm">
                <Paperclip
                  size={18}
                  className="text-indigo-500"
                />

                {row.fileCount} attachment
              </div>
            )}

            {/* CARD ACTIONS */}

            <fieldset
              disabled={busy || !!edit}
              className={
                "flex flex-wrap gap-3 " +
                "border-t border-slate-200 pt-5 " +
                "dark:border-slate-700"
              }
            >
              {(row.state === "Draft" ||
                (active && upcoming)) && (
                <button
                  type="button"
                  className={btn}
                  onClick={() => change(row)}
                >
                  <Pencil size={17} />

                  {row.state === "Draft"
                    ? "Edit Draft"
                    : "Edit / Reschedule"}
                </button>
              )}

              {active && upcoming && (
                <button
                  type="button"
                  className={
                    btn +
                    " text-red-600 dark:text-red-400"
                  }
                  onClick={() =>
                    action(
                      "Cancel exam",
                      "cancel",
                    )
                  }
                >
                  <Ban size={17} />

                  Cancel Exam
                </button>
              )}

              {active ? (
                <button
                  type="button"
                  className={
                    btn +
                    " text-amber-700 dark:text-amber-300"
                  }
                  onClick={() =>
                    action(
                      "Archive exam",
                      "archive",
                    )
                  }
                >
                  <Archive size={17} />

                  Archive
                </button>
              ) : (
                <button
                  type="button"
                  className={
                    btn +
                    " text-red-600 dark:text-red-400"
                  }
                  onClick={() =>
                    action(
                      "Delete exam",
                      "delete",
                    )
                  }
                >
                  <Trash2 size={17} />

                  Delete
                </button>
              )}
            </fieldset>
          </article>
        );
      })}

      {/* ============================================== */}
      {/* PAGINATION */}
      {/* ============================================== */}

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          className={btn}
          disabled={
            page === 1 ||
            !!edit ||
            busy
          }
          onClick={() =>
            setPage(page - 1)
          }
        >
          <ChevronLeft size={18} />

          Previous
        </button>

        <span className="text-sm font-semibold">
          Page {page}
        </span>

        <button
          type="button"
          className={btn}
          disabled={
            !list?.more ||
            !!edit ||
            busy
          }
          onClick={() =>
            setPage(page + 1)
          }
        >
          Next

          <ChevronRight size={18} />
        </button>
      </div>

      {/* ============================================== */}
      {/* CUSTOM CONFIRMATION MODAL */}
      {/* ============================================== */}

      <dialog
        ref={dialog}
        aria-labelledby="exam-modal-title"
        className={
          "m-auto w-11/12 max-w-md rounded-3xl " +
          "border-0 bg-white p-6 text-slate-900 " +
          "shadow-2xl backdrop:bg-slate-950/50 " +
          "backdrop:backdrop-blur-sm " +
          "dark:bg-slate-900 dark:text-slate-100"
        }
        onCancel={(event) => {
          event.preventDefault();

          if (!busy) {
            ask(null);
            warn("");
          }
        }}
      >
        <div className="space-y-5">
          <div className="flex items-start justify-between">
            <div
              className={
                "flex h-14 w-14 items-center " +
                "justify-center rounded-2xl " +
                (
                  destructive
                    ? "bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-300"
                    : "bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"
                )
              }
            >
              {destructive ? (
                <Ban size={28} />
              ) : (
                <GraduationCap size={28} />
              )}
            </div>

            <button
              type="button"
              aria-label="Close"
              disabled={busy}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              onClick={() => {
                ask(null);
                warn("");
              }}
            >
              <X size={22} />
            </button>
          </div>

          <div>
            <h2
              id="exam-modal-title"
              className="text-xl font-bold"
            >
              {task?.label}?
            </h2>

            <p className={muted + " mt-3 leading-6"}>
              {task?.data.action === "cancel"
                ? "This exam will be cancelled. Students who already received the notice will see the cancellation."
                : task?.data.action === "delete"
                  ? "This exam will be removed from the exam list."
                  : task?.data.action === "archive"
                    ? "Students will no longer have access to this exam notice."
                    : task?.data.action === "draft"
                      ? "This notice will be saved privately as a draft."
                      : task?.data.publishAt
                        ? "This notice will become available at the scheduled publication time."
                        : "Confirm the exam information before publishing the notice."}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
            <p className="break-words font-semibold">
              {task?.title}
            </p>
          </div>

          {error && (
            <p
              role="alert"
              className="text-sm text-red-600 dark:text-red-400"
            >
              {error}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-5 dark:border-slate-700">
            <button
              type="button"
              disabled={busy}
              className={btn}
              onClick={() => {
                ask(null);
                warn("");
              }}
            >
              Go Back
            </button>

            <button
              type="button"
              disabled={busy}
              className={
                destructive
                  ? "rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                  : primary
              }
              onClick={confirmTask}
            >
              {busy
                ? "Saving..."
                : task?.label}
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}