import AdminAnalytics from "./AdminAnalytics";
import StudentOverview from "./StudentOverview";

import { Loading, Failure, Empty } from "./Feedback";
import { useEffect, useState } from "react";

import {
  ArrowRight,
  BookOpen,
  Clock,
  FlaskConical,
  GraduationCap,
  Layers,
  Search,
  Users,
  UserCheck,
  UserRoundX,
  type LucideIcon,
} from "lucide-react";

import { api } from "@/lib/auth-api";

import type { Tab } from "./DashboardShell";

import CourseLibrary from "./CourseLibrary";

// ==========================================
// Types
// ==========================================

type Course = {
  code: string;
  name: string;
  type: string;
  credits: number;
};

type Catalog = {
  batch: string;
  level: number;
  semester: number;
  courses: Course[];
};

type Student = {
  status: string;
  name: string;
  studentId: string;
};

type Select = (id: Tab) => void;

type Stat = [string, number, LucideIcon];

// ==========================================
// Shared Tailwind Styles
// ==========================================

const card =
  "min-w-0 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-[#19223b]";

const lift =
  " motion-safe:transition motion-safe:duration-200 motion-safe:hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:hover:border-indigo-400";

const tap =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition motion-safe:active:scale-[0.97]";

const link =
  tap +
  " text-indigo-700 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950";

const muted = "text-sm text-slate-600 dark:text-slate-300";

const heading =
  "font-display text-xl font-extrabold tracking-tight sm:text-2xl";

// Statistics icon colors

const tones = [
  "bg-indigo-100 text-indigo-800",

  "bg-teal-100 text-teal-800",

  "bg-amber-100 text-amber-900",

  "bg-violet-100 text-violet-800",
];

// ==========================================
// Reusable Data Loading Hook
// ==========================================

function useData<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>();

  const [failed, setFailed] = useState(false);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    load()
      .then((result) => {
        if (active) {
          setData(result);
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
  }, [load, attempt]);

  return {
    data,
    failed,

    retry: () => {
      setFailed(false);

      setAttempt((n) => n + 1);
    },
  };
}

// ==========================================
// Course API
// ==========================================

async function loadCourses() {
  const terms = await api<(Catalog & StudyTerm)[]>(
    "/study/semesters",
    undefined,
    true,
  );

  if (!Array.isArray(terms)) {
    throw Error();
  }

  return terms;
}

// ==========================================
// Admin Student API
// ==========================================

async function loadStudents() {
  const data = await api<Student[]>("/admin/students", undefined, true);

  if (!Array.isArray(data)) {
    throw Error();
  }

  return data;
}

// ==========================================
// Reusable Statistics Cards
// ==========================================

function Stats({ items }: { items: Stat[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map(([label, value, Icon], i) => (
        <div key={label} className={card + lift}>
          <dt className={muted}>
            {/* Statistics icon */}

            <span
              className={
                "mb-3 grid size-9 place-items-center rounded-xl " + tones[i]
              }
            >
              <Icon size={19} aria-hidden="true" />
            </span>

            {/* Statistics label */}

            {label}
          </dt>

          {/* Statistics value */}

          <dd className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// ==========================================
// Admin Dashboard Overview
// ==========================================

function AdminOverview({ select }: { select: Select }) {
  const { data, failed, retry } = useData(loadStudents);

  // Student API error

  if (failed) {
    return <Failure message="Student data unavailable." retry={retry} />;
  }

  // Student API loading

  if (!data) {
    return <Loading label="Loading students…" />;
  }

  // Pending students

  const pending = data.filter((s) => s.status === "pending");

  return (
    <section className="space-y-4">
      {pending.length > 0 && (
        <button onClick={() => select("approval")} type="button"
          className="flex w-full items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-left font-semibold text-amber-950 hover:border-amber-500 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
          <Clock size={20} aria-hidden="true" />
          <span className="flex-1">{pending.length} pending {pending.length === 1 ? "request" : "requests"} · Review now</span>
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      )}
      {/* Admin statistics */}

      <Stats
        items={[
          ["Submitted IDs", data.length, Users],

          [
            "Approved",
            data.filter((s) => s.status === "approved").length,
            UserCheck,
          ],

          ["Pending", pending.length, Clock],

          [
            "Suspended",
            data.filter((s) => s.status === "suspended").length,
            UserRoundX,
          ],
        ]}
      />

      {/* Pending application preview */}

      <div className={card}>
        <div className="flex flex-wrap items-center justify-between gap-1">
          <h2 className={heading}>Pending requests</h2>

          <button className={link} onClick={() => select("students")}>
            Manage students
            <ArrowRight size={16} />
          </button>
        </div>

        {/* Empty state */}

        {pending.length === 0 ? (
          <Empty text="No applications awaiting review." />
        ) : (
          /* Latest pending applications */

          <ul className="divide-y divide-slate-200 dark:divide-slate-700">
            {pending.slice(0, 3).map((s) => (
              <li
                key={s.studentId}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                {/* Student information */}

                <div className="min-w-0">
                  <strong>{s.name}</strong>

                  <p className={muted}>ID · {s.studentId}</p>
                </div>

                {/* Pending badge */}

                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                  Pending
                </span>
              </li>
            ))}
          </ul>
        )}

        {/* All pending applications */}

        {pending.length > 0 && (
          <button className={link} onClick={() => select("approval")}>
            Review all ({pending.length})
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </section>
  );
}

// ==========================================
// Individual Course Card
// ==========================================

function CourseCard({ course }: { course: Course }) {
  const lab = course.type === "Sessional";

  const Icon = lab ? FlaskConical : BookOpen;

  return (
    <article className={card + lift + " group flex flex-col gap-4 border-t-4 " + (lab ? "border-t-teal-500" : "border-t-indigo-500")}>
      {/* Course code and icon */}

      <div className="flex items-center gap-3">
        <span
          className={
            "grid size-10 shrink-0 place-items-center rounded-xl motion-safe:transition-transform motion-safe:group-hover:scale-105 " +
            tones[lab ? 1 : 0]
          }
        >
          <Icon size={20} />
        </span>

        <b className="text-sm">{course.code}</b>
      </div>

      {/* Course title */}

      <h3 className="font-display text-lg font-bold leading-snug">
        {course.name}
      </h3>

      {/* Course footer */}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-700">
        {/* Course type badge */}

        <span
          className={
            "rounded-full px-2.5 py-1 text-xs font-semibold " +
            tones[lab ? 1 : 0]
          }
        >
          {course.type}
        </span>

        {/* Course credits */}

        <span className={muted}>{course.credits} credits</span>
      </div>
      <Resources course={course} />
    </article>
  );
}

// ==========================================
// Course Library and Search
// ==========================================

function CourseList({
  courses,
  admin,
  overview,
  select,
}: {
  courses: Course[];
  admin: boolean;
  overview: boolean;
  select: Select;
}) {
  const [query, setQuery] = useState("");

  const [filter, setFilter] = useState("All");

  // Normalize search input

  const term = query.toLowerCase().replace(/\s+/g, "");

  // Course filtering

  const visible = overview
    ? courses.slice(0, 3)
    : courses.filter(
        (c) =>
          (filter === "All" || c.type === filter) &&
          (c.code + " " + c.name)
            .toLowerCase()
            .replace(/\s+/g, "")
            .includes(term),
      );

  return (
    <section className="space-y-4">
      {/* Course section header */}

      <div className="flex flex-wrap items-center justify-between gap-1">
        <div>
          <h2 className={heading}>{admin ? "Courses" : "My courses"}</h2>

          <p className={muted}>
            {courses.length} courses ·{" "}
            {courses.reduce((n, c) => n + c.credits, 0)} credits
          </p>
        </div>

        {/* View all courses */}

        {overview && courses.length > 0 && (
          <button className={link} onClick={() => select("courses")}>
            View all
            <ArrowRight size={16} />
          </button>
        )}
      </div>

      {/* Course search and filter */}

      {!overview && courses.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          {/* Search box */}

          <label className="flex min-h-12 w-full min-w-0 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 focus-within:ring-2 focus-within:ring-indigo-500 sm:w-auto sm:flex-1 dark:border-slate-600 dark:bg-[#19223b]">
            <Search size={18} />

            <input
              type="search"
              aria-label="Search courses"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Course name or code"
              className="min-w-0 flex-1 bg-transparent text-base outline-none"
            />
          </label>

          {/* Filter buttons */}

          <div className="flex flex-wrap gap-1">
            {["All", "Theory", "Sessional"].map((type) => (
              <button
                key={type}
                aria-pressed={filter === type}
                onClick={() => setFilter(type)}
                className={
                  tap +
                  " hover:bg-indigo-100 hover:text-indigo-900 aria-pressed:bg-indigo-600 aria-pressed:text-white"
                }
              >
                {type}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Responsive course grid */}

      <CourseGrid className="items-start grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((course) => (
          <CourseCard key={course.code} course={course} />
        ))}
      </CourseGrid>

      {/* Empty or no search results */}

      {!visible.length && (
        <Empty
          text={
            courses.length
              ? "No matching courses."
              : "No courses available yet."
          }
          reset={
            courses.length
              ? () => {
                  setQuery("");
                  setFilter("All");
                }
              : undefined
          }
        />
      )}
    </section>
  );
}

// ==========================================
// Main Dashboard Overview
// ==========================================

export default function Courses({
  admin,
  name,
  overview,
  select,
}: {
  admin: boolean;
  name: string;
  overview: boolean;
  select: Select;
}) {
  const { data: terms, failed, retry } = useData(loadCourses);

  const [sid, pick] = useState("");

  const data =
    terms?.find((t) => t._id === sid) ??
    terms?.find((t) => t.status === "active") ??
    terms?.[0];

  const list = data?.courses;

  // ==========================================
  // BATCH 08.2
  // STUDENT COURSE LIBRARY
  // ==========================================

  if (!admin && !overview) {
    if (failed) {
      return <Failure message="Courses unavailable." retry={retry} />;
    }

    if (!terms) {
      return <Loading label="Loading courses…" />;
    }

    if (!terms.length || !data) {
      return <Empty text="No semesters available yet." />;
    }

    return (
      <div
        className="
        min-w-0 space-y-6
        motion-safe:animate-intro
      "
      >
        <Picker terms={terms} id={data._id} pick={pick} />

        <CourseLibrary
          key={data._id}
          sid={data._id}
          courses={data.courses ?? []}
        />
      </div>
    );
  }

  // ==========================================
  // BATCH 20.2 — STUDENT OVERVIEW
  // ==========================================

  if (!admin && overview) {
    return (
      <StudentOverview
        name={name}
        select={select}
        term={data}
      >
        {failed ? (
          <Failure
            message="Courses unavailable."
            retry={retry}
          />
        ) : !terms ? (
          <Loading label="Loading courses…" />
        ) : !data || !list ? (
          <Empty text="No semesters available yet." />
        ) : (
          <>
            <Picker
              terms={terms}
              id={data._id}
              pick={pick}
            />

            <CourseList
              key={data._id}
              courses={list}
              admin={false}
              overview
              select={select}
            />

            <p className={card+" text-sm font-semibold"}>
                Semester breakdown ·{" "}
                {
                  list.filter(
                    (c) => c.type === "Theory",
                  ).length
                }{" "}
                theory ·{" "}
                {
                  list.filter(
                    (c) => c.type === "Sessional",
                  ).length
                }{" "}
                sessional
              </p>
          </>
        )}
      </StudentOverview>
    );
  }

  return (
    <div
      data-overview={
        (!admin && overview) || undefined
      }
      key={overview ? "home" : "library"}
      className="space-y-6 motion-safe:animate-intro"
    >
      {/* ==================================
          Welcome Banner
      ================================== */}

      {overview && (
        <section className="relative isolate flex items-center gap-4 overflow-hidden rounded-3xl bg-linear-to-br from-indigo-950 via-indigo-800 to-violet-600 p-5 text-white sm:p-8">
          {/* Decorative background */}

          <div
            aria-hidden="true"
            className="absolute -top-24 -right-16 -z-10 size-72 rounded-full border-[36px] border-white/5"
          />

          {/* Welcome content */}

          <div className="min-w-0 flex-1">
            {/* Academic information */}

            <p className="text-xs font-semibold tracking-wider text-indigo-100 uppercase">
              HSTU{" "}
              {data &&
                data.batch +
                  " · Level " +
                  data.level +
                  " / Semester " +
                  data.semester}
            </p>

            {/* Personalized welcome */}

            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
              Welcome, {name.split(/\s+/)[0]}!
            </h1>

            {/* Role-based description */}

            <p className="mt-2 text-sm text-indigo-100">
              {admin
                ? "Review student applications and manage your class."
                : "Explore your theory and sessional courses."}
            </p>

            {/* Main action button */}

            <button
              className={
                tap +
                " group mt-5 bg-white px-4 text-indigo-800 hover:bg-indigo-50"
              }
              onClick={() => select(admin ? "approval" : "courses")}
            >
              {admin ? "Review requests" : "View courses"}

              <ArrowRight
                size={17}
                className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
              />
            </button>
          </div>

          {/* Dashboard illustration */}

          <img
            src="/books.svg"
            alt=""
            className="hidden w-1/4 max-w-52 drop-shadow-lg sm:block"
          />
        </section>
      )}

      {/* ==================================
          Admin Dashboard Statistics
      ================================== */}

      {overview && admin && (
        <>
          <section
            className={card}
            aria-label="Admin shortcuts"
          >
            <h2
              className="
                mb-3
                font-display
                text-lg
                font-bold
              "
            >
              Quick actions
            </h2>

            <div
              className="
                grid grid-cols-2
                gap-3 lg:grid-cols-4
              "
            >
              {([
                [
                  "Upload materials",
                  "materials",
                ],

                [
                  "Manage notices",
                  "notices",
                ],

                [
                  "Manage exams",
                  "exams",
                ],

                [
                  "Analytics",
                  "analytics",
                ],
              ] as const).map(
                ([label, id]) => (
                  <button
                    type="button"

                    key={id}

                    onClick={() =>
                      select(id)
                    }

                    className="
                      min-h-12
                      rounded-xl
                      bg-indigo-50
                      p-3 text-sm
                      font-bold
                      text-indigo-800
                      hover:bg-indigo-100
                      dark:bg-indigo-950
                      dark:text-indigo-100
                      dark:hover:bg-indigo-900
                    "
                  >
                    {label}
                  </button>
                ),
              )}
            </div>
          </section>

          {/* Academic Analytics */}

          <AdminAnalytics compact />

          {/* Existing Student Management */}

          <AdminOverview select={select} />
          <AdminTotals />
        </>
      )}

      {/* ==================================
          Student Dashboard Statistics
      ================================== */}

      {overview && !admin && list && (
        <>
          <Workload list={list} status={data?.status} />
          <Stats
            items={[
              ["Courses", list.length, Layers],

              [
                "Credits",
                list.reduce((n, c) => n + c.credits, 0),
                GraduationCap,
              ],

              [
                "Theory",
                list.filter((c) => c.type === "Theory").length,
                BookOpen,
              ],

              [
                "Sessional",
                list.filter((c) => c.type === "Sessional").length,
                FlaskConical,
              ],
            ]}
          />
        </>
      )}

      {/* ==================================
          Course Content
      ================================== */}

      {failed ? (
        <Failure message="Courses unavailable." retry={retry} />
      ) : terms?.length === 0 ? (
        <Empty text="No semesters available yet." />
      ) : !list ? (
        <Loading label="Loading courses…" />
      ) : (
        <>
          {!admin && terms && data && (
            <Picker terms={terms} id={data._id} pick={pick} />
          )}

          {!admin && !overview && data ? (
            <CourseLibrary key={data._id} sid={data._id} courses={list} />
          ) : (
            <CourseList
              key={data?._id}
              courses={list}
              admin={admin}
              overview={overview}
              select={select}
            />
          )}
        </>
      )}
    </div>
  );
}
import { Resources, Picker, type StudyTerm } from "./Folders";

import { FolderOpen } from "lucide-react";

// ==========================================
// ADMIN ACADEMIC STATISTICS
// ==========================================

type Summary = {
  students: number;
  terms: number;
  published: number;
  drafts: number;
  archived: number;
  folders: number;
};

async function totals() {
  return api<Summary>("/admin/academic-summary", undefined, true);
}

function AdminTotals() {
  const { data, failed, retry } = useData(totals);

  if (failed) {
    return <Failure message="Summary unavailable." retry={retry} />;
  }

  if (!data) {
    return <Loading label="Loading summary…" />;
  }

  return (
    <section className="space-y-3">
      <h2 className={heading}>All semesters</h2>

      <p className={muted}>
        {data.students} student accounts · {data.terms} semesters
      </p>

      <Stats
        items={[
          ["Published", data.published, BookOpen],

          ["Drafts", data.drafts, Clock],

          ["Archived", data.archived, Layers],

          ["Total folders", data.folders, FolderOpen],
        ]}
      />

      <p className={muted}>Totals include all batches and archived folders.</p>
    </section>
  );
}

// ==========================================
// STUDENT WORKLOAD TYPES
// ==========================================

type StudyCourse = Course & {
  weeklyHours?: number;
  folders?: unknown[];
};

// ==========================================
// STUDENT WEEKLY WORKLOAD
// ==========================================

function Workload({ list, status }: { list: StudyCourse[]; status?: string }) {
  const missing = list.filter((course) => course.weeklyHours == null);

  function hours(rows: StudyCourse[]) {
    if (rows.some((course) => course.weeklyHours == null)) {
      return "—";
    }

    return Number(
      rows
        .reduce(
          (sum, course) => sum + (course.weeklyHours ?? 0),

          0,
        )
        .toFixed(3),
    );
  }

  const metrics = [
    ["Theory hours", hours(list.filter((course) => course.type === "Theory"))],

    ["Lab hours", hours(list.filter((course) => course.type === "Sessional"))],

    ["Contact hours", hours(list)],

    [
      "Folders",

      list.reduce(
        (sum, course) => sum + (course.folders?.length ?? 0),

        0,
      ),
    ],
  ];

  return (
    <section className="space-y-3">
      <h2 className={heading}>Weekly hours & folders · {status}</h2>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {metrics.map(([key, value]) => (
          <div key={key} className={card + lift}>
            <dt className={muted}>{key}</dt>

            <dd className="mt-1 text-2xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      {!!missing.length && (
        <p className={muted}>
          Hours pending for {missing.map((course) => course.code).join(", ")}.{" "}
          Incomplete totals show —.
        </p>
      )}
    </section>
  );
}

// StudyMate 06.13

import CourseGrid from "./CourseGrid";
