"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  ArrowLeft,
  Folder,
  RefreshCw,
  BookOpen,
  AlertCircle,
  FolderOpen,
  FileText,
} from "lucide-react";

import QuestionGallery, {
  bank,
  btn,
  card,
  reason,
  type Paper,
} from "./QuestionGallery";

// ======================================================
// STUDYMATE
// BATCH 15 — PHASE 3
// STUDENT PREVIOUS QUESTIONS
// ======================================================

// ======================================================
// TYPES
// ======================================================

type Course = {
  _id: string;

  code: string;

  name: string;

  level?: string;

  semester?: string;

  count: number;
};

// ======================================================
// SHARED STYLES
// ======================================================

const muted =
  "text-sm text-slate-500 " +
  "dark:text-slate-400";

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function StudentQuestions() {
  const [folder, choose] =
    useState("");

  const [courses, setCourses] =
    useState<Course[]>([]);

  const [code, setCode] =
    useState("");

  const [files, setFiles] =
    useState<Paper[]>([]);

  const [tick, refresh] =
    useState(0);

  const [loading, load] =
    useState(true);

  const [error, fail] =
    useState("");

  // ====================================================
  // LOAD COURSE FOLDERS AND QUESTION FILES
  // ====================================================

  useEffect(() => {
    const controller =
      new AbortController();

    async function read() {
      try {
        const path = folder
          ? "/" + folder + "/files"
          : "";

        const response =
          await bank(
            path,

            "GET",

            undefined,

            controller.signal,
          );

        const data =
          await response.json();

        if (
          controller.signal.aborted
        ) {
          return;
        }

        // ==============================================
        // OPEN COURSE FOLDER
        // ==============================================

        if (folder) {
          setCode(data.code);

          setFiles(data.rows);
        } else {
          // ============================================
          // LOAD ALL COURSE FOLDERS
          // ============================================

          setCourses(data.rows);
        }
      } catch (error) {
        if (
          !controller.signal.aborted
        ) {
          fail(reason(error));
        }
      } finally {
        if (
          !controller.signal.aborted
        ) {
          load(false);
        }
      }
    }

    void read();

    return () => {
      controller.abort();
    };
  }, [folder, tick]);

  // ====================================================
  // FOLDER NAVIGATION
  // ====================================================

  function navigate(
    course?: Course,
  ) {
    fail("");

    load(true);

    setFiles([]);

    setCode(
      course?.code ?? "",
    );

    choose(
      course?._id ?? "",
    );
  }

  // ====================================================
  // REFRESH DOCUMENTS
  // ====================================================

  function reload() {
    fail("");

    load(true);

    refresh(
      (value) => value + 1,
    );
  }

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <section className="space-y-5 pb-24">
      {/* ============================================== */}
      {/* PAGE HEADER */}
      {/* ============================================== */}

      <header
        className={
          card +
          " flex flex-wrap items-center " +
          "justify-between gap-4 sm:p-5"
        }
      >
        <div className="min-w-0">
          {/* BACK BUTTON */}

          {folder && (
            <button
              type="button"
              className={
                "mb-3 flex items-center " +
                "gap-2 text-sm font-semibold " +
                "text-indigo-600 hover:underline " +
                "dark:text-indigo-300"
              }
              onClick={() =>
                navigate()
              }
            >
              <ArrowLeft size={17} />

              All Folders
            </button>
          )}

          <div className="flex items-center gap-3">
            <div
              className={
                "flex h-12 w-12 shrink-0 " +
                "items-center justify-center " +
                "rounded-2xl bg-indigo-100 " +
                "text-indigo-600 " +
                "dark:bg-indigo-950 " +
                "dark:text-indigo-300"
              }
            >
              {folder ? (
                <FolderOpen size={25} />
              ) : (
                <BookOpen size={25} />
              )}
            </div>

            <div className="min-w-0">
              <h2 className="break-words text-xl font-bold">
                {folder
                  ? code
                  : "Previous Questions"}
              </h2>

              <p
                className={
                  muted + " mt-1"
                }
              >
                {folder
                  ? "View or download original question papers."
                  : "Choose a course folder to explore previous questions."}
              </p>
            </div>
          </div>
        </div>

        {/* REFRESH BUTTON */}

        <button
          type="button"
          className={btn}
          disabled={loading}
          onClick={reload}
        >
          <RefreshCw
            size={17}
            className={
              loading
                ? "animate-spin"
                : ""
            }
          />

          Refresh
        </button>
      </header>

      {/* ============================================== */}
      {/* FOLDER AND FILE COUNT */}
      {/* ============================================== */}

      {!loading &&
        !error && (
          <div className="flex items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-lg font-bold">
              {folder ? (
                <FileText
                  size={20}
                  className="text-indigo-500"
                />
              ) : (
                <Folder
                  size={20}
                  className="text-amber-500"
                />
              )}

              {folder
                ? "Question Files"
                : "Course Folders"}
            </h3>

            <span
              className={
                "rounded-lg bg-indigo-100 " +
                "px-3 py-1.5 text-xs " +
                "font-semibold text-indigo-700 " +
                "dark:bg-indigo-950 " +
                "dark:text-indigo-300"
              }
            >
              {folder
                ? files.length
                : courses.length}

              {folder
                ? files.length === 1
                  ? " File"
                  : " Files"
                : courses.length === 1
                  ? " Folder"
                  : " Folders"}
            </span>
          </div>
        )}

      {/* ============================================== */}
      {/* LOADING SKELETON */}
      {/* ============================================== */}

      {loading ? (
        <div
          role="status"
          className={
            "grid grid-cols-2 gap-3 " +
            "sm:grid-cols-3 sm:gap-4 " +
            "lg:grid-cols-4 xl:grid-cols-5"
          }
        >
          <span className="sr-only">
            Loading previous questions
          </span>

          {[1, 2, 3, 4, 5].map(
            (item) => (
              <div
                key={item}
                className={card}
              >
                <div className="animate-pulse space-y-4 py-4">
                  <div
                    className={
                      "mx-auto h-20 w-24 " +
                      "rounded-xl bg-slate-200 " +
                      "dark:bg-slate-700"
                    }
                  />

                  <div
                    className={
                      "mx-auto h-5 w-24 " +
                      "rounded-lg bg-slate-200 " +
                      "dark:bg-slate-700"
                    }
                  />

                  <div
                    className={
                      "mx-auto h-4 w-16 " +
                      "rounded-lg bg-slate-200 " +
                      "dark:bg-slate-700"
                    }
                  />
                </div>
              </div>
            ),
          )}
        </div>
      ) : error ? (
        // ==============================================
        // ERROR STATE
        // ==============================================

        <div
          role="alert"
          className={
            card +
            " space-y-4 py-10 text-center"
          }
        >
          <div
            className={
              "mx-auto flex h-14 w-14 " +
              "items-center justify-center " +
              "rounded-2xl bg-red-100 " +
              "text-red-600 " +
              "dark:bg-red-950 " +
              "dark:text-red-300"
            }
          >
            <AlertCircle size={28} />
          </div>

          <h3 className="text-lg font-bold">
            Unable to load questions
          </h3>

          <p className={muted}>
            {error}
          </p>

          <button
            type="button"
            className={btn}
            onClick={reload}
          >
            <RefreshCw size={17} />

            Try Again
          </button>
        </div>
      ) : folder ? (
        // ==============================================
        // STUDENT QUESTION GALLERY
        // ==============================================

        <QuestionGallery
          key={folder}
          folder={folder}
          rows={files}
        />
      ) : !courses.length ? (
        // ==============================================
        // EMPTY QUESTION BANK
        // ==============================================

        <div
          className={
            card +
            " py-14 text-center"
          }
        >
          <div
            className={
              "mx-auto mb-4 flex h-16 w-16 " +
              "items-center justify-center " +
              "rounded-2xl bg-amber-100 " +
              "text-amber-600 " +
              "dark:bg-amber-950 " +
              "dark:text-amber-300"
            }
          >
            <FolderOpen size={34} />
          </div>

          <h3 className="text-lg font-bold">
            No course folders available yet
          </h3>

          <p
            className={
              muted + " mt-2"
            }
          >
            Previous question papers will
            appear here once uploaded.
          </p>
        </div>
      ) : (
        // ==============================================
        // DYNAMIC COURSE FOLDER GRID
        // ==============================================

        <div
          className={
            "grid grid-cols-2 gap-3 " +
            "sm:grid-cols-3 sm:gap-4 " +
            "lg:grid-cols-4 xl:grid-cols-5"
          }
        >
          {courses.map((course) => (
            <button
              type="button"
              key={course._id}
              onClick={() =>
                navigate(course)
              }
              className={
                card +
                " group text-center " +
                "transition duration-200 " +
                "hover:border-indigo-400 " +
                "hover:shadow-md " +
                "focus-visible:outline-none " +
                "focus-visible:ring-2 " +
                "focus-visible:ring-indigo-500"
              }
            >
              {/* FOLDER ICON */}

              <div className="py-3">
                <Folder
                  size={84}
                  strokeWidth={1}
                  className={
                    "mx-auto fill-amber-300 " +
                    "text-amber-500 drop-shadow-sm " +
                    "transition-transform duration-200 " +
                    "group-hover:scale-110"
                  }
                />
              </div>

              {/* COURSE CODE */}

              <strong
                className={
                  "mt-1 block break-words " +
                  "text-base font-bold " +
                  "group-hover:text-indigo-600 " +
                  "dark:group-hover:text-indigo-300"
                }
              >
                {course.code}
              </strong>

              {/* COURSE NAME */}

              {course.name && (
                <span
                  className={
                    "mt-1 block break-words " +
                    "text-sm text-slate-600 " +
                    "dark:text-slate-300"
                  }
                >
                  {course.name}
                </span>
              )}

              {/* LEVEL AND SEMESTER */}

              {(course.level ||
                course.semester) && (
                <span
                  className={
                    "mt-2 block text-xs " +
                    "text-slate-500 " +
                    "dark:text-slate-400"
                  }
                >
                  {course.level &&
                    "Level " + course.level}

                  {course.level &&
                    course.semester &&
                    " · "}

                  {course.semester &&
                    "Semester " +
                      course.semester}
                </span>
              )}

              {/* QUESTION COUNT */}

              <span
                className={
                  "mt-3 inline-flex " +
                  "items-center gap-1.5 " +
                  "rounded-lg bg-indigo-50 " +
                  "px-3 py-1.5 text-xs " +
                  "font-semibold text-indigo-700 " +
                  "dark:bg-indigo-950 " +
                  "dark:text-indigo-300"
                }
              >
                <FileText size={14} />

                {course.count}

                {course.count === 1
                  ? " File"
                  : " Files"}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}