"use client";

import Link from "next/link";
import {
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  Library,
  ClipboardList,
  GraduationCap,
  Bookmark,
  CalendarDays,
  ArrowLeft,
  ArrowUpRight,
  Clock3,
  Megaphone,
  FileText,
  Calculator,
  NotebookPen,
  History,
  ScrollText,
  type LucideIcon,
} from "lucide-react";

import { api } from "@/lib/auth-api";

import {
  StudyNav,
  type Tab,
} from "./DashboardShell";

import type {
  StudyTerm,
} from "./Folders";

import type {
  Row,
} from "./NoticeBoard";

import ReadingCard from "./ReadingCard";

import BookmarkButton, {
  useBookmarkCount,
} from "./BookmarkButton";

// ==========================================
// TYPES
// ==========================================

type Page<T> = {
  rows: T[];

  more: boolean;
};

type Exam = {
  _id: string;

  exam: {
    title: string;

    start: number;

    courseLabel: string;

    room: string;
  };
};

type Pdf = {
  _id: string;

  title: string;

  location: string;

  path: string;

  createdAt: string;
};

// ==========================================
// SHARED STYLES
// ==========================================

const panel =
  "min-w-0 rounded-2xl border " +
  "border-slate-200 bg-white p-4 " +
  "shadow-sm dark:bg-[#19223b] " +
  "dark:border-slate-700";

const link =
  "min-h-11 text-sm font-semibold " +
  "text-indigo-700 hover:underline " +
  "dark:text-indigo-300";

const note =
  "text-xs font-medium text-slate-600 " +
  "dark:text-slate-300";

// ==========================================
// BANGLADESH TIME
// ==========================================

const date = (
  n: number,

  options: Intl.DateTimeFormatOptions,
) =>
  new Date(n).toLocaleString(
    "en-GB",

    {
      timeZone: "Asia/Dhaka",

      ...options,
    },
  );

const day = (n: number) =>
  date(n, {
    day: "numeric",

    month: "short",
  });

function remaining(ms: number) {
  const m = Math.ceil(ms / 60000);

  const h = Math.floor(m / 60);

  return h >= 24
    ? Math.floor(h / 24) +
        "d " +
        (h % 24) +
        "h"
    : h
      ? h + "h " + (m % 60) + "m"
      : m + " min";
}

// ==========================================
// REUSABLE API HOOK
// ==========================================

function useFeed<T>(
  path: string,

  tick: number,
) {
  const [data, set] =
    useState<T>();

  const [failed, fail] =
    useState(false);

  const [attempt, retry] =
    useState(0);

  useEffect(() => {
    let live = true;

    api<T>(
      path,

      undefined,

      true,
    )
      .then((value) => {
        if (live) {
          set(value);

          fail(false);
        }
      })

      .catch(() => {
        if (live) {
          set(undefined);

          fail(true);
        }
      });

    return () => {
      live = false;
    };
  }, [
    path,
    tick,
    attempt,
  ]);

  const state = failed ? (
    <button
      className={link}
      onClick={() => {
        fail(false);

        retry((n) => n + 1);
      }}
    >
      Unavailable · Retry
    </button>
  ) : !data ? (
    <span role="status">
      Loading…
    </span>
  ) : null;

  return {
    data,

    state,
  };
}

// ==========================================
// REUSABLE DASHBOARD CARD
// ==========================================

function Card({
  icon: Icon,
  title,
  open,
  children,
}: {
  icon: LucideIcon;

  title: string;

  open?: () => void;

  children: ReactNode;
}) {
  return (
    <section className={panel}>
      <div
        className="
          mb-2 flex flex-wrap
          items-center justify-between
          gap-2
        "
      >
        <h2
          className="
            flex items-center gap-2
            font-display text-lg
            font-bold
          "
        >
          <Icon
            size={20}
            className="text-indigo-500"
          />

          {title}
        </h2>

        {open && (
          <button
            className={link}
            onClick={open}
            aria-label={
              "View all " + title
            }
          >
            View all →
          </button>
        )}
      </div>

      <div
        className="
          divide-y divide-slate-100
          dark:divide-slate-700
        "
      >
        {children}
      </div>
    </section>
  );
}

// ==========================================
// MAIN STUDENT DASHBOARD
// ==========================================

export default function StudentOverview({
  name,
  select,
  term,
  children,
}: {
  name: string;

  select: (tab: Tab) => void;

  term?: StudyTerm & {
    courses: unknown[];
  };

  children: ReactNode;
}) {
  const nav = useContext(StudyNav)!;

  const [now, tick] = useState(
    () => Date.now(),
  );

  // ========================================
  // AUTO REFRESH
  // ========================================

  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) {
        tick(Date.now());
      }
    };

    const timer = setInterval(
      refresh,

      60000,
    );

    document.addEventListener(
      "visibilitychange",

      refresh,
    );

    return () => {
      clearInterval(timer);

      document.removeEventListener(
        "visibilitychange",

        refresh,
      );
    };
  }, []);

  // ========================================
  // LIVE DATA
  // ========================================

  const tasks = useFeed<Page<Row>>(
    "/study/notices?view=assignments&page=1",

    now,
  );

  const exams = useFeed<Page<Exam>>(
    "/study/notices/exams?view=upcoming&page=1",

    now,
  );

  const news = useFeed<Page<Row>>(
    "/study/notices?view=bulletins&page=1",
    now,
  );

  const assignments = useFeed<Page<Row>>(
    "/study/notices?view=live&category=Assignment&page=1",

    now,
  );

  const pdfs = useFeed<Pdf[]>(
    "/study/recent-pdfs",

    now,
  );

  const saved = useBookmarkCount();

  // ========================================
  // PERSONALIZED GREETING
  // ========================================

  const hour = Number(
    date(now, {
      hour: "2-digit",

      hourCycle: "h23",
    }),
  );

  const greeting =
    hour < 12
      ? "morning"
      : hour < 17
        ? "afternoon"
        : "evening";

  // ========================================
  // STATISTICS
  // ========================================

  const count = (
    p?: Page<unknown>,
  ) =>
    p
      ? String(p.rows.length) +
        (p.more ? "+" : "")
      : undefined;

  const stats: [
    LucideIcon,
    string,
    number | string | undefined,
    string,
    () => void,
  ][] = [
    [
      Library,

      "My courses",

      term?.courses?.length,

      "bg-indigo-100 text-indigo-800",

      () => select("courses"),
    ],

    [
      ClipboardList,

      "Assignments due",

      count(tasks.data),

      "bg-orange-100 text-orange-800",

      () => select("assignments"),
    ],

    [
      GraduationCap,

      "Upcoming exams",

      count(exams.data),

      "bg-teal-100 text-teal-800",

      () => select("exams"),
    ],

    [
      Bookmark,

      "Bookmarks",

      saved,

      "bg-purple-100 text-purple-800",

      () => nav.choose("Bookmarks"),
    ],
  ];

  // ========================================
  // COMBINED DEADLINES
  // ========================================

  const deadlines = [
    ...(tasks.data?.rows ?? []).map(
      (r) => ({
        id: r._id,

        title: r.title,

        at: Date.parse(
          r.assignmentDueAt ?? "",
        ),

        label: "Assignment",

        tab: "assignments" as const,
      }),
    ),

    ...(exams.data?.rows ?? []).map(
      ({ _id, exam }) => ({
        id: _id,

        title: exam.title,

        at: exam.start,

        label: [
          "Exam",

          exam.courseLabel,

          exam.room,
        ]
          .filter(Boolean)
          .join(" · "),

        tab: "exams" as const,
      }),
    ),
  ]
    .filter((d) => d.at > now)

    .sort((a, b) => a.at - b.at)

    .slice(0, 4);

  // ========================================
  // QUICK ACCESS
  // ========================================

  const quick: [
    LucideIcon,
    string,
    Tab,
  ][] = [
    [
      CalendarDays,
      "Routine",
      "routine-calendar",
    ],

    [
      ScrollText,
      "Questions",
      "question-bank",
    ],

    [
      Calculator,
      "GPA & CGPA",
      "calculator",
    ],

    [
      NotebookPen,
      "My notes",
      "notes",
    ],

    [
      History,
      "History",
      "history",
    ],

    [
      Library,
      "Courses",
      "courses",
    ],
  ];

  return (
    <div
      className="
        space-y-5
        pb-20
        motion-safe:animate-intro
        lg:pb-4
        [&_button]:cursor-pointer
        [&_button:focus-visible]:outline-2
        [&_button:focus-visible]:outline-offset-2
      "
    >
      <Link
        href="/"
        className="mb-3 inline-flex min-h-11 items-center gap-2 rounded-xl
          bg-indigo-50 px-4 text-sm font-semibold text-indigo-800
          hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-offset-2
          dark:bg-indigo-400/15 dark:text-indigo-200 dark:hover:bg-indigo-400/25"
      >
        <ArrowLeft size={18} aria-hidden="true" />
        Back to Home
      </Link>

      {/* ==================================
          01. WELCOME BANNER
      ================================== */}

      <section
        className="
          relative isolate
          flex items-center
          overflow-hidden
          rounded-3xl
          bg-linear-to-br
          from-indigo-950
          via-indigo-800
          to-violet-600
          p-6 text-white
          sm:p-8
        "
      >
        <div
          aria-hidden
          className="
            absolute -right-20
            -z-10 size-80
            rounded-full
            border-[44px]
            border-white/5
            ring-40
            ring-white/5
          "
        />

        <div className="min-w-0 flex-1">
          <p
            className="
              flex items-center
              gap-2 text-sm
              text-indigo-100
            "
          >
            <CalendarDays size={16} />

            {date(now, {
              weekday: "long",

              day: "numeric",

              month: "long",

              year: "numeric",
            })}
          </p>

          <h1
            className="
              mt-3 wrap-anywhere font-display
              text-3xl font-extrabold
              tracking-tight
              sm:text-4xl
            "
          >
            Good {greeting},{" "}
            {name.trim().split(/\s+/)[0] ||
              "Student"}
            !
          </h1>

          {term && (
            <p
              className="
                mt-2 text-sm
                text-indigo-100
              "
            >
              {term.batch} · Level{" "}
              {term.level} · Semester{" "}
              {term.semester}

              {term.status === "archived" &&
                " · Archived"}
            </p>
          )}

          <div
            className="
              mt-5 flex flex-wrap
              gap-3 text-sm font-bold
            "
          >
            <button
              className="
                min-h-11 rounded-xl
                bg-white px-4
                text-indigo-900
                hover:bg-indigo-50
              "
              onClick={() =>
                nav.choose("Browse")
              }
            >
              Study materials
            </button>

            <button
              className="
                min-h-11 rounded-xl
                border border-white/40
                px-4 hover:bg-white/10
              "
              onClick={() =>
                select("routine-calendar")
              }
            >
              View routine
            </button>
          </div>
        </div>

        <img
          src="/books.svg"
          alt=""
          className="
            hidden w-[32%]
            max-w-72
            drop-shadow-xl
            sm:block
          "
        />
      </section>
        {tasks.state || exams.state ? (
          <div className={panel}>
            <strong>Next up</strong>
            {tasks.state && <div className={note}>Assignments · {tasks.state}</div>}
            {exams.state && <div className={note}>Exams · {exams.state}</div>}
          </div>
        ) : deadlines[0] && (
          <button type="button" onClick={() => select(deadlines[0].tab)}
            className="grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 rounded-2xl border border-indigo-200 sm:grid-cols-[auto_minmax(0,1fr)_auto] bg-indigo-50 p-4 text-left hover:border-indigo-400 dark:border-indigo-800 dark:bg-indigo-950">
            <Clock3 size={21} aria-hidden="true" className="text-indigo-600 dark:text-indigo-300" />
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-indigo-700 dark:text-indigo-200">
                Next up · {deadlines[0].tab === "exams" ? "Exam" : "Assignment"}
              </span>
              <strong className="block wrap-anywhere">{deadlines[0].title}</strong>
            </span>
            <span className="col-start-2 text-sm font-semibold tabular-nums sm:col-start-3">{day(deadlines[0].at)} · {date(deadlines[0].at,{hour:"2-digit",minute:"2-digit"})} (Dhaka)</span>
          </button>
        )}
        <Card
          title="Notice board"
            icon={Megaphone}
            open={() =>
              select("notices")
            }
          >
            {news.state ??
              ((news.data?.rows ?? []).filter(r => r.category !== "Assignment").length ? (
                (news.data?.rows ?? []).filter(r => r.category !== "Assignment")
                  .slice(0, 3)
                  .map((r) => (
                    <button
                      key={r._id}
                      onClick={() =>
                        select("notices")
                      }
                      className="
                        block w-full
                        py-3 text-left
                        hover:text-indigo-600
                        dark:hover:text-indigo-300
                      "
                    >
                      <span className={note}>
                        {r.pinned &&
                          "Pinned · "}

                        {r.category}

                        {r.publishAt &&
                          " · " +
                            day(
                              Date.parse(
                                r.publishAt,
                              ),
                            )}

                        {r.read === false &&
                          " · Unread"}
                      </span>

                      <strong
                        className="
                          mt-1 block
                          text-sm
                        "
                      >
                        {r.title}
                      </strong>
                    </button>
                  ))
              ) : (
                <p className={note}>
                  No notices yet.
                </p>
              ))}
          </Card>
<Card
            title="Assignment notices"
            icon={ClipboardList}
            open={() =>
              select("notices")
            }
          >
            {assignments.state ??
              ((assignments.data?.rows ?? []).filter(r => r.category === "Assignment").length ? (
                (assignments.data?.rows ?? []).filter(r => r.category === "Assignment")
                  .slice(0, 3)
                  .map((r) => (
                    <button
                      key={r._id}
                      onClick={() =>
                        select("notices")
                      }
                      className="
                        block w-full
                        py-3 text-left
                        hover:text-indigo-600
                        dark:hover:text-indigo-300
                      "
                    >
                      <span className={note}>
                        {r.pinned &&
                          "Pinned · "}

                        {r.category}

                        {r.publishAt &&
                          " · " +
                            day(
                              Date.parse(
                                r.publishAt,
                              ),
                            )}

                        {r.read === false &&
                          " · Unread"}
                      </span>

                      <strong
                        className="
                          mt-1 block
                          text-sm
                        "
                      >
                        {r.title}
                      </strong>
                    </button>
                  ))
              ) : (
                <p className={note}>
                  No assignment notices yet.
                </p>
              ))}
          </Card>
<Card
            title="Recent PDFs"
            icon={FileText}
            open={() =>
              nav.choose("Browse")
            }
          >
            {pdfs.state ??
              (pdfs.data?.length ? (
                pdfs.data.map((p) => (
                  <div
                    key={p._id}
                    className="
                      flex items-center
                      gap-2 py-2
                    "
                  >
                    <button
                      className="
                        min-h-11 min-w-0
                        flex-1 text-left
                        hover:text-indigo-600
                        dark:hover:text-indigo-300
                      "
                      onClick={() =>
                        nav.choose(
                          "Browse",

                          [
                            "course",

                            ...p.path
                              .split("/")
                              .slice(-2),

                            p._id,
                          ].join(":"),
                        )
                      }
                    >
                      <strong
                        className="
                          block text-sm
                        "
                      >
                        {p.title}
                      </strong>

                      <span className={note}>
                        {p.location} ·{" "}
                        {day(
                          Date.parse(
                            p.createdAt,
                          ),
                        )}
                      </span>
                    </button>

                    <BookmarkButton
                      kind="material"
                      id={p._id}
                      title={p.title}
                    />
                  </div>
                ))
              ) : (
                <p className={note}>
                  No recent PDFs available.
                </p>
              ))}
          </Card>
<ReadingCard
            visit={nav.choose}
          />
<div
        className="
          grid grid-cols-2
          gap-3 sm:grid-cols-4
        "
      >
        {stats.map(
          ([
            Icon,
            label,
            value,
            tone,
            open,
          ]) => (
            <button
              key={label}
              onClick={open}
              className={
                panel +
                " grid grid-cols-[auto_minmax(0,1fr)] " +
                "items-center gap-x-3 gap-y-2 " +
                "text-left transition-colors " +
                "hover:border-indigo-400"
              }
            >
              <span
                className={
                  "rounded-xl p-2.5 " +
                  "xl:row-span-2 " +
                  tone
                }
              >
                <Icon size={21} />
              </span>

              <strong
                className="
                  text-2xl
                  tabular-nums
                "
              >
                {value ?? "—"}
              </strong>

              <span
                className={
                  note +
                  " col-span-2 xl:col-span-1"
                }
              >
                {label}
              </span>
            </button>
          ),
        )}
      </div>
<Card
            title="Upcoming deadlines"
            icon={Clock3}
          >
            {tasks.state && (
              <div className={note}>
                Assignments{" "}
                {tasks.state}
              </div>
            )}

            {exams.state && (
              <div className={note}>
                Exams{" "}
                {exams.state}
              </div>
            )}

            {!tasks.state &&
              !exams.state &&
              !deadlines.length && (
                <p className={note}>
                  No upcoming deadlines.
                </p>
              )}

            {deadlines.map((d) => (
              <button
                key={d.tab + d.id}
                onClick={() =>
                  select(d.tab)
                }
                className="
                  flex w-full
                  items-center gap-3
                  py-3 text-left
                  hover:text-indigo-600
                  dark:hover:text-indigo-300
                "
              >
                <span
                  className="
                    w-16 shrink-0
                    rounded-xl bg-indigo-50
                    py-2 text-center
                    text-xs font-bold
                    text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200
                  "
                >
                  {day(d.at)}

                  <br />

                  {date(d.at, {
                    hour: "2-digit",

                    minute: "2-digit",
                  })}
                </span>

                <span
                  className="
                    min-w-0 flex-1
                  "
                >
                  <span className={note}>
                    {d.label} ·{" "}
                    {remaining(d.at - now)} left
                  </span>

                  <strong
                    className="
                      block text-sm
                    "
                  >
                    {d.title}
                  </strong>
                </span>

                <ArrowUpRight size={16} />
              </button>
            ))}

            <div
              className="
                flex flex-wrap
                gap-x-5
              "
            >
              <button
                className={link}
                onClick={() =>
                  select("assignments")
                }
              >
                Assignments →
              </button>

              <button
                className={link}
                onClick={() =>
                  select("exams")
                }
              >
                Exams →
              </button>
            </div>
          </Card>

      {/* ==================================
          06. QUICK ACCESS
      ================================== */}

      <Card
        title="Quick access"
        icon={ArrowUpRight}
      >
        <div
          className="
            grid grid-cols-2
            gap-2 sm:grid-cols-3
            xl:grid-cols-6
          "
        >
          {quick.map(
            ([Icon, label, tab]) => (
              <button
                key={tab}
                onClick={() =>
                  select(tab)
                }
                className="
                  flex min-h-12
                  items-center justify-center
                  gap-2 rounded-xl
                  bg-slate-50 p-2
                  text-sm font-semibold
                  hover:bg-indigo-100
                  dark:bg-slate-800
                  dark:hover:bg-indigo-900
                "
              >
                <Icon
                  size={17}
                  className="text-indigo-500"
                />

                {label}
              </button>
            ),
          )}
        </div>
      </Card>

      {/* ==================================
          07. COURSES AND SEMESTER
      ================================== */}

      {children}
    </div>
  );
}
