"use client";

import { useContext, useEffect, useRef, useState } from "react";

import { StudyNav } from "./DashboardShell";

import {
  X,
  BookOpen,
  FlaskConical,
  GraduationCap,
  Folder,
  Clock,
  FileText,
  ArrowRight,
  Users,
} from "lucide-react";

import type { Extra } from "./CourseDetails";

// ==========================================
// TYPES
// ==========================================

export type LibraryCourse = Extra & {
  _id?: string;

  name: string;

  credits: number;

  folders?: {
    id: string;
    name: string;
    archived: boolean;
  }[];
};

type Props = {
  course: LibraryCourse;

  count?: number;

  close: () => void;

  openMaterials: () => void;
};

type Tab = "Overview" | "Teachers" | "Syllabus" | "Resources";

// ==========================================
// TEACHER INFORMATION
// ==========================================

export function courseTeachers(course: LibraryCourse) {
  const faculty = (course.faculty ?? []).filter((teacher) =>
    teacher.name?.trim(),
  );

  const existing = new Set(
    faculty.map((teacher) => teacher.name.trim().toLowerCase()),
  );

  const additional = (course.teachers ?? []).filter((name) => {
    const key = name.trim().toLowerCase();

    if (!key || existing.has(key)) {
      return false;
    }

    existing.add(key);

    return true;
  });

  return [
    ...faculty,

    ...additional.map((name) => ({
      name,

      designation: undefined,

      department: undefined,
    })),
  ];
}

// ==========================================
// STYLES
// ==========================================

const panel =
  "min-w-0 rounded-2xl border " +
  "border-slate-200 bg-slate-50 p-4 " +
  "dark:border-slate-700 dark:bg-slate-800/60";

const muted = "text-sm text-slate-600 dark:text-slate-300";

const heading = "text-base font-bold text-slate-900 " + "dark:text-slate-100";

// ==========================================
// COURSE DETAILS MODAL
// ==========================================

export default function CourseDetailsModal({
  course,
  count,
  close,
  openMaterials,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  const [tab, setTab] = useState<Tab>("Overview");

  // ==========================================
  // DIRECT FOLDER NAVIGATION
  // ==========================================

  const navigation = useContext(StudyNav)!;

  function openFolder(folderId: string) {
    if (!course._id) return;

    const available = course.folders?.some(
      (folder) => folder.id === folderId && folder.archived === false,
    );

    if (!available) return;

    close();

    navigation.choose(
      "Browse",

      "course:" + course._id + ":" + folderId,
    );
  }
  const lab = course.type === "Sessional";

  const CourseIcon = lab ? FlaskConical : BookOpen;

  const teachers = courseTeachers(course);

  const folders = (course.folders ?? []).filter(
    (folder) => folder.archived === false,
  );

  const topics = (course.topics ?? []).filter((topic) => topic.trim());

  // ========================================
  // MODAL LIFECYCLE
  // ========================================

  useEffect(() => {
    const dialog = ref.current;

    if (!dialog) return;

    const previous = document.body.style.overflow;

    dialog.showModal();

    document.body.style.overflow = "hidden";

    return () => {
      dialog.close();

      document.body.style.overflow = previous;
    };
  }, []);

  // ========================================
  // STATISTICS
  // ========================================

  const stats = [
    {
      label: "Credits",
      value: course.credits,
      icon: GraduationCap,
    },

    {
      label: "Hours/week",
      value: course.weeklyHours ?? "—",
      icon: Clock,
    },

    {
      label: "Teachers",
      value: teachers.length,
      icon: Users,
    },

    {
      label: "Published PDFs",
      value: count ?? "—",
      icon: FileText,
    },
  ];

  const tabs: Tab[] = ["Overview", "Teachers", "Syllabus", "Resources"];

  // ========================================
  // USER INTERFACE
  // ========================================

  return (
    <dialog
      ref={ref}
      aria-labelledby="course-modal-title"
      onCancel={(e) => {
        e.preventDefault();

        e.stopPropagation();

        close();
      }}
      className="
        fixed inset-0 m-auto
        w-[94vw] max-w-3xl
        max-h-[92dvh]
        overflow-hidden
        rounded-3xl
        bg-white p-0
        text-slate-900
        shadow-2xl
        backdrop:bg-slate-950/60
        dark:bg-slate-900
        dark:text-slate-100
      "
    >
      <div
        className="
          flex max-h-[92dvh]
          min-w-0 flex-col
          [overflow-wrap:anywhere]
        "
      >
        {/* ==================================
            HEADER
        ================================== */}

        <header
          className="
            shrink-0
            bg-linear-to-br
            from-indigo-700
            to-violet-600
            p-4 text-white
            sm:p-6
          "
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <CourseIcon size={22} />

                <strong>{course.code}</strong>

                <span
                  className="
                    rounded-full
                    bg-white/20
                    px-3 py-1
                    text-xs font-semibold
                  "
                >
                  {lab ? "Lab" : "Theory"}
                </span>
              </div>

              <h2
                id="course-modal-title"
                className="
                  mt-3 font-display
                  text-lg font-bold
                  leading-snug
                  sm:text-2xl
                "
              >
                {course.name}
              </h2>
            </div>

            <button
              type="button"
              aria-label="Close course details"
              onClick={close}
              className="
                grid size-11 shrink-0
                place-items-center
                rounded-xl bg-white/15
                hover:bg-white/25
              "
            >
              <X size={22} />
            </button>
          </div>
        </header>

        {/* ==================================
            NAVIGATION
        ================================== */}

        <nav
          aria-label="Course information"
          className="
            flex shrink-0 gap-1
            overflow-x-auto
            border-b border-slate-200
            px-3 py-2
            dark:border-slate-700
          "
        >
          {tabs.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={tab === item}
              onClick={() => setTab(item)}
              className="
                min-h-11 shrink-0
                rounded-xl px-3
                text-sm font-semibold
                motion-safe:transition
                hover:bg-indigo-50
                hover:text-indigo-700
                aria-pressed:bg-indigo-600
                aria-pressed:text-white
                dark:hover:bg-indigo-950
                dark:hover:text-indigo-200
              "
            >
              {item === "Syllabus" && lab ? "Lab activities" : item}
            </button>
          ))}
        </nav>

        {/* ==================================
            SCROLLABLE CONTENT
        ================================== */}

        <div
          key={tab}
          className="
            min-h-0 flex-1
            overflow-y-auto
            p-4 sm:p-6
          "
        >
          {/* OVERVIEW */}

          {tab === "Overview" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {stats.map(({ label, value, icon: Icon }) => (
                  <div key={label} className={panel}>
                    <Icon
                      size={20}
                      className="
                          mb-2
                          text-indigo-600
                          dark:text-indigo-300
                        "
                    />

                    <p className={muted}>{label}</p>

                    <p className="mt-1 text-xl font-bold">{value}</p>
                  </div>
                ))}
              </div>

              <section className={panel}>
                <h3 className={heading}>Course description</h3>

                <p
                  className="
                    mt-3 whitespace-pre-line
                    text-sm leading-7
                    text-slate-600
                    dark:text-slate-300
                  "
                >
                  {course.description?.trim() ||
                    "No course description available yet."}
                </p>
              </section>

              <div className={panel}>
                <h3 className={heading}>Course contents</h3>

                <div className="mt-3 space-y-2">
                  <p className={muted}>
                    {topics.length} {lab ? "lab activities" : "syllabus topics"}
                  </p>

                  <p className={muted}>{folders.length} resource folders</p>

                  <p className={muted}>{teachers.length} assigned teachers</p>
                </div>
              </div>
            </div>
          )}

          {/* TEACHERS */}

          {tab === "Teachers" && (
            <section className="space-y-4">
              <h3 className={heading}>Course teachers ({teachers.length})</h3>

              {!teachers.length && (
                <div className={panel}>
                  <p className={muted}>
                    Teacher information is not available yet.
                  </p>
                </div>
              )}

              {teachers.map((teacher, index) => {
                const initials = teacher.name
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((word) => word.charAt(0))
                  .join("")
                  .toUpperCase();

                return (
                  <article
                    key={teacher.name + "-" + index}
                    className={panel + " flex items-start gap-3"}
                  >
                    <span
                      aria-hidden="true"
                      className="
                          grid size-12
                          shrink-0
                          place-items-center
                          rounded-2xl
                          bg-indigo-100
                          font-bold
                          text-indigo-800
                          dark:bg-indigo-950
                          dark:text-indigo-200
                        "
                    >
                      {initials}
                    </span>

                    <div className="min-w-0 space-y-1">
                      <h4 className="font-bold">{teacher.name}</h4>

                      {teacher.designation && (
                        <p
                          className="
                              text-sm font-medium
                              text-indigo-600
                              dark:text-indigo-300
                            "
                        >
                          {teacher.designation}
                        </p>
                      )}

                      {teacher.department && (
                        <p className={muted}>{teacher.department}</p>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>
          )}

          {/* SYLLABUS */}

          {tab === "Syllabus" && (
            <section className="space-y-4">
              <h3 className={heading}>
                {lab ? "Lab activities" : "Syllabus topics"} ({topics.length})
              </h3>

              {!topics.length && (
                <div className={panel}>
                  <p className={muted}>No topics have been added yet.</p>
                </div>
              )}

              <ol className="space-y-3">
                {topics.map((topic, index) => (
                  <li key={index} className={panel + " flex items-start gap-3"}>
                    <span
                      className="
                          grid size-8
                          shrink-0
                          place-items-center
                          rounded-lg
                          bg-indigo-100
                          text-sm font-bold
                          text-indigo-800
                          dark:bg-indigo-950
                          dark:text-indigo-200
                        "
                    >
                      {index + 1}
                    </span>

                    <p className="pt-1 text-sm leading-6">{topic}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* RESOURCES */}

          {tab === "Resources" && (
            <section className="space-y-4">
              <h3 className={heading}>Resource folders ({folders.length})</h3>

              <p className={muted}>Published PDFs · {count ?? "—"}</p>

              {!folders.length && (
                <div className={panel}>No resource folders available.</div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                {folders.map((folder) => (
                  <button
                    key={folder.id}
                    type="button"
                    disabled={!course._id}
                    onClick={() => openFolder(folder.id)}
                    className={
                      panel +
                      " group flex items-center " +
                      "gap-3 text-left " +
                      "motion-safe:transition " +
                      "hover:border-indigo-400 " +
                      "hover:shadow-md " +
                      "disabled:opacity-50"
                    }
                  >
                    <Folder
                      size={24}
                      className="
              shrink-0
              text-amber-500
            "
                    />

                    <span className="min-w-0 flex-1">
                      <strong className="block text-sm">{folder.name}</strong>

                      <span
                        className="
                mt-1 block text-xs
                text-indigo-600
                dark:text-indigo-300
              "
                      >
                        Open folder
                      </span>
                    </span>

                    <ArrowRight
                      size={18}
                      className="
              shrink-0 text-indigo-500
              motion-safe:transition-transform
              motion-safe:group-hover:translate-x-1
            "
                    />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* ==================================
            FOOTER
        ================================== */}

        <footer
          className="
            flex shrink-0 flex-wrap
            justify-end gap-2
            border-t border-slate-200
            p-4 dark:border-slate-700
          "
        >
          <button
            type="button"
            onClick={close}
            className="
              min-h-11 rounded-xl
              border border-slate-300
              px-4 text-sm font-semibold
              dark:border-slate-600
            "
          >
            Close
          </button>

          <button
            type="button"
            disabled={!course._id || !folders.length}
            onClick={openMaterials}
            className="
              flex min-h-11
              items-center justify-center
              gap-2 rounded-xl
              bg-indigo-600 px-4
              text-sm font-semibold
              text-white
              hover:bg-indigo-700
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            Open Materials
            <ArrowRight size={17} />
          </button>
        </footer>
      </div>
    </dialog>
  );
}
