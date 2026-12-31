"use client";

import {
  useContext,
  useMemo,
  useState,
} from "react";

import {
  ArrowRight,
  BookOpen,
  FlaskConical,
  Eye,
  Folder,
  FileText,
  GraduationCap,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";

import {
  StudyNav,
} from "./DashboardShell";

import CourseGrid from "./CourseGrid";

import CourseDetailsModal, {
  courseTeachers,
  type LibraryCourse,
} from "./CourseDetailsModal";

import SemesterLibrary, {
  CourseProgress,
  resourceStats,
  useSemesterResources,
} from "./SemesterLibrary";

// ==========================================
// TYPES
// ==========================================

type LibraryView =
  | "courses"
  | "search";

type CourseFilter =
  | "All"
  | "Theory"
  | "Sessional";

// ==========================================
// SEARCH NORMALIZATION
// ==========================================

function normalize(value: string) {
  return value
    .normalize("NFC")
    .toLowerCase()
    .replace(/\s+/g, "");
}

// ==========================================
// STYLES
// ==========================================

const muted =
  "text-sm text-slate-600 dark:text-slate-300";

const secondary =
  "flex min-h-11 items-center justify-center " +
  "gap-2 rounded-xl border border-indigo-200 " +
  "px-3 text-sm font-semibold text-indigo-700 " +
  "hover:bg-indigo-50 motion-safe:transition " +
  "dark:border-indigo-800 dark:text-indigo-300 " +
  "dark:hover:bg-indigo-950 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const primary =
  "flex min-h-11 items-center justify-center " +
  "gap-2 rounded-xl bg-indigo-600 px-3 " +
  "text-sm font-semibold text-white " +
  "hover:bg-indigo-700 motion-safe:transition " +
  "disabled:cursor-not-allowed disabled:opacity-50";

// ==========================================
// COURSE LIBRARY
// ==========================================

export default function CourseLibrary({
  sid,
  courses,
}: {
  sid: string;

  courses: LibraryCourse[];
}) {
  const nav =
    useContext(StudyNav)!;

  // ========================================
  // SEARCH AND FILTER STATES
  // ========================================

  const [query, search] =
    useState("");

  const [kind, filter] =
    useState<CourseFilter>(
      "All"
    );

  // ========================================
  // COURSE DETAILS MODAL STATE
  // ========================================

  const [selected, setSelected] =
    useState<LibraryCourse | null>(
      null
    );

  // ========================================
  // LIBRARY NAVIGATION STATE
  // ========================================

  const [libraryView, setLibraryView] =
    useState<LibraryView>(
      "courses"
    );

  // ========================================
  // LOAD SEMESTER RESOURCES
  // ========================================

  const library =
    useSemesterResources(sid);

  // ========================================
  // SEMESTER READING STATISTICS
  // ========================================

  const semesterStats =
    useMemo(
      () =>
        resourceStats(
          library.items
        ),

      [library.items]
    );

  // ========================================
  // GROUP RESOURCES BY COURSE
  // ========================================

  const {
    resourcesByCourse,
    counts,
  } = useMemo(() => {
    type Resource =
      (typeof library.items)[number];

    const resourcesByCourse =
      new Map<
        string,
        Resource[]
      >();

    const counts =
      new Map<
        string,
        number
      >();

    for (const item of library.items) {
      const existing =
        resourcesByCourse.get(
          item.cid
        );

      if (existing) {
        existing.push(item);
      } else {
        resourcesByCourse.set(
          item.cid,
          [item]
        );
      }

      if (item.kind === "pdf") {
        counts.set(
          item.cid,

          (
            counts.get(item.cid) ??
            0
          ) + 1
        );
      }
    }

    return {
      resourcesByCourse,
      counts,
    };
  }, [library.items]);

  // ========================================
  // GET PUBLISHED PDF COUNT
  // ========================================

  function getPdfCount(
    id?: string
  ) {
    if (
      !id ||
      library.loading ||
      library.error
    ) {
      return undefined;
    }

    return counts.get(id) ?? 0;
  }

  // ========================================
  // OPEN COURSE MATERIALS
  // ========================================

  function openMaterials(
    course: LibraryCourse
  ) {
    if (!course._id) {
      return;
    }

    setSelected(null);

    nav.choose(
      "Browse",

      "course:" + course._id
    );
  }

  // ========================================
  // CHANGE LIBRARY VIEW
  // ========================================

  function changeView(
    view: LibraryView
  ) {
    setSelected(null);

    setLibraryView(view);
  }

  // ========================================
  // SEARCH AND FILTER COURSES
  // ========================================

  const rows = useMemo(() => {
    const searchText =
      normalize(query);

    return courses
      .map((course) => {
        const teachers =
          courseTeachers(course);

        const folders = (
          course.folders ?? []
        ).filter(
          (folder) =>
            folder.archived === false
        );

        return {
          course,

          teachers,

          folders,
        };
      })
      .filter(
        ({
          course,
          teachers,
        }) => {
          const matchesType =
            kind === "All" ||
            course.type === kind;

          const searchable =
            normalize(
              [
                course.code,

                course.name,

                ...teachers.map(
                  (teacher) =>
                    teacher.name
                ),
              ].join(" ")
            );

          return (
            matchesType &&
            searchable.includes(
              searchText
            )
          );
        }
      );
  }, [
    courses,
    query,
    kind,
  ]);

  // ========================================
  // TOTAL FILTERED CREDITS
  // ========================================

  const totalCredits = useMemo(
    () =>
      Number(
        rows
          .reduce(
            (total, row) =>
              total +
              row.course.credits,

            0
          )
          .toFixed(3)
      ),

    [rows]
  );

  // ========================================
  // SEMESTER STATISTICS CARDS
  // ========================================

  const statistics = [
    {
      label: "Published PDFs",

      value: semesterStats.total,

      color:
        "text-indigo-700 dark:text-indigo-300",
    },

    {
      label: "Completed",

      value: semesterStats.completed,

      color:
        "text-emerald-700 dark:text-emerald-300",
    },

    {
      label: "Reading",

      value: semesterStats.reading,

      color:
        "text-blue-700 dark:text-blue-300",
    },

    {
      label: "External links",

      value: semesterStats.links,

      color:
        "text-violet-700 dark:text-violet-300",
    },

    {
      label: "Not started",

      value: semesterStats.notStarted,

      color:
        "text-slate-700 dark:text-slate-200",
    },

    {
      label: "Bookmarked",

      value: semesterStats.saved,

      color:
        "text-amber-700 dark:text-amber-300",
    },
  ];

  // ========================================
  // USER INTERFACE
  // ========================================

  return (
    <section
      className="
        min-w-0 space-y-5
        [overflow-wrap:anywhere]
      "
    >
      {/* ====================================
          PAGE HEADER
      ==================================== */}

      <div>
        <h2
          className="
            font-display text-2xl
            font-bold
          "
        >
          My courses
        </h2>

        <p
          className={
            "mt-1 " + muted
          }
        >
          Explore courses, teachers and study
          materials.
        </p>
      </div>

      {/* ====================================
          SEMESTER STATISTICS
      ==================================== */}

      {library.loading ? (
        <div
          role="status"

          className="
            space-y-4 rounded-2xl
            border border-slate-200
            bg-white p-5
            motion-safe:animate-pulse
            dark:border-slate-700
            dark:bg-slate-900
          "
        >
          <span className="sr-only">
            Loading semester statistics…
          </span>

          <div
            className="
              h-6 w-48 rounded-lg
              bg-slate-200
              dark:bg-slate-700
            "
          />

          <div
            className="
              grid grid-cols-2
              gap-3 sm:grid-cols-3
              xl:grid-cols-6
            "
          >
            {Array.from(
              { length: 6 },
              (_, index) => (
                <div
                  key={index}

                  className="
                    h-24 rounded-xl
                    bg-slate-200
                    dark:bg-slate-700
                  "
                />
              )
            )}
          </div>

          <div
            className="
              h-3 w-full rounded-full
              bg-slate-200
              dark:bg-slate-700
            "
          />
        </div>
      ) : library.error ? (
        <div
          role="alert"

          className="
            rounded-xl border
            border-rose-200
            bg-rose-50 p-4
            text-rose-800
            dark:border-rose-800
            dark:bg-rose-950
            dark:text-rose-200
          "
        >
          <p className="font-semibold">
            Unable to load semester resources.
          </p>

          <p className="mt-1 text-sm">
            {library.error}
          </p>

          <button
            type="button"

            className="
              mt-2 flex min-h-11
              items-center gap-2
              font-bold underline
            "

            onClick={library.refresh}
          >
            <RefreshCw size={17} />

            Retry
          </button>
        </div>
      ) : (
        <section
          aria-label="Semester statistics"

          className="
            space-y-5 rounded-2xl
            border border-indigo-100
            bg-indigo-50/60 p-4
            sm:p-5
            dark:border-indigo-900
            dark:bg-indigo-950/40
          "
        >
          {/* STATISTICS HEADER */}

          <div
            className="
              flex flex-wrap items-center
              justify-between gap-3
            "
          >
            <h3 className="text-lg font-bold">
              Semester progress
            </h3>

            <button
              type="button"

              className={secondary}

              onClick={library.refresh}
            >
              <RefreshCw size={17} />

              Refresh
            </button>
          </div>

          {/* STATISTICS GRID */}

          <div
            className="
              grid grid-cols-2
              gap-3 sm:grid-cols-3
              xl:grid-cols-6
            "
          >
            {statistics.map((item) => (
              <div
                key={item.label}

                className="
                  min-w-0 rounded-xl
                  border border-indigo-100
                  bg-white p-3
                  sm:p-4
                  dark:border-slate-700
                  dark:bg-slate-900
                "
              >
                <p className={muted}>
                  {item.label}
                </p>

                <strong
                  className={
                    "mt-2 block text-2xl " +
                    "font-bold tabular-nums " +
                    item.color
                  }
                >
                  {item.value}
                </strong>
              </div>
            ))}
          </div>

          {/* OVERALL READING PROGRESS */}

          <div>
            <div
              className="
                mb-2 flex flex-wrap
                items-center
                justify-between gap-2
              "
            >
              <strong className="text-sm">
                Overall reading progress
              </strong>

              <strong
                className="
                  text-indigo-700
                  tabular-nums
                  dark:text-indigo-300
                "
              >
                {semesterStats.total
                  ? semesterStats.percent + "%"
                  : "—"}
              </strong>
            </div>

            <progress
              aria-label="Semester reading progress"

              max={100}

              value={semesterStats.percent}

              className="
                block h-3 w-full
                overflow-hidden
                rounded-full
                accent-indigo-600
              "
            />

            <p
              className={
                "mt-2 " + muted
              }
            >
              {semesterStats.total
                ? semesterStats.completed +
                  " of " +
                  semesterStats.total +
                  " PDFs completed."
                : "No published PDFs available yet."}
            </p>
          </div>
        </section>
      )}

      {/* ====================================
          LIBRARY NAVIGATION
      ==================================== */}

      <div
        role="group"

        aria-label="Library view"

        className="
          grid grid-cols-1 gap-3
          sm:flex sm:flex-wrap
        "
      >
        <button
          type="button"

          aria-pressed={
            libraryView === "courses"
          }

          className={
            libraryView === "courses"
              ? primary
              : secondary
          }

          onClick={() =>
            changeView("courses")
          }
        >
          <BookOpen size={18} />

          Course Library
        </button>

        <button
          type="button"

          aria-pressed={
            libraryView === "search"
          }

          className={
            libraryView === "search"
              ? primary
              : secondary
          }

          onClick={() =>
            changeView("search")
          }
        >
          <Search size={18} />

          Advanced Search
        </button>
      </div>

      {/* ====================================
          ADVANCED SEARCH VIEW
      ==================================== */}

      {libraryView === "search" &&
        !library.loading &&
        !library.error && (
          <SemesterLibrary
            courses={courses}

            items={library.items}

            update={library.update}
          />
        )}

      {/* ====================================
          COURSE LIBRARY VIEW
      ==================================== */}

      {libraryView === "courses" && (
        <div className="space-y-5">
          {/* SEARCH AND FILTER */}

          <div
            className="
              flex flex-wrap
              items-center gap-3
            "
          >
            <label
              className="
                flex min-h-12 w-full min-w-0
                items-center gap-2
                rounded-xl border
                border-slate-300
                bg-white px-3
                focus-within:ring-2
                focus-within:ring-indigo-500
                sm:w-auto sm:flex-1
                dark:border-slate-600
                dark:bg-slate-900
              "
            >
              <Search
                size={19}

                className="
                  shrink-0
                  text-slate-400
                "
              />

              <input
                type="search"

                value={query}

                aria-label="Search courses"

                placeholder="Code, course or teacher"

                onChange={(e) =>
                  search(
                    e.target.value
                  )
                }

                className="
                  min-w-0 flex-1
                  bg-transparent
                  text-base outline-none
                "
              />
            </label>

            {/* COURSE TYPE FILTER */}

            <div
              role="group"

              aria-label="Filter course type"

              className="
                flex flex-wrap gap-1
                rounded-xl bg-slate-100
                p-1 dark:bg-slate-800
              "
            >
              {(
                [
                  "All",
                  "Theory",
                  "Sessional",
                ] as const
              ).map((type) => (
                <button
                  key={type}

                  type="button"

                  aria-pressed={
                    kind === type
                  }

                  onClick={() =>
                    filter(type)
                  }

                  className="
                    min-h-11 rounded-lg
                    px-4 text-sm font-semibold
                    motion-safe:transition
                    aria-pressed:bg-indigo-600
                    aria-pressed:text-white
                  "
                >
                  {type === "Sessional"
                    ? "Lab"
                    : type}
                </button>
              ))}
            </div>
          </div>

          {/* =================================
              COURSE STATISTICS
          ================================= */}

          <p
            role="status"

            className={muted}
          >
            {rows.length} of{" "}
            {courses.length} courses
            {" · "}
            {totalCredits} credits
          </p>

          {/* =================================
              EMPTY STATE
          ================================= */}

          {!rows.length && (
            <div
              className="
                rounded-2xl border
                border-dashed
                border-slate-300
                p-8 text-center
                dark:border-slate-700
              "
            >
              <BookOpen
                size={35}

                className="
                  mx-auto mb-3
                  text-indigo-500
                "
              />

              <p className="font-semibold">
                {courses.length
                  ? "No matching courses."
                  : "No courses available yet."}
              </p>

              {courses.length > 0 && (
                <button
                  type="button"

                  className="
                    mt-3 min-h-11
                    font-semibold
                    text-indigo-600
                    dark:text-indigo-300
                  "

                  onClick={() => {
                    search("");

                    filter("All");
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          )}

          {/* =================================
              COURSE CARDS
          ================================= */}

          {rows.length > 0 && (
            <CourseGrid
              className="
                grid items-start gap-4
                sm:grid-cols-2
                xl:grid-cols-3
              "
            >
              {rows.map(
                ({
                  course,
                  teachers,
                  folders,
                }) => {
                  const lab =
                    course.type ===
                    "Sessional";

                  const Icon = lab
                    ? FlaskConical
                    : BookOpen;

                  const id =
                    course._id;

                  const count =
                    getPdfCount(id);

                  const courseItems =
                    id
                      ? resourcesByCourse.get(
                          id
                        ) ?? []
                      : [];

                  return (
                    <article
                      key={
                        id ??
                        course.code
                      }

                      className="
                        group min-w-0
                        space-y-4 rounded-2xl
                        border border-slate-200
                        bg-white p-5
                        motion-safe:transition
                        motion-safe:duration-200
                        hover:border-indigo-300
                        hover:shadow-md
                        dark:border-slate-700
                        dark:bg-[#19223b]
                        dark:hover:border-indigo-400
                      "
                    >
                      {/* COURSE HEADER */}

                      <div
                        className="
                          flex flex-wrap
                          items-center gap-3
                        "
                      >
                        <span
                          className={
                            "grid size-11 shrink-0 " +
                            "place-items-center rounded-xl " +
                            (
                              lab
                                ? "bg-teal-100 text-teal-800"
                                : "bg-indigo-100 text-indigo-800"
                            )
                          }
                        >
                          <Icon size={22} />
                        </span>

                        <strong className="text-sm">
                          {course.code}
                        </strong>

                        <span
                          className={
                            "ml-auto rounded-full " +
                            "px-3 py-1 text-xs font-bold " +
                            (
                              lab
                                ? "bg-teal-100 text-teal-900"
                                : "bg-indigo-100 text-indigo-900"
                            )
                          }
                        >
                          {lab
                            ? "Lab"
                            : "Theory"}
                        </span>
                      </div>

                      {/* COURSE TITLE */}

                      <h3
                        className="
                          font-display text-lg
                          font-bold leading-snug
                        "
                      >
                        {course.name}
                      </h3>

                      {/* TEACHER INFORMATION */}

                      <div
                        className={
                          "flex items-start gap-2 " +
                          muted
                        }
                      >
                        <Users
                          size={17}

                          className="
                            mt-0.5 shrink-0
                          "
                        />

                        <span>
                          {teachers.length
                            ? teachers
                                .map(
                                  (teacher) =>
                                    teacher.name
                                )
                                .join(" · ")
                            : "Teacher not assigned"}
                        </span>
                      </div>

                      {/* COURSE METADATA */}

                      <div
                        className="
                          flex flex-wrap gap-4
                          border-t border-slate-200
                          pt-4 text-sm
                          dark:border-slate-700
                        "
                      >
                        <span
                          className="
                            flex items-center
                            gap-1.5
                          "
                        >
                          <GraduationCap
                            size={18}

                            className="
                              shrink-0
                              text-indigo-500
                            "
                          />

                          {course.credits} credits
                        </span>

                        <span
                          className="
                            flex items-center
                            gap-1.5
                          "
                        >
                          <Folder
                            size={18}

                            className="
                              shrink-0
                              text-amber-500
                            "
                          />

                          {folders.length}{" "}
                          {folders.length === 1
                            ? "folder"
                            : "folders"}
                        </span>
                      </div>

                      {/* PUBLISHED PDF COUNT */}

                      <div
                        className="
                          flex items-center
                          justify-between gap-2
                          rounded-xl bg-indigo-50
                          px-3 py-3
                          text-sm font-semibold
                          text-indigo-800
                          dark:bg-indigo-950
                          dark:text-indigo-200
                        "
                      >
                        <span
                          className="
                            flex items-center
                            gap-2
                          "
                        >
                          <FileText
                            size={18}

                            className="shrink-0"
                          />

                          Published PDFs
                        </span>

                        <span
                          className="
                            font-bold
                            tabular-nums
                          "
                        >
                          {library.loading
                            ? "…"
                            : count ?? "—"}
                        </span>
                      </div>

                      {/* COURSE READING STATISTICS */}

                      {!library.loading &&
                        !library.error &&
                        id && (
                          <CourseProgress
                            items={courseItems}
                          />
                        )}

                      {/* COURSE ACTIONS */}

                      <div
                        className="
                          flex flex-wrap
                          gap-2
                        "
                      >
                        <button
                          type="button"

                          className={
                            secondary +
                            " flex-1"
                          }

                          onClick={() =>
                            setSelected(
                              course
                            )
                          }
                        >
                          <Eye
                            size={17}

                            className="shrink-0"
                          />

                          View Details
                        </button>

                        <button
                          type="button"

                          disabled={
                            !id ||
                            !folders.length
                          }

                          className={
                            primary +
                            " flex-1"
                          }

                          onClick={() =>
                            openMaterials(
                              course
                            )
                          }
                        >
                          Open Materials

                          <ArrowRight
                            size={17}

                            className="shrink-0"
                          />
                        </button>
                      </div>
                    </article>
                  );
                }
              )}
            </CourseGrid>
          )}
        </div>
      )}

      {/* ====================================
          COURSE DETAILS MODAL
      ==================================== */}

      {selected && (
        <CourseDetailsModal
          key={
            selected._id ??
            selected.code
          }

          course={selected}

          count={
            getPdfCount(
              selected._id
            )
          }

          close={() =>
            setSelected(null)
          }

          openMaterials={() =>
            openMaterials(
              selected
            )
          }
        />
      )}
    </section>
  );
}