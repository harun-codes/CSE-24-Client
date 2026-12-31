"use client";

import {
  useState,
} from "react";

import {
  Folder,
} from "lucide-react";

import {
  api,
} from "@/lib/auth-api";

import {
  CourseDetails,
  type Extra,
} from "./CourseDetails";

// ==========================================
// TYPES
// ==========================================

type Item = {
  id: string;
  name: string;
  archived: boolean;
};

type WithFolders = {
  folders?: Item[];
};

// ==========================================
// STYLES
// ==========================================

const btn =
  "min-h-11 rounded-xl bg-indigo-50 px-3 text-sm font-semibold text-indigo-800 motion-safe:transition hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-200 disabled:opacity-50";

const field =
  "min-h-11 min-w-0 w-full rounded-xl border border-slate-300 bg-white px-3 text-base dark:bg-slate-900 dark:border-slate-600";

// ==========================================
// ADMIN FOLDER MANAGEMENT
// ==========================================

export function Folders<
  T extends WithFolders & {
    _id: string;
    updatedAt: string;
  }
>({
  course,
  sid,
  locked,
  saved,
}: {
  course: T;

  sid: string;

  locked: boolean;

  saved: (value: T) => void;
}) {
  const [edit, set] =
    useState<{
      op: string;
      item?: Item;
    }>();

  const [busy, lock] =
    useState(false);

  const [error, warn] =
    useState("");

  const list =
    course.folders ?? [];

  function start(
    op: string,
    item?: Item
  ) {
    warn("");

    set({
      op,
      item,
    });
  }

  return (
    <details className="rounded-xl border border-slate-300 px-3 text-sm dark:border-slate-600">
      {/* Folder Header */}

      <summary className="cursor-pointer py-3 font-bold">
        Folders (
        {
          list.filter(
            (f) => !f.archived
          ).length
        }
        )
      </summary>

      <div className="space-y-3 pb-3">
        {/* Empty State */}

        {!list.length && (
          <p>
            No folders yet.
          </p>
        )}

        {/* Folder List */}

        {list.map((f) => (
          <div
            key={f.id}
            className="space-y-1"
          >
            <p className="flex items-center gap-2 wrap-anywhere">
              <Folder
                size={17}
                className="shrink-0 text-indigo-500"
              />

              {f.name}

              {f.archived &&
                " · Archived"}
            </p>

            {/* Folder Actions */}

            {!locked && !edit && (
              <div className="flex flex-wrap gap-2">
                {!f.archived && (
                  <button
                    className={btn}
                    onClick={() =>
                      start(
                        "rename",
                        f
                      )
                    }
                  >
                    Rename
                  </button>
                )}

                <button
                  className={btn}
                  onClick={() =>
                    start(
                      f.archived
                        ? "restore"
                        : "archive",
                      f
                    )
                  }
                >
                  {f.archived
                    ? "Restore folder"
                    : "Archive folder"}
                </button>
              </div>
            )}
          </div>
        ))}

        {/* Folder Creation and Update */}

        {!locked && (
          !edit ? (
            <button
              className={btn}
              onClick={() =>
                start("create")
              }
            >
              + New folder
            </button>
          ) : (
            <form
              className="space-y-2"
              onSubmit={async (e) => {
                e.preventDefault();

                if (busy) return;

                const name =
                  new FormData(
                    e.currentTarget
                  ).get("name");

                lock(true);

                warn("");

                try {
                  const result =
                    await api<T>(
                      "/admin/academics/" +
                        sid +
                        "/" +
                        course._id +
                        "/folders",

                      {
                        op: edit.op,

                        id: edit.item?.id,

                        name,

                        updatedAt:
                          course.updatedAt,
                      },

                      true,

                      "PATCH"
                    );

                  saved(result);

                  set(undefined);
                } catch (err) {
                  warn(
                    err instanceof Error
                      ? err.message
                      : "Please refresh."
                  );
                } finally {
                  lock(false);
                }
              }}
            >
              {[
                "rename",
                "create",
              ].includes(edit.op) ? (
                <input
                  className={field}
                  aria-label="Folder name"
                  name="name"
                  placeholder="Folder name"
                  required
                  maxLength={80}
                  defaultValue={
                    edit.item?.name
                  }
                />
              ) : (
                <p className="wrap-anywhere">
                  Confirm {edit.op} ·{" "}
                  {edit.item?.name}?
                </p>
              )}

              {/* Error Message */}

              {error && (
                <p
                  role="alert"
                  className="text-rose-700 dark:text-rose-300"
                >
                  {error}
                </p>
              )}

              {/* Action Buttons */}

              <div className="flex flex-wrap gap-2">
                <button
                  className={btn}
                  disabled={busy}
                >
                  {busy
                    ? "Saving…"
                    : "Confirm " +
                      edit.op}
                </button>

                <button
                  className={btn}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    set(undefined)
                  }
                >
                  Cancel
                </button>
              </div>
            </form>
          )
        )}
      </div>
    </details>
  );
}

// ==========================================
// STUDENT COURSE RESOURCES
// ==========================================

export function Resources({
  course,
}: {
  course: Extra & WithFolders;
}) {
  return (
    <>
      {/* Weekly Hours */}

      {course.weeklyHours != null && (
        <p className="text-sm">
          {course.weeklyHours} hours/week
        </p>
      )}

      {/* Course Information */}

      <CourseDetails
        course={course}
      />

      {/* Student Folders */}

      <details className="text-sm">
        <summary className="cursor-pointer py-3 font-bold">
          Folders (
          {course.folders?.length ?? 0}
          )
        </summary>

        {!course.folders?.length && (
          <p>
            No folders yet.
          </p>
        )}

        {course.folders?.map((f) => (
          <p
            key={f.id}
            className="flex items-center gap-2 py-2 wrap-anywhere"
          >
            <Folder
              size={17}
              className="shrink-0 text-indigo-500"
            />

            {f.name}
          </p>
        ))}
      </details>
    </>
  );
}

// ==========================================
// STUDENT SEMESTER TYPE
// ==========================================

export type StudyTerm = {
  _id: string;
  status: string;
  level: number;
  semester: number;
  batch: string;
};

// ==========================================
// STUDENT SEMESTER SELECTOR
// ==========================================

export function Picker({
  terms,
  id,
  pick,
}: {
  terms: StudyTerm[];

  id: string;

  pick: (id: string) => void;
}) {
  return (
    <label className="block min-w-0 space-y-2 font-semibold">
      Semester

      <select
        className={field}
        value={id}
        onChange={(e) =>
          pick(e.target.value)
        }
      >
        {terms.map((s) => (
          <option
            key={s._id}
            value={s._id}
          >
            {s.batch} · {s.level}-
            {s.semester} · {s.status}
          </option>
        ))}
      </select>
    </label>
  );
}