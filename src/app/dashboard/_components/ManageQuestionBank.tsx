"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ArrowLeft,
  Folder,
  FolderPlus,
  Pencil,
  Trash2,
  Upload,
  RefreshCw,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  X,
  BookOpen,
  FileText,
} from "lucide-react";

import QuestionGallery, {
  bank,
  btn,
  card,
  primary,
  reason,
  type Paper,
} from "./QuestionGallery";

// ======================================================
// TYPES
// ======================================================

type Course = {
  _id: string;

  code: string;

  name: string;

  level: string;

  semester: string;

  count: number;

  version: number;
};

type Action = {
  course?: Course;

  paper?: Paper;

  remove?: boolean;
};

type Job = {
  file: File;

  state:
    | "Waiting"
    | "Uploading"
    | "Done"
    | "Failed";

  error?: string;
};

// ======================================================
// STYLES
// ======================================================

const input =
  "mt-2 block w-full rounded-xl " +
  "border border-slate-300 " +
  "bg-transparent p-3 text-sm " +
  "font-normal outline-none transition " +
  "focus:border-indigo-500 " +
  "focus:ring-2 focus:ring-indigo-500/20 " +
  "dark:border-slate-600 " +
  "dark:bg-slate-900";

const muted =
  "text-sm text-slate-500 " +
  "dark:text-slate-400";

const label =
  "block text-sm font-semibold";

// ======================================================
// MAIN ADMIN QUESTION BANK
// ======================================================

export default function ManageQuestionBank() {
  const [courses, setCourses] =
    useState<Course[]>([]);

  const [folder, choose] =
    useState<Course>();

  const [rows, setRows] =
    useState<Paper[]>([]);

  const [tick, refresh] =
    useState(0);

  const [loading, load] =
    useState(true);

  const [busy, lock] =
    useState(false);

  const [error, fail] =
    useState("");

  const [action, ask] =
    useState<Action>();

  const [jobs, queue] =
    useState<Job[]>([]);

  const modal =
    useRef<HTMLDialogElement>(null);

  const path = folder
    ? "/" + folder._id + "/files"
    : "";

  // ====================================================
  // LOAD COURSE FOLDERS OR QUESTIONS
  // ====================================================

  useEffect(() => {
    const controller =
      new AbortController();

    load(true);

    fail("");

    bank(
      path,

      "GET",

      undefined,

      controller.signal,
    )
      .then((response) =>
        response.json(),
      )

      .then((data) => {
        if (
          controller.signal.aborted
        ) {
          return;
        }

        // ==============================================
        // LOAD QUESTION FILES
        // ==============================================

        if (path) {
          setRows(data.rows);

          choose((old) =>
            old && {
              ...old,

              code: data.code,

              version:
                data.version,
            },
          );
        } else {
          // ============================================
          // LOAD COURSE FOLDERS
          // ============================================

          setCourses(data.rows);
        }
      })

      .catch((error) => {
        if (
          !controller.signal.aborted
        ) {
          fail(reason(error));
        }
      })

      .finally(() => {
        if (
          !controller.signal.aborted
        ) {
          load(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [path, tick]);

  // ====================================================
  // CUSTOM MODAL MANAGEMENT
  // ====================================================

  useEffect(() => {
    if (action) {
      modal.current?.showModal();
    } else {
      modal.current?.close();
    }
  }, [action]);

  // ====================================================
  // FOLDER NAVIGATION
  // ====================================================

  function navigate(
    course?: Course,
  ) {
    if (busy) {
      return;
    }

    setRows([]);

    queue([]);

    fail("");

    load(true);

    choose(course);
  }

  // ====================================================
  // OPEN OR CLOSE MODAL
  // ====================================================

  function dialog(
    next?: Action,
  ) {
    if (!busy) {
      fail("");

      ask(next);
    }
  }

  // ====================================================
  // CREATE, RENAME AND DELETE
  // ====================================================

  async function save(
    form: HTMLFormElement,
  ) {
    if (!action || busy) {
      return;
    }

    const {
      course,
      paper,
      remove,
    } = action;

    const data =
      new FormData(form);

    lock(true);

    fail("");

    try {
      // =================================================
      // QUESTION RENAME OR DELETE
      // =================================================

      if (paper) {
        await bank(
          path + "/" + paper.id,

          remove
            ? "DELETE"
            : "PATCH",

          remove
            ? undefined
            : {
                name:
                  data.get("name"),
              },
        );
      } else if (
        course &&
        remove
      ) {
        // ===============================================
        // DELETE COURSE FOLDER
        // ===============================================

        await bank(
          "/" +
            course._id +
            "?version=" +
            course.version,

          "DELETE",
        );
      } else {
        // ===============================================
        // CREATE OR EDIT COURSE FOLDER
        // ===============================================

        await bank(
          "",

          "POST",

          {
            id: course?._id,

            version:
              course?.version,

            code:
              data.get("code"),

            name:
              data.get("name"),

            level:
              data.get("level"),

            semester:
              data.get("semester"),
          },
        );
      }

      // =================================================
      // REFRESH CURRENT PAGE
      // =================================================

      ask(undefined);

      refresh(
        (value) => value + 1,
      );
    } catch (error) {
      fail(reason(error));
    } finally {
      lock(false);
    }
  }

  // ====================================================
  // MULTIPLE QUESTION UPLOAD
  // ====================================================

  async function upload(
    list: Job[],
  ) {
    if (
      !folder ||
      busy ||
      !list.length
    ) {
      return;
    }

    lock(true);

    fail("");

    const next = list.map(
      (job) => ({
        ...job,
      }),
    );

    try {
      // =================================================
      // PROCESS FILES INDIVIDUALLY
      // =================================================

      for (const job of next) {
        if (
          job.state === "Done"
        ) {
          continue;
        }

        job.state =
          "Uploading";

        job.error = "";

        queue(
          next.map((item) => ({
            ...item,
          })),
        );

        try {
          const file = job.file;

          // ============================================
          // CLIENT SIDE FILE VALIDATION
          // ============================================

          if (
            !/\.(pdf|png|jpe?g|webp)$/i.test(
              file.name,
            ) ||

            !file.size ||

            file.size > 10485760
          ) {
            throw new Error(
              "Use PDF, JPG, PNG or WEBP up to 10 MB.",
            );
          }

          // ============================================
          // UPLOAD ORIGINAL QUESTION
          // ============================================

          await bank(
            path +
              "?name=" +
              encodeURIComponent(
                file.name,
              ),

            "POST",

            file,
          );

          job.state = "Done";
        } catch (error) {
          // ============================================
          // INDIVIDUAL UPLOAD FAILURE
          // ============================================

          job.state = "Failed";

          job.error =
            reason(error);
        }

        queue(
          next.map((item) => ({
            ...item,
          })),
        );
      }
    } finally {
      lock(false);

      refresh(
        (value) => value + 1,
      );
    }
  }

  // ====================================================
  // COMPUTED VALUES
  // ====================================================

  const title =
    action?.remove
      ? "Delete"
      : action?.paper
        ? "Rename"
        : action?.course
          ? "Edit Folder"
          : "Create Folder";

  const disabled =
    busy || loading;

  const completed =
    jobs.filter(
      (job) => job.state === "Done",
    ).length;

  const failed =
    jobs.filter(
      (job) => job.state === "Failed",
    ).length;

  const progress = jobs.length
    ? Math.round(
        (completed / jobs.length) *
          100,
      )
    : 0;

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <section className="space-y-5 pb-20">
      {/* ============================================== */}
      {/* QUESTION BANK HEADER */}
      {/* ============================================== */}

      <header
        className={
          card +
          " flex flex-wrap items-center " +
          "justify-between gap-4 sm:p-5"
        }
      >
        <div>
          {/* BACK TO FOLDERS */}

          {folder && (
            <button
              type="button"
              className={
                "mb-3 flex items-center " +
                "gap-2 text-sm font-semibold " +
                "text-indigo-600 " +
                "hover:underline " +
                "dark:text-indigo-300"
              }
              disabled={busy}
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
                <Folder size={25} />
              ) : (
                <BookOpen size={25} />
              )}
            </div>

            <div>
              <h2 className="text-xl font-bold">
                {folder?.code ||
                  "Question Bank"}
              </h2>

              <p
                className={
                  muted + " mt-1"
                }
              >
                {folder
                  ? "PDF, JPG, PNG or WEBP · 10 MB per file"
                  : "Choose a course folder to manage questions."}
              </p>
            </div>
          </div>
        </div>

        {/* HEADER ACTIONS */}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className={btn}
            disabled={disabled}
            onClick={() =>
              refresh(
                (value) => value + 1,
              )
            }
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

          {/* MULTIPLE FILE SELECT */}

          {folder ? (
            <label
              className={
                primary +
                " cursor-pointer " +
                "focus-within:ring-2 " +
                "focus-within:ring-indigo-500"
              }
            >
              <Upload size={18} />

              Upload Questions

              <input
                type="file"
                multiple
                className="sr-only"
                disabled={disabled}
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                onChange={(event) => {
                  const files =
                    Array.from(
                      event.currentTarget.files ??
                        [],
                    );

                  event.currentTarget.value =
                    "";

                  void upload(
                    files.map(
                      (file) => ({
                        file,

                        state:
                          "Waiting" as const,
                      }),
                    ),
                  );
                }}
              />
            </label>
          ) : (
            // ==========================================
            // CREATE FOLDER BUTTON
            // ==========================================

            <button
              type="button"
              className={primary}
              disabled={disabled}
              onClick={() =>
                dialog({})
              }
            >
              <FolderPlus size={18} />

              Create Folder
            </button>
          )}
        </div>
      </header>

      {/* ============================================== */}
      {/* UPLOAD PROGRESS */}
      {/* ============================================== */}

      {!!jobs.length && (
        <div
          className={
            card + " space-y-4"
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-bold">
              {busy
                ? "Uploading Questions"
                : "Upload Results"}
            </h3>

            <span
              role="status"
              className="text-sm font-semibold text-indigo-600 dark:text-indigo-300"
            >
              {completed} / {jobs.length} uploaded
            </span>
          </div>

          {/* PROGRESS BAR */}

          <div
            role="progressbar"
            aria-label="Successful uploads"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className={
              "h-2.5 overflow-hidden " +
              "rounded-full bg-slate-200 " +
              "dark:bg-slate-700"
            }
          >
            <div
              className={
                "h-full rounded-full " +
                "bg-indigo-600 transition-all"
              }
              style={{
                width: progress + "%",
              }}
            />
          </div>

          {/* INDIVIDUAL FILE STATUS */}

          <ul className="max-h-60 space-y-3 overflow-auto">
            {jobs.map(
              (job, index) => (
                <li
                  key={index}
                  className={
                    "flex items-start gap-3 " +
                    "rounded-xl bg-slate-50 " +
                    "p-3 text-sm " +
                    "dark:bg-slate-800"
                  }
                >
                  {job.state === "Done" ? (
                    <CheckCircle2
                      size={18}
                      className="shrink-0 text-emerald-500"
                    />
                  ) : job.state === "Failed" ? (
                    <AlertCircle
                      size={18}
                      className="shrink-0 text-red-500"
                    />
                  ) : job.state === "Uploading" ? (
                    <LoaderCircle
                      size={18}
                      className="shrink-0 animate-spin text-indigo-500"
                    />
                  ) : (
                    <FileText
                      size={18}
                      className="shrink-0 text-slate-400"
                    />
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="break-all font-medium">
                      {job.file.name}
                    </p>

                    {job.error && (
                      <p className="mt-1 break-words text-xs text-red-500">
                        {job.error}
                      </p>
                    )}
                  </div>

                  <span
                    className={
                      "shrink-0 text-xs font-semibold " +
                      (
                        job.state === "Done"
                          ? "text-emerald-600"
                          : job.state === "Failed"
                            ? "text-red-500"
                            : "text-indigo-500"
                      )
                    }
                  >
                    {job.state}
                  </span>
                </li>
              ),
            )}
          </ul>

          {/* RETRY FAILED UPLOADS */}

          {!busy && (
            <div className="flex flex-wrap gap-3">
              {failed > 0 && (
                <button
                  type="button"
                  className={btn}
                  disabled={loading}
                  onClick={() =>
                    upload(jobs)
                  }
                >
                  <RefreshCw size={17} />

                  Retry Failed ({failed})
                </button>
              )}

              <button
                type="button"
                className={btn}
                onClick={() =>
                  queue([])
                }
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}

      {/* ============================================== */}
      {/* ERROR MESSAGE */}
      {/* ============================================== */}

      {error && !action && (
        <div
          role="alert"
          className={
            "flex items-center gap-3 " +
            "rounded-xl border border-red-200 " +
            "bg-red-50 p-4 text-sm " +
            "text-red-700 dark:border-red-900 " +
            "dark:bg-red-950/50 " +
            "dark:text-red-300"
          }
        >
          <AlertCircle
            size={20}
            className="shrink-0"
          />

          {error}
        </div>
      )}

      {/* ============================================== */}
      {/* DOCUMENT OR FOLDER COUNT */}
      {/* ============================================== */}

      {!loading &&
        !error && (
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold">
              {folder
                ? "Question Files"
                : "Course Folders"}
            </h3>

            <span className={muted}>
              {folder
                ? rows.length + " files"
                : courses.length + " folders"}
            </span>
          </div>
        )}

      {/* ============================================== */}
      {/* LOADING STATE */}
      {/* ============================================== */}

      {loading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map(
            (item) => (
              <div
                key={item}
                className={card}
              >
                <div className="animate-pulse space-y-4">
                  <div className="mx-auto h-20 w-24 rounded-xl bg-slate-200 dark:bg-slate-700" />

                  <div className="mx-auto h-5 w-24 rounded-lg bg-slate-200 dark:bg-slate-700" />

                  <div className="mx-auto h-4 w-16 rounded-lg bg-slate-200 dark:bg-slate-700" />
                </div>
              </div>
            ),
          )}
        </div>
      ) : error && !action ? null : folder ? (
        // ==============================================
        // QUESTION FILE GALLERY
        // ==============================================

        <QuestionGallery
          folder={folder._id}
          rows={rows}
          disabled={busy}
          edit={(paper, remove) =>
            dialog({
              paper,
              remove,
            })
          }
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
          <FolderPlus
            size={54}
            className="mx-auto mb-4 text-indigo-500"
          />

          <h3 className="text-lg font-bold">
            No course folders yet
          </h3>

          <p
            className={
              muted + " mt-2"
            }
          >
            Create your first course folder
            to upload previous questions.
          </p>

          <button
            type="button"
            className={primary + " mt-5"}
            onClick={() =>
              dialog({})
            }
          >
            <FolderPlus size={18} />

            Create First Folder
          </button>
        </div>
      ) : (
        // ==============================================
        // COURSE FOLDER GRID
        // ==============================================

        <div
          className={
            "grid grid-cols-2 gap-3 " +
            "sm:grid-cols-3 sm:gap-4 " +
            "lg:grid-cols-4 xl:grid-cols-5"
          }
        >
          {courses.map((course) => (
            <article
              key={course._id}
              className={
                card +
                " flex flex-col gap-3 " +
                "text-center transition " +
                "hover:border-indigo-300 " +
                "hover:shadow-md"
              }
            >
              {/* FOLDER ICON AND INFORMATION */}

              <button
                type="button"
                className={
                  "group flex-1 rounded-xl " +
                  "px-1 py-3 outline-none " +
                  "focus-visible:ring-2 " +
                  "focus-visible:ring-indigo-500"
                }
                onClick={() =>
                  navigate(course)
                }
              >
                <Folder
                  size={84}
                  strokeWidth={1}
                  className={
                    "mx-auto fill-amber-300 " +
                    "text-amber-500 " +
                    "drop-shadow-sm transition-transform " +
                    "duration-200 group-hover:scale-110"
                  }
                />

                <strong className="mt-2 block break-words text-base">
                  {course.code}
                </strong>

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

                {(course.level ||
                  course.semester) && (
                  <span
                    className={
                      "mt-1 block text-xs " +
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

                <span
                  className={
                    "mt-3 inline-flex rounded-lg " +
                    "bg-indigo-50 px-3 py-1 " +
                    "text-xs font-semibold " +
                    "text-indigo-600 " +
                    "dark:bg-indigo-950 " +
                    "dark:text-indigo-300"
                  }
                >
                  {course.count}

                  {course.count === 1
                    ? " File"
                    : " Files"}
                </span>
              </button>

              {/* FOLDER MANAGEMENT */}

              <div
                className={
                  "flex flex-wrap justify-center " +
                  "gap-2 border-t border-slate-200 " +
                  "pt-3 dark:border-slate-700"
                }
              >
                <button
                  type="button"
                  title="Edit Folder"
                  aria-label={
                    "Edit " + course.code
                  }
                  className={btn}
                  onClick={() =>
                    dialog({
                      course,
                    })
                  }
                >
                  <Pencil size={16} />
                </button>

                <button
                  type="button"
                  title="Delete Folder"
                  aria-label={
                    "Delete " + course.code
                  }
                  className={btn}
                  onClick={() =>
                    dialog({
                      course,

                      remove: true,
                    })
                  }
                >
                  <Trash2
                    size={16}
                    className="text-red-500"
                  />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* ============================================== */}
      {/* CUSTOM MANAGEMENT MODAL */}
      {/* ============================================== */}

      <dialog
        ref={modal}
        aria-labelledby="bank-title"
        onCancel={(event) => {
          event.preventDefault();

          dialog();
        }}
        className={
          "m-auto max-h-[90dvh] w-11/12 " +
          "max-w-md overflow-y-auto " +
          "rounded-3xl border-0 bg-white " +
          "p-6 text-slate-900 shadow-2xl " +
          "backdrop:bg-slate-950/50 " +
          "backdrop:backdrop-blur-sm " +
          "dark:bg-[#19223b] dark:text-white"
        }
      >
        {action && (
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();

              void save(
                event.currentTarget,
              );
            }}
          >
            {/* MODAL ICON */}

            <div className="flex items-start justify-between">
              <div
                className={
                  "flex h-14 w-14 items-center " +
                  "justify-center rounded-2xl " +
                  (
                    action.remove
                      ? "bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-300"
                      : "bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"
                  )
                }
              >
                {action.remove ? (
                  <Trash2 size={26} />
                ) : action.course ||
                  action.paper ? (
                  <Pencil size={25} />
                ) : (
                  <FolderPlus size={28} />
                )}
              </div>

              <button
                type="button"
                aria-label="Close"
                disabled={busy}
                onClick={() =>
                  dialog()
                }
                className={
                  "rounded-lg p-2 " +
                  "text-slate-500 " +
                  "hover:bg-slate-100 " +
                  "dark:hover:bg-slate-800"
                }
              >
                <X size={22} />
              </button>
            </div>

            <h2
              id="bank-title"
              className="text-xl font-bold"
            >
              {title}
            </h2>

            {/* DELETE CONFIRMATION */}

            {action.remove ? (
              <div className="space-y-4">
                <div
                  className={
                    "rounded-xl bg-slate-50 " +
                    "p-4 dark:bg-slate-800"
                  }
                >
                  <p className="break-all font-semibold">
                    {action.paper
                      ? action.paper.name
                      : action.course?.code}
                  </p>
                </div>

                <p
                  className={
                    muted + " leading-6"
                  }
                >
                  {action.paper
                    ? "This question will be removed from StudyMate."
                    : "This folder and all its questions will be removed from StudyMate."}

                  {" "}

                  The original files will
                  remain in Google Drive.
                </p>
              </div>
            ) : action.paper ? (
              // ========================================
              // QUESTION RENAME
              // ========================================

              <label className={label}>
                Question Name

                <input
                  required
                  maxLength={140}
                  name="name"
                  className={input}
                  defaultValue={
                    action.paper.name.replace(
                      /\.[^.]+$/,
                      "",
                    )
                  }
                />
              </label>
            ) : (
              // ========================================
              // CREATE OR EDIT FOLDER
              // ========================================

              <>
                <label className={label}>
                  Course Code *

                  <input
                    name="code"
                    required
                    maxLength={40}
                    className={input}
                    placeholder="CSE 259"
                    defaultValue={
                      action.course?.code
                    }
                  />
                </label>

                <label className={label}>
                  Course Name (Optional)

                  <input
                    name="name"
                    maxLength={140}
                    className={input}
                    placeholder="Computer Architecture"
                    defaultValue={
                      action.course?.name
                    }
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className={label}>
                    Level (Optional)

                    <input
                      name="level"
                      maxLength={140}
                      placeholder="2"
                      className={input}
                      defaultValue={
                        action.course?.level
                      }
                    />
                  </label>

                  <label className={label}>
                    Semester (Optional)

                    <input
                      name="semester"
                      maxLength={140}
                      placeholder="II"
                      className={input}
                      defaultValue={
                        action.course?.semester
                      }
                    />
                  </label>
                </div>
              </>
            )}

            {/* MODAL ERROR */}

            {error && (
              <p
                role="alert"
                className={
                  "rounded-xl bg-red-50 p-3 " +
                  "text-sm text-red-600 " +
                  "dark:bg-red-950 " +
                  "dark:text-red-300"
                }
              >
                {error}
              </p>
            )}

            {/* MODAL FOOTER */}

            <div
              className={
                "flex flex-wrap justify-end " +
                "gap-3 border-t border-slate-200 " +
                "pt-5 dark:border-slate-700"
              }
            >
              <button
                type="button"
                className={btn}
                disabled={busy}
                onClick={() =>
                  dialog()
                }
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={busy}
                className={
                  action.remove
                    ? (
                        "inline-flex min-h-11 " +
                        "items-center gap-2 " +
                        "rounded-xl bg-red-600 " +
                        "px-5 py-2.5 text-sm " +
                        "font-semibold text-white " +
                        "hover:bg-red-700 " +
                        "disabled:opacity-50"
                      )
                    : primary
                }
              >
                {busy ? (
                  <>
                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />

                    Saving…
                  </>
                ) : (
                  title
                )}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </section>
  );
}