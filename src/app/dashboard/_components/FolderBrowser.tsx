"use client";

import { useState } from "react";

import {
  Folder,
  FolderOpen,
  Search,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  BookOpen,
  RotateCcw,
  NotebookPen,
  Presentation,
  Library,
  BookMarked,
  Target,
  Link2,
  Layers,
  GraduationCap,
  FlaskConical,
  FileText,
  Code2,
  ClipboardList,
  Mic,
  Wrench,
  Lightbulb,
  type LucideIcon,
} from "lucide-react";

import ResourceLinks from "./ResourceLinks";

// ==========================================
// TYPES
// ==========================================

type Directory = {
  id: string;
  name: string;
  archived: boolean;
};

type Course = {
  _id: string;
  code: string;
  name: string;
  type: string;
  credits: number;
  folders: Directory[];
};

type Props = {
  course: Course;
  folder?: Directory;

  backToCourses: () => void;
  backToFolders: () => void;

  openFolder: (
    folder: Directory
  ) => void;
};

type Category = {
  name: string;
  icon: LucideIcon;
  color: string;
  description: string;
  pattern: RegExp;
};

// ==========================================
// CATEGORY COLORS
// ==========================================

const colors = {
  indigo:
    "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300",

  blue:
    "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300",

  green:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",

  violet:
    "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300",

  rose:
    "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300",

  cyan:
    "bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300",

  amber:
    "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",

  teal:
    "bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300",
};

// ==========================================
// THEORY CATEGORIES
// ==========================================

const theoryCategories: Category[] = [
  {
    name: "References",
    icon: BookMarked,
    color: colors.violet,
    description: "Additional reference materials",
    pattern: /references?|ref|reading lists?|রেফারেন্স/,
  },

  {
    name: "Teacher Notes",
    icon: NotebookPen,
    color: colors.indigo,
    description: "Class notes and teacher resources",
    pattern: /teacher(?:s)? notes?|class notes?|notes?|handouts?|নোট|হ্যান্ডআউট/,
  },

  {
    name: "Lectures",
    icon: Presentation,
    color: colors.blue,
    description: "Lecture sheets and presentations",
    pattern: /lectures?|slides?|presentations?|pptx?|লেকচার|স্লাইড/,
  },

  {
    name: "Suggestions",
    icon: Target,
    color: colors.rose,
    description: "Exam preparation and suggestions",
    pattern: /suggestions?|exam tips?|সাজেশন|পরামর্শ/,
  },

  {
    name: "Links",
    icon: Link2,
    color: colors.cyan,
    description: "External learning resources",
    pattern: /links?|urls?|লিংক|লিঙ্ক/,
  },

  {
    name: "Books",
    icon: Library,
    color: colors.green,
    description: "Textbooks and reading materials",
    pattern: /books?|textbooks?|ebooks?|বই|বুক/,
  },
];

// ==========================================
// LAB CATEGORIES
// ==========================================

const labCategories: Category[] = [
  {
    name: "Viva",
    icon: Mic,
    color: colors.rose,
    description: "Viva questions and oral preparation",
    pattern: /vivas?|oral exams?|ভাইভা|মৌখিক/,
  },

  {
    name: "Lab Reports",
    icon: FileText,
    color: colors.green,
    description: "Reports and report samples",
    pattern: /reports?|রিপোর্ট|প্রতিবেদন/,
  },

  {
    name: "Lab Manuals",
    icon: FlaskConical,
    color: colors.indigo,
    description: "Experiment instructions and manuals",
    pattern: /manuals?|lab sheets?|ম্যানুয়াল|ম্যানুয়াল/,
  },

  {
    name: "Source Code",
    icon: Code2,
    color: colors.violet,
    description: "Programs and source code resources",
    pattern: /codes?|programs?|scripts?|github|কোড|প্রোগ্রাম/,
  },

  {
    name: "Exercises",
    icon: ClipboardList,
    color: colors.blue,
    description: "Assignments and practice problems",
    pattern: /exercises?|tasks?|assignments?|practice|problems?|অনুশীলন|অ্যাসাইনমেন্ট/,
  },

  {
    name: "Software & Tools",
    icon: Wrench,
    color: colors.cyan,
    description: "Software and installation resources",
    pattern: /tools?|software|installations?|setup|টুলস|সফটওয়্যার/,
  },

  {
    name: "Project Guidance",
    icon: Lightbulb,
    color: colors.amber,
    description: "Project instructions and guidance",
    pattern: /projects?|guidance|প্রজেক্ট|প্রকল্প/,
  },

  {
    name: "Links",
    icon: Link2,
    color: colors.teal,
    description: "External lab resources",
    pattern: /links?|urls?|লিংক|লিঙ্ক/,
  },
];

const other: Category = {
  name: "Other Resources",

  icon: Folder,

  color: colors.amber,

  description: "Additional course resources",

  pattern: /$^/,
};

// ==========================================
// CATEGORY DETECTION
// ==========================================

function normalize(value: string) {
  return value
    .normalize("NFC")
    .toLowerCase()
    .replace(
      /[^\p{L}\p{M}\p{N}]+/gu,
      " "
    )
    .trim();
}

function detectCategory(
  name: string,
  categories: Category[]
) {
  const text = normalize(name);

  return (
    categories.find((item) =>
      new RegExp(
        "(?:^| )(?:" +
          item.pattern.source +
          ")(?: |$)",

        "u"
      ).test(text)
    ) ?? other
  );
}

// ==========================================
// STYLES
// ==========================================

const box =
  "min-w-0 rounded-2xl border " +
  "border-slate-200 bg-white p-4 " +
  "dark:border-slate-700 dark:bg-slate-900";

const link =
  "inline-flex min-h-11 items-center " +
  "gap-2 rounded-xl px-2 text-sm " +
  "font-semibold text-indigo-700 " +
  "hover:bg-indigo-50 " +
  "dark:text-indigo-300 " +
  "dark:hover:bg-indigo-950";

const muted =
  "text-sm text-slate-600 dark:text-slate-300";

const filterButton =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "border px-3 text-sm font-semibold " +
  "motion-safe:transition ";

const activeFilter =
  "border-indigo-600 bg-indigo-600 text-white";

const normalFilter =
  "border-slate-200 bg-white text-slate-700 " +
  "hover:border-indigo-400 hover:text-indigo-700 " +
  "dark:border-slate-700 dark:bg-slate-900 " +
  "dark:text-slate-200";

// ==========================================
// FOLDER BROWSER
// ==========================================

export default function FolderBrowser({
  course,
  folder,
  backToCourses,
  backToFolders,
  openFolder,
}: Props) {
  const [query, search] =
    useState("");

  const [order, sort] =
    useState("default");

  const [category, selectCategory] =
    useState("All");

  const lab =
    course.type === "Sessional";

  const categories = lab
    ? labCategories
    : theoryCategories;

  const CourseIcon = lab
    ? FlaskConical
    : GraduationCap;

  // ========================================
  // ACTIVE FOLDERS
  // ========================================

  const folders = (
    course.folders ?? []
  ).filter(
    (item) =>
      item.archived === false
  );

  const resources = folders.map(
    (item) => ({
      folder: item,

      category: detectCategory(
        item.name,
        categories
      ),
    })
  );

  // ========================================
  // CATEGORY STATISTICS
  // ========================================

  const counts =
    new Map<string, number>();

  for (const item of resources) {
    const name = item.category.name;

    counts.set(
      name,
      (counts.get(name) ?? 0) + 1
    );
  }

  const available = [
    ...categories,
    other,
  ].filter((item) =>
    counts.has(item.name)
  );

  const selected =
    counts.has(category)
      ? category
      : "All";

  // ========================================
  // SEARCH AND FILTER
  // ========================================

  const words = normalize(query)
    .split(/\s+/)
    .filter(Boolean);

  const results = resources.filter(
    (item) => {
      const text = normalize(
        item.folder.name +
          " " +
          item.category.name
      );

      return (
        words.every(
          (word) =>
            text.includes(word)
        ) &&

        (
          selected === "All" ||
          selected === item.category.name
        )
      );
    }
  );

  // ========================================
  // SORTING
  // ========================================

  if (
    order === "az" ||
    order === "za"
  ) {
    const compare =
      new Intl.Collator("en", {
        numeric: true,
        sensitivity: "base",
      });

    results.sort(
      (a, b) =>
        compare.compare(
          a.folder.name,
          b.folder.name
        ) *
        (order === "az" ? 1 : -1)
    );
  }

  function reset() {
    search("");

    sort("default");

    selectCategory("All");
  }

  const currentInfo = folder
    ? detectCategory(
        folder.name,
        categories
      )
    : undefined;

  const CurrentIcon =
    currentInfo?.icon ?? FolderOpen;

  // ========================================
  // USER INTERFACE
  // ========================================

  return (
    <div
      className="
        min-w-0 space-y-5
        [overflow-wrap:anywhere]
      "
    >
      {/* BREADCRUMBS */}

      <div
        className="
          flex flex-wrap
          items-center
          justify-between gap-2
        "
      >
        <nav
          aria-label="Material location"

          className="
            flex min-w-0 flex-wrap
            items-center gap-1 text-sm
          "
        >
          <button
            type="button"
            className={link}
            onClick={backToCourses}
          >
            <BookOpen size={17} />

            Courses
          </button>

          <ChevronRight size={16} />

          {folder ? (
            <>
              <button
                type="button"
                className={link}
                onClick={backToFolders}
              >
                {course.code}
              </button>

              <ChevronRight size={16} />

              <strong
                aria-current="page"
                className="px-2"
              >
                {folder.name}
              </strong>
            </>
          ) : (
            <strong
              aria-current="page"
              className="px-2"
            >
              {course.code}
            </strong>
          )}
        </nav>

        <button
          type="button"

          className={link}

          onClick={
            folder
              ? backToFolders
              : backToCourses
          }
        >
          <ArrowLeft size={17} />

          {folder
            ? "Back to folders"
            : "Back to courses"}
        </button>
      </div>

      {/* OPENED FOLDER */}

      {folder && (
        <>
          <div
            className={
              box +
              " flex items-center gap-4"
            }
          >
            <span
              className={
                "grid size-12 shrink-0 " +
                "place-items-center rounded-2xl " +
                (
                  currentInfo?.color ??
                  colors.amber
                )
              }
            >
              <CurrentIcon size={25} />
            </span>

            <div className="min-w-0">
              <h3 className="text-lg font-bold">
                {folder.name}
              </h3>

              <p className={muted}>
                {course.code} · {course.name}
              </p>

              <p
                className="
                  mt-1 text-xs font-semibold
                  text-indigo-600
                  dark:text-indigo-300
                "
              >
                {currentInfo?.name}
              </p>
            </div>
          </div>

          {/* PUBLISHED EXTERNAL LINKS */}

          <ResourceLinks
            key={
              course._id +
              ":" +
              folder.id
            }

            cid={course._id}

            fid={folder.id}
          />
        </>
      )}

      {/* COURSE RESOURCE BROWSER */}

      {!folder && (
        <>
          {/* COURSE HEADER */}

          <div
            className={
              "rounded-2xl border p-5 " +
              (
                lab
                  ? "border-teal-100 bg-teal-50/60 dark:border-teal-900 dark:bg-teal-950/40"
                  : "border-indigo-100 bg-indigo-50/60 dark:border-indigo-900 dark:bg-indigo-950/40"
              )
            }
          >
            <div className="flex flex-wrap items-center gap-2">
              <CourseIcon
                size={22}

                className={
                  lab
                    ? "text-teal-600 dark:text-teal-300"
                    : "text-indigo-600 dark:text-indigo-300"
                }
              />

              <strong>
                {course.code}
              </strong>

              <span
                className={
                  "rounded-full px-3 py-1 " +
                  "text-xs font-bold " +
                  (
                    lab
                      ? colors.teal
                      : colors.indigo
                  )
                }
              >
                {lab ? "Lab" : "Theory"}
              </span>
            </div>

            <h3
              className="
                mt-3 font-display
                text-xl font-bold
                sm:text-2xl
              "
            >
              {course.name}
            </h3>

            <p className={"mt-2 " + muted}>
              {course.credits} credits
              {" · "}
              {lab
                ? "Lab resources"
                : "Theory resources"}
            </p>

            {/* STATISTICS */}

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div
                className="
                  min-w-0 rounded-xl
                  bg-white p-4
                  dark:bg-slate-900
                "
              >
                <Folder
                  size={21}

                  className="mb-2 text-amber-500"
                />

                <p className={muted}>
                  Total folders
                </p>

                <p className="mt-1 text-2xl font-bold">
                  {folders.length}
                </p>
              </div>

              <div
                className="
                  min-w-0 rounded-xl
                  bg-white p-4
                  dark:bg-slate-900
                "
              >
                <Layers
                  size={21}

                  className="mb-2 text-indigo-500"
                />

                <p className={muted}>
                  Categories
                </p>

                <p className="mt-1 text-2xl font-bold">
                  {available.length}
                </p>
              </div>
            </div>
          </div>

          {/* SEARCH AND FILTERS */}

          {folders.length > 0 && (
            <div className={box}>
              <div className="flex flex-wrap items-center gap-3">
                <label
                  className="
                    flex min-h-12
                    w-full min-w-0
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
                    size={18}

                    className="shrink-0 text-slate-400"
                  />

                  <input
                    type="search"

                    aria-label="Search resources"

                    placeholder="Search folders or categories..."

                    value={query}

                    onChange={(e) =>
                      search(e.target.value)
                    }

                    className="
                      min-w-0 flex-1
                      bg-transparent
                      text-base outline-none
                    "
                  />
                </label>

                <select
                  aria-label="Sort folders"

                  value={order}

                  onChange={(e) =>
                    sort(e.target.value)
                  }

                  className="
                    min-h-12 w-full
                    rounded-xl border
                    border-slate-300
                    bg-white px-3
                    text-sm sm:w-auto
                    dark:border-slate-600
                    dark:bg-slate-900
                  "
                >
                  <option value="default">
                    Default order
                  </option>

                  <option value="az">
                    Name A-Z
                  </option>

                  <option value="za">
                    Name Z-A
                  </option>
                </select>
              </div>

              {/* CATEGORY FILTERS */}

              <div
                className="
                  mt-5 border-t
                  border-slate-200
                  pt-4 dark:border-slate-700
                "
              >
                <h4 className="font-semibold">
                  {lab
                    ? "Lab resource categories"
                    : "Theory resource categories"}
                </h4>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"

                    aria-pressed={
                      selected === "All"
                    }

                    className={
                      filterButton +
                      (
                        selected === "All"
                          ? activeFilter
                          : normalFilter
                      )
                    }

                    onClick={() =>
                      selectCategory("All")
                    }
                  >
                    <Layers size={16} />

                    All ({folders.length})
                  </button>

                  {available.map((item) => {
                    const Icon = item.icon;

                    const active =
                      selected === item.name;

                    return (
                      <button
                        key={item.name}

                        type="button"

                        aria-pressed={active}

                        className={
                          filterButton +
                          (
                            active
                              ? activeFilter
                              : normalFilter
                          )
                        }

                        onClick={() =>
                          selectCategory(
                            item.name
                          )
                        }
                      >
                        <Icon size={16} />

                        {item.name}

                        <span>
                          ({counts.get(item.name)})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* RESET AND RESULT COUNT */}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p role="status" className={muted}>
                  Showing {results.length} of{" "}
                  {folders.length} folders
                </p>

                <button
                  type="button"

                  className={link}

                  onClick={reset}
                >
                  <RotateCcw size={15} />

                  Reset
                </button>
              </div>
            </div>
          )}

          {/* EMPTY STATE */}

          {!folders.length && (
            <div className={box + " py-12 text-center"}>
              <Folder
                size={45}

                className="mx-auto mb-3 text-amber-500"
              />

              <h4 className="font-bold">
                No folders available
              </h4>

              <p className={"mt-2 " + muted}>
                Resources have not been added
                for this course yet.
              </p>
            </div>
          )}

          {/* NO MATCHING RESULTS */}

          {folders.length > 0 &&
            !results.length && (
              <div className={box + " py-10 text-center"}>
                <Search
                  size={35}

                  className="mx-auto mb-3 text-slate-400"
                />

                <p className="font-semibold">
                  No matching resources.
                </p>

                <button
                  type="button"

                  className={link}

                  onClick={reset}
                >
                  Clear filters
                </button>
              </div>
            )}

          {/* RESOURCE CARDS */}

          <div
            className="
              grid gap-4
              sm:grid-cols-2
              xl:grid-cols-3
            "
          >
            {results.map((resource) => {
              const item = resource.folder;

              const info = resource.category;

              const Icon = info.icon;

              return (
                <button
                  key={item.id}

                  type="button"

                  onClick={() =>
                    openFolder(item)
                  }

                  className={
                    box +
                    " group flex flex-col " +
                    "gap-4 text-left " +
                    "motion-safe:transition " +
                    "motion-safe:duration-200 " +
                    "hover:border-indigo-400 " +
                    "hover:shadow-md " +
                    "focus-visible:outline-2 " +
                    "focus-visible:outline-indigo-500"
                  }
                >
                  <span
                    className="
                      flex w-full flex-wrap
                      items-center
                      justify-between gap-3
                    "
                  >
                    <span
                      className={
                        "grid size-12 shrink-0 " +
                        "place-items-center " +
                        "rounded-2xl " +
                        info.color
                      }
                    >
                      <Icon size={25} />
                    </span>

                    <span
                      className={
                        "rounded-full px-3 " +
                        "py-1 text-xs font-bold " +
                        info.color
                      }
                    >
                      {info.name}
                    </span>
                  </span>

                  <span className="min-w-0">
                    <strong className="block text-lg font-bold">
                      {item.name}
                    </strong>

                    <span
                      className={
                        "mt-1 block " + muted
                      }
                    >
                      {info.description}
                    </span>
                  </span>

                  <span
                    className="
                      mt-auto flex w-full
                      items-center
                      justify-between gap-2
                      border-t border-slate-200
                      pt-3 text-sm font-semibold
                      text-indigo-700
                      dark:border-slate-700
                      dark:text-indigo-300
                    "
                  >
                    Open folder

                    <ArrowRight
                      size={18}

                      className="
                        motion-safe:transition-transform
                        motion-safe:group-hover:translate-x-1
                      "
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}