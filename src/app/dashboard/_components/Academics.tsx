"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  BookOpen,
  Pencil,
  Plus,
  X,
} from "lucide-react";

import { api } from "@/lib/auth-api";

// ==========================================
// TYPES
// ==========================================

type RecordInfo = {
  _id: string;
  updatedAt: string;
  status: string;
};

type Term = RecordInfo & {
  batch: string;
  level: number;
  semester: number;
};

type Course = RecordInfo & Extra & {
  code: string;
  name: string;
  type: string;
  credits: number;
  weeklyHours?: number;
  teachers?: string[];
};

type Action =
  | "New semester"
  | "Edit semester"
  | "Activate"
  | "Archive"
  | "Restore"
  | "Add course"
  | "Edit course"
  | "Publish"
  | "Unpublish";

// ==========================================
// API AND REUSABLE STYLES
// ==========================================

const url =
  "/admin/academics/semesters";

const card =
  "min-w-0 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-[#19223b]";

const tap =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold motion-safe:transition motion-safe:active:scale-95 disabled:opacity-50 ";

const primary =
  tap +
  "bg-indigo-600 text-white hover:bg-indigo-700";

const soft =
  tap +
  "bg-indigo-50 text-indigo-800 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-200 dark:hover:bg-indigo-900";

const danger =
  tap +
  "bg-rose-700 text-white hover:bg-rose-800";

const field =
  "mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 text-base font-normal focus:ring-2 focus:ring-indigo-400 dark:border-slate-600 dark:bg-slate-900";

const muted =
  "text-sm text-slate-600 dark:text-slate-300";

const title =
  "font-display text-xl font-bold";

const alert =
  "rounded-xl bg-rose-100 p-3 text-sm text-rose-900";

const label = (s: Term) =>
  s.batch +
  " · Level " +
  s.level +
  " / Semester " +
  s.semester;

// ==========================================
// STATUS BADGE
// ==========================================

function Badge({
  value,
}: {
  value: string;
}) {
  const color =
    value === "draft"
      ? "bg-amber-100 text-amber-900"
      : value === "archived"
        ? "bg-slate-200 text-slate-800"
        : "bg-emerald-100 text-emerald-900";

  return (
    <span
      className={
        "rounded-full px-3 py-1 text-xs font-bold capitalize " +
        color
      }
    >
      {value}
    </span>
  );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function Academics() {
  const [terms, setTerms] =
    useState<Term[]>([]);

  const [term, choose] =
    useState<Term>();

  const [rows, setRows] =
    useState<Course[]>([]);

  const [loading, load] =
    useState(true);

  const [failure, fail] =
    useState("");

  const [notice, notify] =
    useState("");

  const [query, search] =
    useState("");

  const [filter, setFilter] =
    useState("all");

  const [action, setAction] =
    useState<Action>();

  const [target, setTarget] =
    useState<Course>();

  const [error, warn] =
    useState("");

  const [busy, lock] =
    useState(false);

  const dialog =
    useRef<HTMLDialogElement>(null);

  const [request, reload] =
    useState({
      id: "",
    });

  // ========================================
  // CURRENT SEMESTER
  // ========================================

  const active = terms.find(
    (t) =>
      t.batch === term?.batch &&
      t.status === "active"
  );

  const semesterForm =
    action === "New semester" ||
    action === "Edit semester";

  const courseForm =
    action === "Add course" ||
    action === "Edit course";

  // ========================================
  // SEARCH AND FILTER
  // ========================================

  const visible = rows.filter(
    (course) =>
      (
        filter === "all" ||
        filter === course.status
      ) &&
      [
        course.code,
        course.name,
        course.type,
        ...(course.teachers ?? []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(
          query.trim().toLowerCase()
        )
  );

  const current = rows.filter(
    (course) =>
      course.status !== "archived"
  );

  // ========================================
  // LOAD SEMESTERS AND COURSES
  // ========================================

  useEffect(() => {
    let live = true;

    async function read() {
      const data = await api<Term[]>(
        url,
        undefined,
        true
      );

      if (!live) return;

      const t =
        data.find(
          (s) =>
            s._id === request.id
        ) ??
        data.find(
          (s) =>
            s.status === "active"
        ) ??
        data[0];

      const items = t
        ? await api<Course[]>(
            url +
              "/" +
              t._id +
              "/courses",

            undefined,
            true
          )
        : [];

      if (live) {
        setTerms(data);

        choose(t);

        setRows(items);

        load(false);
      }
    }

    read().catch((e) => {
      if (live) {
        fail(e.message);

        load(false);
      }
    });

    return () => {
      live = false;
    };
  }, [request]);

  // ========================================
  // REFRESH DATA
  // ========================================

  function refresh(
    id: string,
    message = ""
  ) {
    search("");

    setFilter("all");

    fail("");

    notify(message);

    load(true);

    reload({
      id,
    });
  }

  // ========================================
  // MODAL CONTROLS
  // ========================================

  function open(
    a: Action,
    c?: Course
  ) {
    setTarget(c);

    setAction(a);

    warn("");

    notify("");
  }

  useEffect(() => {
    if (!action) return;

    dialog.current?.showModal();

    const old =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    return () => {
      document.body.style.overflow =
        old;
    };
  }, [action]);

  // ========================================
  // SAVE AND UPDATE
  // ========================================

  async function save(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (!action || busy) {
      return;
    }

    const data = new FormData(
      e.currentTarget
    );

    const get = (k: string) =>
      String(
        data.get(k) ?? ""
      ).trim();

    lock(true);

    warn("");

    try {
      const path =
        url + "/" + term?._id;

      const list =
        path + "/courses";

      // ====================================
      // CREATE OR EDIT SEMESTER
      // ====================================

      if (semesterForm) {
        const b = {
          batch: get("batch"),

          level: +get("level"),

          semester:
            +get("semester"),
        };

        const saved =
          action === "New semester"
            ? await api<Term>(
                url,
                b,
                true
              )
            : await api<Term>(
                path,
                {
                  ...b,

                  updatedAt:
                    term?.updatedAt,
                },
                true,
                "PATCH"
              );

        refresh(
          saved._id,
          "Semester saved."
        );
      }

      // ====================================
      // COURSE MANAGEMENT
      // ====================================

      else if (
        courseForm || target
      ) {
        const changes = courseForm
          ? {
              code: get("code"),

              name: get("name"),

              credits:
                +get("credits"),

              type: get("type"),

              ...readDetails(data),
            }
          : {
              status:
                action === "Publish"
                  ? "published"
                  : action === "Archive"
                    ? "archived"
                    : "draft",
            };

        const saved = target
          ? await api<Course>(
              list +
                "/" +
                target._id,
              {
                ...changes,

                updatedAt:
                  target.updatedAt,
              },
              true,
              "PATCH"
            )
          : await api<Course>(
              list,
              changes,
              true
            );

        setRows((old) =>
          [
            ...old.filter(
              (c) =>
                c._id !== saved._id
            ),

            saved,
          ].sort((a, b) =>
            a.code.localeCompare(
              b.code
            )
          )
        );

        search("");

        setFilter("all");

        notify(
          saved.code +
            " saved · " +
            saved.status
        );
      }

      // ====================================
      // SEMESTER STATUS MANAGEMENT
      // ====================================

      else if (term) {
        const status =
          action === "Activate"
            ? "active"
            : action === "Archive"
              ? "archived"
              : "draft";

        await api(
          path,
          {
            status,

            updatedAt:
              term.updatedAt,
          },
          true,
          "PATCH"
        );

        refresh(
          term._id,
          "Semester is now " +
            status +
            "."
        );
      }

      dialog.current?.close();
    } catch (err) {
      warn(
        err instanceof Error
          ? err.message
          : "Save failed."
      );
    } finally {
      lock(false);
    }
  }

  // ========================================
  // PAGE UI
  // ========================================

  return (
    <section className="space-y-5 wrap-anywhere motion-safe:animate-intro">
      {/* Header */}

      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={title}>
          Semesters & courses
        </h1>

        <div className="flex flex-wrap gap-2">
          <button
            className={soft}
            disabled={loading}
            onClick={() =>
              refresh(request.id)
            }
          >
            Refresh
          </button>

          <button
            className={primary}
            disabled={
              loading || !!failure
            }
            onClick={() =>
              open("New semester")
            }
          >
            <Plus size={17} />

            New semester
          </button>
        </div>
      </header>

      {/* Success Message */}

      {notice && (
        <p
          role="status"
          className="rounded-xl bg-emerald-100 p-3 text-emerald-900"
        >
          {notice}
        </p>
      )}

      {/* Loading and Error */}

      {loading ? (
        <div
          role="status"
          className={
            card +
            " h-40 motion-safe:animate-pulse"
          }
        >
          Loading semesters…
        </div>
      ) : failure ? (
        <p
          role="alert"
          className={alert}
        >
          {failure} Select Refresh to
          retry.
        </p>
      ) : !term ? (
        <p className={card}>
          Create your first semester
          to add courses.
        </p>
      ) : (
        <>
          {/* Semester Management */}

          <div
            className={
              card + " space-y-4"
            }
          >
            <label className="block font-semibold">
              Semester · {terms.length} total

              <select
                className={field}
                value={term._id}
                onChange={(e) =>
                  refresh(e.target.value)
                }
              >
                {terms.map((t) => (
                  <option
                    key={t._id}
                    value={t._id}
                  >
                    {label(t)} · {t.status}
                  </option>
                ))}
              </select>
            </label>

            {/* Semester Actions */}

            <div className="flex flex-wrap items-center gap-2">
              <div className="mr-auto">
                <Badge
                  value={term.status}
                />
              </div>

              {term.status ===
                "draft" && (
                <>
                  <button
                    className={soft}
                    onClick={() =>
                      open("Edit semester")
                    }
                  >
                    Edit semester
                  </button>

                  <button
                    className={primary}
                    disabled={!!active}
                    onClick={() =>
                      open("Activate")
                    }
                  >
                    Activate
                  </button>
                </>
              )}

              {term.status ===
              "archived" ? (
                <button
                  className={soft}
                  onClick={() =>
                    open("Restore")
                  }
                >
                  Restore semester
                </button>
              ) : (
                <button
                  className={
                    tap +
                    "text-rose-700 dark:text-rose-300"
                  }
                  onClick={() =>
                    open("Archive")
                  }
                >
                  Archive semester
                </button>
              )}
            </div>

            {term.status === "draft" &&
              active && (
                <p className={muted}>
                  Archive {label(active)} before
                  activating this semester.
                </p>
              )}

            {/* Dynamic Statistics */}

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.entries({
                Courses:
                  current.length,

                Credits: +current
                  .reduce(
                    (n, c) =>
                      n + c.credits,
                    0
                  )
                  .toFixed(3),

                Published:
                  current.filter(
                    (c) =>
                      c.status ===
                      "published"
                  ).length,

                Drafts:
                  current.filter(
                    (c) =>
                      c.status ===
                      "draft"
                  ).length,
              }).map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900"
                >
                  <span className={muted}>
                    {k}
                  </span>

                  <p className={title}>
                    {v}
                  </p>
                </div>
              ))}
            </div>

            {rows.length >
              current.length && (
              <p className={muted}>
                Excluded from totals ·{" "}
                {rows.length -
                  current.length}{" "}
                archived
              </p>
            )}
          </div>

          {/* Courses Header */}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className={title}>
              Courses ({visible.length})
            </h2>

            {term.status !==
              "archived" && (
              <button
                className={primary}
                onClick={() =>
                  open("Add course")
                }
              >
                <Plus size={17} />

                Add course
              </button>
            )}
          </div>

          {/* Search and Filter */}

          <div className="grid gap-2 sm:grid-cols-[1fr_10rem]">
            <input
              className={field}
              type="search"
              aria-label="Search courses"
              placeholder="Code, course or teacher"
              value={query}
              onChange={(e) =>
                search(e.target.value)
              }
            />

            <select
              className={field}
              aria-label="Course status"
              value={filter}
              onChange={(e) =>
                setFilter(e.target.value)
              }
            >
              <option value="all">
                All statuses
              </option>

              <option value="published">
                Published
              </option>

              <option value="draft">
                Draft
              </option>

              <option value="archived">
                Archived
              </option>
            </select>
          </div>

          {/* Empty State */}

          {!visible.length && (
            <p className={card}>
              {rows.length
                ? "No matching courses."
                : "No courses yet."}
            </p>
          )}

          {/* Course Cards */}

          <CourseGrid className="items-start grid gap-3 md:grid-cols-2">
            {visible.map((c) => (
              <article
                key={c._id}
                className={
                  card +
                  " flex flex-col gap-3 motion-safe:transition motion-safe:hover:-translate-y-0.5 hover:shadow-md"
                }
              >
                {/* Card Header */}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300">
                    <BookOpen size={18} />

                    {c.code}
                  </strong>

                  <Badge
                    value={c.status}
                  />
                </div>

                {/* Course Information */}

                <h3 className="font-bold">
                  {c.name}
                </h3>

                <p className={muted}>
                  {c.type} · {c.credits} credits

                  {c.weeklyHours != null &&
                    " · " +
                      c.weeklyHours +
                      " h/week"}
                </p>

                <CourseDetails course={c} />
        <Folders
          course={c}
          sid={term._id}
          locked={
            term.status === "archived" ||
            c.status === "archived"
          }
          saved={(value) =>
            setRows((old) =>
              old.map((row) =>
                row._id === value._id
                  ? value
                  : row
              )
            )
          }
        />

                {/* Course Actions */}

                {term.status !==
                  "archived" && (
                  <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-200 pt-3 dark:border-slate-700">
                    {c.status ===
                    "archived" ? (
                      <button
                        className={soft}
                        onClick={() =>
                          open(
                            "Restore",
                            c
                          )
                        }
                      >
                        Restore
                      </button>
                    ) : (
                      <>
                        <button
                          className={soft}
                          onClick={() =>
                            open(
                              "Edit course",
                              c
                            )
                          }
                        >
                          <Pencil size={15} />

                          Edit
                        </button>

                        {c.status ===
                        "draft" ? (
                          <button
                            className={primary}
                            onClick={() =>
                              open(
                                "Publish",
                                c
                              )
                            }
                          >
                            Publish
                          </button>
                        ) : (
                          <button
                            className={soft}
                            onClick={() =>
                              open(
                                "Unpublish",
                                c
                              )
                            }
                          >
                            Unpublish
                          </button>
                        )}

                        <button
                          className={
                            tap +
                            "text-rose-700 dark:text-rose-300"
                          }
                          onClick={() =>
                            open(
                              "Archive",
                              c
                            )
                          }
                        >
                          Archive
                        </button>
                      </>
                    )}
                  </div>
                )}
              </article>
            ))}
          </CourseGrid>
        </>
      )}

      {/* ================================== */}
      {/* RESPONSIVE MODAL */}
      {/* ================================== */}

      <dialog
        ref={dialog}
        aria-labelledby="academic-title"
        onCancel={(e) => {
          if (busy) {
            e.preventDefault();
          }
        }}
        onClose={() =>
          setAction(undefined)
        }
        className="fixed inset-0 m-auto w-[94vw] max-w-xl overflow-hidden rounded-2xl bg-white text-slate-900 shadow-xl backdrop:bg-slate-950/60 dark:bg-[#19223b] dark:text-white"
      >
        {action && (
          <form
            onSubmit={save}
            className="flex max-h-[88dvh] flex-col text-sm font-semibold motion-safe:animate-intro"
          >
            {/* Fixed Modal Header */}

            <div className="flex shrink-0 items-center justify-between gap-2 px-4 py-3">
              <h2
                id="academic-title"
                className={title}
              >
                {action}
              </h2>

              <button
                type="button"
                disabled={busy}
                aria-label="Close"
                className={soft}
                onClick={() =>
                  dialog.current?.close()
                }
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable Modal Content */}

            <div className="grid min-h-0 gap-3 overflow-y-auto overscroll-contain px-4 py-2 wrap-anywhere sm:grid-cols-2">
              {semesterForm ? (
                <>
                  {/* Semester Form */}

                  <label className="sm:col-span-2">
                    Batch

                    <input
                      className={field}
                      required
                      name="batch"
                      maxLength={50}
                      pattern="[A-Za-z0-9]+( [A-Za-z0-9]+)*"
                      defaultValue={
                        term?.batch ??
                        "CSE 24"
                      }
                    />
                  </label>

                  <label>
                    Level

                    <input
                      className={field}
                      required
                      name="level"
                      type="number"
                      min="1"
                      defaultValue={
                        term?.level
                      }
                    />
                  </label>

                  <label>
                    Semester number

                    <input
                      className={field}
                      required
                      name="semester"
                      type="number"
                      min="1"
                      defaultValue={
                        action ===
                        "Edit semester"
                          ? term?.semester
                          : undefined
                      }
                    />
                  </label>
                </>
              ) : (
                <>
                  {term && (
                    <p
                      className={
                        muted +
                        " sm:col-span-2"
                      }
                    >
                      {label(term)}
                    </p>
                  )}

                  {/* Add and Edit Course */}

                  {courseForm ? (
                    <>
                      <label>
                        Course code

                        <input
                          className={field}
                          name="code"
                          required
                          maxLength={30}
                          defaultValue={
                            target?.code
                          }
                          placeholder="CSE 303"
                          pattern="[A-Za-z]+ [0-9]+[A-Za-z]?"
                        />
                      </label>

                      <label>
                        Course type

                        <select
                          className={field}
                          name="type"
                          defaultValue={
                            target?.type
                          }
                        >
                          <option>
                            Theory
                          </option>

                          <option>
                            Sessional
                          </option>
                        </select>
                      </label>

                      <label className="sm:col-span-2">
                        Course name

                        <input
                          className={field}
                          required
                          name="name"
                          maxLength={180}
                          pattern=".*\S.*"
                          defaultValue={
                            target?.name
                          }
                        />
                      </label>

                      <label>
                        Credits

                        <input
                          className={field}
                          required
                          name="credits"
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          defaultValue={
                            target?.credits
                          }
                        />
                      </label>

                      <DetailFields course={target} term={term} />
                    </>
                  ) : (
                    <>
                      {/* Confirmation Modal */}

                      <div className="space-y-2 sm:col-span-2">
                        <p>
                          {action}{" "}

                          {target
                            ? target.code +
                              " · " +
                              target.name
                            : "this semester"}
                          ?
                        </p>

                        {action ===
                          "Archive" && (
                          <p className={muted}>
                            {target
                              ? "The course will be locked and excluded from totals."
                              : "All courses will be locked until the semester is restored."}
                          </p>
                        )}

                        {(
                          action === "Restore" ||
                          action === "Unpublish"
                        ) && (
                          <p className={muted}>
                            The new status
                            will be Draft.
                          </p>
                        )}
                      </div>
                    </>
                  )}
                </>
              )}
            </div>

            {/* Fixed Modal Footer */}

            <div className="shrink-0 space-y-2 p-4">
              {error && (
                <p
                  role="alert"
                  className={alert}
                >
                  {error}
                </p>
              )}

              <button
                className={
                  (
                    action === "Archive"
                      ? danger
                      : primary
                  ) + " w-full"
                }
                disabled={busy}
              >
                {busy
                  ? "Saving…"
                  : action.startsWith("Edit")
                    ? "Save changes"
                    : semesterForm ||
                        courseForm
                      ? "Save draft"
                      : "Confirm " +
                        action.toLowerCase()}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </section>
  );
}
import { DetailFields, CourseDetails, readDetails, type Extra } from "./CourseDetails";

import { Folders } from "./Folders";

// StudyMate 06.13

import CourseGrid from "./CourseGrid";
