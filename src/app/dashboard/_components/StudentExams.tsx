"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  CalendarDays,
  GraduationCap,
  Paperclip,
  X,
  Clock3,
  BookOpen,
  RefreshCw,
  ChevronRight,
  ChevronLeft,
  MapPin,
  Award,
  FileText,
  Download,
  Ban,
  Eye,
} from "lucide-react";

import { api } from "@/lib/auth-api";

import BookmarkButton from "./BookmarkButton";

// ==========================================
// TYPES
// ==========================================

type Row = {
  _id: string;
  version: number;
  fileCount: number;

  exam: {
    title: string;
    kind: string;
    batch: string;
    courseLabel: string;
    start: number;
    marks: number;
    duration: number | null;
    room: string;
    syllabus: string;
    instructions: string;
    cancelled: boolean;
  };
};

type Result = {
  rows: Row[];
  more: boolean;
};

type Attachment = {
  name: string;
  data: string;
};

type Props = {
  viewAll?: () => void;
};

// ==========================================
// API CONFIGURATION
// ==========================================

const root = "/study/notices";

// ==========================================
// BANGLADESH DATE AND TIME
// ==========================================

const date = new Intl.DateTimeFormat(
  "en-GB",
  {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  },
);

const examDay = new Intl.DateTimeFormat(
  "en-GB",
  {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
  },
);

const examMonth = new Intl.DateTimeFormat(
  "en-GB",
  {
    timeZone: "Asia/Dhaka",
    month: "short",
  },
);

const examYear = new Intl.DateTimeFormat(
  "en-GB",
  {
    timeZone: "Asia/Dhaka",
    year: "numeric",
  },
);

const examTime = new Intl.DateTimeFormat(
  "en-US",
  {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  },
);

// ==========================================
// SHARED STYLES
// ==========================================

const card =
  "rounded-2xl border border-slate-200 " +
  "bg-white p-5 text-slate-900 shadow-sm " +
  "dark:border-slate-700 dark:bg-[#19223b] dark:text-white";

const btn =
  "inline-flex items-center justify-center " +
  "gap-2 rounded-xl border border-slate-200 " +
  "px-4 py-2.5 text-sm font-semibold transition " +
  "hover:bg-indigo-50 disabled:cursor-not-allowed " +
  "disabled:opacity-40 dark:border-slate-600 dark:hover:bg-slate-800";

const primary =
  "inline-flex items-center justify-center " +
  "gap-2 rounded-xl bg-indigo-600 px-4 py-3 " +
  "text-sm font-semibold text-white shadow-sm " +
  "transition hover:bg-indigo-700";

const muted =
  "text-sm text-slate-600 dark:text-slate-300";

const badge =
  "inline-flex items-center gap-1.5 " +
  "rounded-lg px-3 py-1.5 text-xs font-semibold";

// ==========================================
// EXAM TYPE COLORS
// ==========================================

function examTypeStyle(kind: string) {
  switch (kind) {
    case "Quiz":
      return (
        "bg-sky-100 text-sky-700 " +
        "dark:bg-sky-950 dark:text-sky-300"
      );

    case "Class Test":
      return (
        "bg-cyan-100 text-cyan-700 " +
        "dark:bg-cyan-950 dark:text-cyan-300"
      );

    case "Midterm":
      return (
        "bg-indigo-100 text-indigo-700 " +
        "dark:bg-indigo-950 dark:text-indigo-300"
      );

    case "Final Exam":
      return (
        "bg-purple-100 text-purple-700 " +
        "dark:bg-purple-950 dark:text-purple-300"
      );

    case "Lab Test":
    case "Lab Final":
      return (
        "bg-emerald-100 text-emerald-700 " +
        "dark:bg-emerald-950 dark:text-emerald-300"
      );

    case "Viva":
      return (
        "bg-amber-100 text-amber-700 " +
        "dark:bg-amber-950 dark:text-amber-300"
      );

    default:
      return (
        "bg-slate-100 text-slate-700 " +
        "dark:bg-slate-800 dark:text-slate-300"
      );
  }
}

// ==========================================
// STUDENT EXAMS
// ==========================================

export default function StudentExams({
  viewAll,
}: Props) {
  const [past, setPast] =
    useState(false);

  const [page, go] =
    useState(1);

  const [tick, reload] =
    useState(0);

  const [data, setData] =
    useState<Result>();

  const [failed, fail] =
    useState(false);

  const [id, select] =
    useState("");

  const selected = data?.rows.find(
    (row) => row._id === id,
  );

  // ========================================
  // LOAD AND AUTO REFRESH EXAMS
  // ========================================

  useEffect(() => {
    let active = true;

    let running = false;

    let pending = false;

    let timer: number | undefined;

    setData(undefined);

    fail(false);

    async function load() {
      if (!active) return;

      if (running) {
        pending = true;
        return;
      }

      running = true;

      window.clearTimeout(timer);

      let delay = 60000;

      try {
        const view = past
          ? "previous"
          : "upcoming";

        const result = await api<Result>(
          root +
            "/exams?view=" +
            view +
            "&page=" +
            page,

          undefined,

          true,
        );

        if (!active) return;

        if (
          page > 1 &&
          !result.rows.length
        ) {
          go(page - 1);

          return;
        }

        if (
          !past &&
          result.rows.length
        ) {
          const nextExam =
            result.rows[0];

          const remaining =
            nextExam.exam.start -
            Date.now();

          if (remaining > 0) {
            delay = Math.min(
              delay,
              remaining + 500,
            );
          }
        }

        setData(result);

        fail(false);

        select((old) =>
          result.rows.some(
            (row) => row._id === old,
          )
            ? old
            : "",
        );
      } catch {
        if (active) {
          fail(true);

          select("");

          setData(undefined);
        }
      } finally {
        running = false;

        if (active) {
          timer = window.setTimeout(
            load,
            pending ? 0 : delay,
          );

          pending = false;
        }
      }
    }

    function resume() {
      if (!document.hidden) {
        void load();
      }
    }

    void load();

    window.addEventListener(
      "sm:inbox",
      resume,
    );

    document.addEventListener(
      "visibilitychange",
      resume,
    );

    return () => {
      active = false;

      window.clearTimeout(timer);

      window.removeEventListener(
        "sm:inbox",
        resume,
      );

      document.removeEventListener(
        "visibilitychange",
        resume,
      );
    };
  }, [past, page, tick]);

  // ========================================
  // CHANGE EXAM TAB
  // ========================================

  function changeTab(value: boolean) {
    select("");

    setPast(value);

    go(1);
  }

  // ========================================
  // MAIN UI
  // ========================================

  return (
    <section
      className={
        viewAll
          ? "mb-5 space-y-4"
          : "space-y-5 pb-24"
      }
    >
      {/* HEADER */}

      <div className={card}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="
                flex h-12 w-12 shrink-0
                items-center justify-center
                rounded-2xl bg-indigo-100
                text-indigo-600
                dark:bg-indigo-950
                dark:text-indigo-300
              "
            >
              <GraduationCap size={26} />
            </div>

            <div>
              <h2 className="text-lg font-bold sm:text-xl">
                {viewAll
                  ? "Upcoming Exams"
                  : "My Exams"}
              </h2>

              <p className={muted}>
                Exam schedules and syllabus
              </p>
            </div>
          </div>

          {viewAll ? (
            <button
              type="button"
              className={btn}
              onClick={viewAll}
            >
              View All

              <ChevronRight size={17} />
            </button>
          ) : (
            <button
              type="button"
              className={btn}
              onClick={() =>
                reload((value) => value + 1)
              }
            >
              <RefreshCw size={17} />

              Refresh
            </button>
          )}
        </div>

        {/* EXAM TABS */}

        {!viewAll && (
          <div
            className="
              mt-5 flex flex-wrap
              gap-2 border-t border-slate-200
              pt-5 dark:border-slate-700
            "
          >
            <button
              type="button"
              aria-pressed={!past}
              className={!past ? primary : btn}
              onClick={() =>
                changeTab(false)
              }
            >
              <CalendarDays size={18} />

              Upcoming Exams
            </button>

            <button
              type="button"
              aria-pressed={past}
              className={past ? primary : btn}
              onClick={() =>
                changeTab(true)
              }
            >
              <Clock3 size={18} />

              Previous Exams
            </button>
          </div>
        )}

        {/* TIMEZONE INFORMATION */}

        <div
          className={
            muted +
            " mt-4 flex items-center gap-2"
          }
        >
          <Clock3
            size={16}
            className="shrink-0"
          />

          {past
            ? "Started and cancelled exams."
            : "All times use Bangladesh time (UTC+6)."}
        </div>
      </div>

      {/* ERROR AND LOADING */}

      {failed ? (
        <div
          role="alert"
          className={
            card + " space-y-4 text-center"
          }
        >
          <p className="font-semibold text-red-600 dark:text-red-400">
            Unable to load exam notices.
          </p>

          <button
            type="button"
            className={btn}
            onClick={() =>
              reload((value) => value + 1)
            }
          >
            <RefreshCw size={17} />

            Try Again
          </button>
        </div>
      ) : !data ? (
        <div className={card} role="status">
          <span className="sr-only">
            Loading exams
          </span>

          <div className="animate-pulse space-y-4">
            <div className="h-5 w-24 rounded-lg bg-slate-200 dark:bg-slate-700" />

            <div className="h-6 w-3/4 rounded-lg bg-slate-200 dark:bg-slate-700" />

            <div className="h-4 w-1/2 rounded-lg bg-slate-200 dark:bg-slate-700" />

            <div className="h-12 w-36 rounded-xl bg-slate-200 dark:bg-slate-700" />
          </div>
        </div>
      ) : (
        !data.rows.length && (
          <div
            className={
              card + " py-12 text-center"
            }
          >
            <div
              className="
                mx-auto mb-4 flex h-16 w-16
                items-center justify-center
                rounded-2xl bg-indigo-100
                text-indigo-600
                dark:bg-indigo-950
                dark:text-indigo-300
              "
            >
              <GraduationCap size={32} />
            </div>

            <h3 className="text-lg font-bold">
              {past
                ? "No previous exams"
                : "No upcoming exams"}
            </h3>

            <p className={muted + " mt-2"}>
              {past
                ? "Previous exam notices will appear here."
                : "New exam notices will appear here once published."}
            </p>
          </div>
        )
      )}

      {/* EXAM CARDS */}

      {data?.rows
        .slice(0, viewAll ? 2 : 10)
        .map((row) => {
          const exam = row.exam;

          return (
            <article
              key={row._id}
              className={
                card +
                " transition hover:shadow-md"
              }
            >
              <div className="flex flex-col gap-5 sm:flex-row">
                {/* DATE CARD */}

                <div
                  className="
                    flex shrink-0 items-center
                    justify-center gap-2 rounded-2xl
                    border border-indigo-100
                    bg-indigo-50 p-4
                    text-indigo-700
                    sm:w-24 sm:flex-col sm:gap-1
                    dark:border-indigo-800
                    dark:bg-indigo-950/60
                    dark:text-indigo-300
                  "
                >
                  <span className="text-sm font-bold uppercase">
                    {examMonth.format(exam.start)}
                  </span>

                  <span className="text-3xl font-bold">
                    {examDay.format(exam.start)}
                  </span>

                  <span className="text-sm font-medium">
                    {examYear.format(exam.start)}
                  </span>
                </div>

                {/* EXAM INFORMATION */}

                <div className="min-w-0 flex-1 space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <span
                      className={
                        badge +
                        " " +
                        examTypeStyle(exam.kind)
                      }
                    >
                      {exam.kind}
                    </span>

                    {exam.cancelled ? (
                      <span
                        className={
                          badge +
                          " bg-red-100 text-red-700" +
                          " dark:bg-red-950 dark:text-red-300"
                        }
                      >
                        <Ban size={14} />

                        Cancelled
                      </span>
                    ) : past ? (
                      <span
                        className={
                          badge +
                          " bg-slate-100 text-slate-700" +
                          " dark:bg-slate-800 dark:text-slate-300"
                        }
                      >
                        Previous
                      </span>
                    ) : (
                      <span
                        className={
                          badge +
                          " bg-emerald-100 text-emerald-700" +
                          " dark:bg-emerald-950 dark:text-emerald-300"
                        }
                      >
                        Upcoming
                      </span>
                    )}
                  </div>

                  <h3 className="break-words text-lg font-bold">
                    {exam.title}
                  </h3>

                  <div
                    className={
                      muted +
                      " flex flex-wrap items-center gap-2"
                    }
                  >
                    <BookOpen
                      size={17}
                      className="shrink-0"
                    />

                    {exam.courseLabel}

                    <span>·</span>

                    {exam.batch}
                  </div>

                  {/* EXAM METADATA */}

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
                    <div className="flex items-center gap-2">
                      <Clock3
                        size={17}
                        className="text-indigo-500"
                      />

                      <span
                        className={
                          exam.cancelled
                            ? "line-through"
                            : "font-medium"
                        }
                      >
                        {examTime.format(exam.start)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Award
                        size={17}
                        className="text-amber-500"
                      />

                      <span className="font-medium">
                        {exam.marks} Marks
                      </span>
                    </div>

                    {!!exam.duration && (
                      <div className="flex items-center gap-2">
                        <Clock3
                          size={17}
                          className="text-slate-500"
                        />

                        {exam.duration} Minutes
                      </div>
                    )}

                    {exam.room && (
                      <div className="flex items-center gap-2">
                        <MapPin
                          size={17}
                          className="text-emerald-500"
                        />

                        {exam.room}
                      </div>
                    )}

                    {!!row.fileCount && (
                      <div className="flex items-center gap-2">
                        <Paperclip
                          size={17}
                          className="text-indigo-500"
                        />

                        {row.fileCount} attachment
                      </div>
                    )}
                  </div>
                </div>

                {/* BOOKMARK AND VIEW DETAILS */}

                <div
                  className="
                    flex flex-wrap items-center
                    gap-2 sm:flex-col
                    sm:justify-center
                  "
                >
                  <BookmarkButton
                    kind="exam"
                    id={row._id}
                    title={exam.title}
                  />

                  <button
                    type="button"
                    className={
                      primary + " w-full sm:w-auto"
                    }
                    onClick={() =>
                      select(row._id)
                    }
                  >
                    <Eye size={18} />

                    View Details
                  </button>
                </div>
              </div>
            </article>
          );
        })}

      {/* PAGINATION */}

      {!viewAll &&
        data &&
        (page > 1 || data.more) && (
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              className={btn}
              disabled={page === 1}
              onClick={() =>
                go(page - 1)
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
              disabled={!data.more}
              onClick={() =>
                go(page + 1)
              }
            >
              Next

              <ChevronRight size={18} />
            </button>
          </div>
        )}

      {/* EXAM DETAILS MODAL */}

      {selected && (
        <ExamDetails
          key={
            selected._id +
            ":" +
            selected.version
          }
          row={selected}
          close={() => select("")}
        />
      )}
    </section>
  );
}

// ==========================================
// EXAM DETAILS COMPONENT
// ==========================================

function ExamDetails({
  row,
  close,
}: {
  row: Row;
  close: () => void;
}) {
  const dialog =
    useRef<HTMLDialogElement>(null);

  const [files, setFiles] =
    useState<Attachment[]>();

  const [failed, fail] =
    useState(false);

  const exam = row.exam;

  // ========================================
  // LOAD ATTACHMENTS
  // ========================================

  useEffect(() => {
    const node = dialog.current!;

    node.showModal();

    let active = true;

    if (
      row.fileCount &&
      !row.exam.cancelled
    ) {
      api<Attachment[]>(
        root +
          "/" +
          row._id +
          "/files?version=" +
          row.version,

        undefined,

        true,
      )
        .then((value) => {
          if (active) {
            setFiles(value);
          }
        })
        .catch(() => {
          if (active) {
            fail(true);
          }
        });
    }

    return () => {
      active = false;

      node.close();
    };
  }, [
    row._id,
    row.version,
    row.fileCount,
    row.exam.cancelled,
  ]);

  // ========================================
  // EXAM DETAILS UI
  // ========================================

  return (
    <dialog
      ref={dialog}
      aria-labelledby="exam-detail-title"
      onCancel={(event) => {
        event.preventDefault();

        close();
      }}
      className="
        m-auto max-h-[85dvh]
        w-11/12 max-w-2xl
        overflow-y-auto rounded-3xl
        border-0 bg-white p-5
        text-slate-900 shadow-2xl
        backdrop:bg-slate-950/60
        backdrop:backdrop-blur-sm
        sm:p-7 dark:bg-[#19223b]
        dark:text-white
      "
    >
      <div className="space-y-5">
        {/* MODAL HEADER */}

        <div className="flex items-start justify-between gap-4">
          <div
            className="
              flex h-14 w-14 items-center
              justify-center rounded-2xl
              bg-indigo-100 text-indigo-600
              dark:bg-indigo-950
              dark:text-indigo-300
            "
          >
            <GraduationCap size={28} />
          </div>

          <button
            type="button"
            aria-label="Close exam details"
            onClick={close}
            className="
              rounded-xl p-2
              text-slate-500 transition
              hover:bg-slate-100
              dark:text-slate-300
              dark:hover:bg-slate-800
            "
          >
            <X size={23} />
          </button>
        </div>

        {/* EXAM TITLE */}

        <div>
          <span
            className={
              badge +
              " " +
              examTypeStyle(exam.kind)
            }
          >
            {exam.kind}
          </span>

          <h2
            id="exam-detail-title"
            className="mt-3 break-words text-xl font-bold sm:text-2xl"
          >
            {exam.title}
          </h2>

          <div
            className={
              muted +
              " mt-3 flex flex-wrap items-center gap-2"
            }
          >
            <BookOpen size={18} />

            {exam.courseLabel}

            <span>·</span>

            {exam.batch}
          </div>
        </div>

        {/* CANCELLED EXAM */}

        {exam.cancelled ? (
          <div
            role="status"
            className="
              rounded-2xl border border-red-200
              bg-red-50 p-5 text-red-800
              dark:border-red-900
              dark:bg-red-950/60
              dark:text-red-300
            "
          >
            <div className="flex items-center gap-2 font-bold">
              <Ban size={20} />

              Exam Cancelled
            </div>

            <p className="mt-3 text-sm leading-6">
              This examination has been cancelled
              by the administrator.
            </p>

            <p className="mt-2 text-sm">
              Previous schedule ·{" "}
              {date.format(exam.start)} Dhaka
            </p>
          </div>
        ) : (
          <>
            {/* EXAM INFORMATION GRID */}

            <div
              className="
                grid gap-5 rounded-2xl
                border border-slate-200
                bg-slate-50 p-5
                sm:grid-cols-2
                dark:border-slate-700
                dark:bg-slate-800/60
              "
            >
              <div>
                <div className={muted}>
                  Exam Date
                </div>

                <div className="mt-2 flex items-center gap-2 font-semibold">
                  <CalendarDays
                    size={18}
                    className="text-indigo-500"
                  />

                  {examDay.format(exam.start)}{" "}
                  {examMonth.format(exam.start)}{" "}
                  {examYear.format(exam.start)}
                </div>
              </div>

              <div>
                <div className={muted}>
                  Starting Time
                </div>

                <div className="mt-2 flex items-center gap-2 font-semibold">
                  <Clock3
                    size={18}
                    className="text-indigo-500"
                  />

                  {examTime.format(exam.start)}
                </div>
              </div>

              <div>
                <div className={muted}>
                  Total Marks
                </div>

                <div className="mt-2 flex items-center gap-2 font-semibold">
                  <Award
                    size={18}
                    className="text-amber-500"
                  />

                  {exam.marks} Marks
                </div>
              </div>

              {!!exam.duration && (
                <div>
                  <div className={muted}>
                    Duration
                  </div>

                  <div className="mt-2 flex items-center gap-2 font-semibold">
                    <Clock3
                      size={18}
                      className="text-indigo-500"
                    />

                    {exam.duration} Minutes
                  </div>
                </div>
              )}

              {exam.room && (
                <div>
                  <div className={muted}>
                    Room / Venue
                  </div>

                  <div className="mt-2 flex items-center gap-2 break-words font-semibold">
                    <MapPin
                      size={18}
                      className="shrink-0 text-emerald-500"
                    />

                    {exam.room}
                  </div>
                </div>
              )}
            </div>

            {/* EXAM SYLLABUS */}

            <div>
              <h3 className="flex items-center gap-2 text-lg font-bold">
                <BookOpen
                  size={21}
                  className="text-indigo-500"
                />

                Exam Syllabus
              </h3>

              <div
                className="
                  mt-3 whitespace-pre-wrap
                  break-words rounded-2xl
                  border border-indigo-100
                  bg-indigo-50/60 p-4
                  text-sm leading-7
                  dark:border-indigo-900
                  dark:bg-indigo-950/30
                "
              >
                {exam.syllabus}
              </div>
            </div>

            {/* ADDITIONAL INSTRUCTIONS */}

            {exam.instructions && (
              <div>
                <h3 className="flex items-center gap-2 text-lg font-bold">
                  <FileText
                    size={20}
                    className="text-indigo-500"
                  />

                  Additional Instructions
                </h3>

                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7">
                  {exam.instructions}
                </p>
              </div>
            )}

            {/* SYLLABUS ATTACHMENTS */}

            {!!row.fileCount && (
              <div>
                <h3 className="flex items-center gap-2 text-lg font-bold">
                  <Paperclip
                    size={20}
                    className="text-indigo-500"
                  />

                  Syllabus Attachment
                </h3>

                <div className="mt-3 space-y-3">
                  {failed ? (
                    <p
                      role="alert"
                      className="text-sm text-red-600 dark:text-red-400"
                    >
                      Attachment unavailable.
                      Refresh the exam list.
                    </p>
                  ) : !files ? (
                    <p className={muted}>
                      Loading attachment…
                    </p>
                  ) : (
                    files.map((file, index) => (
                      <a
                        key={index}
                        download={file.name}
                        href={
                          "data:application/octet-stream;base64," +
                          file.data
                        }
                        className="
                          flex items-center gap-3
                          rounded-xl border
                          border-slate-200 p-4
                          text-sm font-medium
                          transition hover:bg-indigo-50
                          dark:border-slate-700
                          dark:hover:bg-slate-800
                        "
                      >
                        <FileText
                          size={20}
                          className="shrink-0 text-indigo-500"
                        />

                        <span className="min-w-0 flex-1 break-all">
                          {file.name}
                        </span>

                        <Download
                          size={19}
                          className="shrink-0 text-indigo-500"
                        />
                      </a>
                    ))
                  )}
                </div>
              </div>
            )}

            <p className={muted}>
              All dates and times use Bangladesh
              time (UTC+6).
            </p>
          </>
        )}

        {/* MODAL FOOTER */}

        <div className="flex justify-end border-t border-slate-200 pt-5 dark:border-slate-700">
          <button
            type="button"
            className={primary}
            onClick={close}
          >
            <X size={18} />

            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}