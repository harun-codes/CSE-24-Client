"use client";

import {
  useState,
} from "react";

import {
  Users,
  Search,
  Save,
  LoaderCircle,
  GraduationCap,
} from "lucide-react";

import { api } from "@/lib/auth-api";

// ==========================================
// TYPES
// ==========================================

type Member = {
  id: string;

  name: string;

  batch: string;

  courses: string[];

  terms: {
    batch: string;

    courses: {
      id: string;

      label: string;
    }[];
  }[];
};

// ==========================================
// CONFIGURATION
// ==========================================

const path =
  "/admin/notice-board/access";

const field =
  "min-h-11 rounded-xl border " +
  "border-slate-300 bg-white " +
  "px-3 py-2 text-sm outline-none " +
  "focus:ring-2 focus:ring-indigo-500 " +
  "dark:border-slate-600 " +
  "dark:bg-slate-800 dark:text-white";

const primary =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "bg-indigo-600 px-4 py-2 " +
  "text-sm font-semibold text-white " +
  "hover:bg-indigo-700 " +
  "disabled:opacity-40";

// ==========================================
// STUDENT NOTICE ACCESS
// ==========================================

export default function StudentNoticeAccess() {
  const [sid, setId] =
    useState("");

  const [member, set] =
    useState<Member>();

  const [busy, lock] =
    useState(false);

  const [message, say] =
    useState("");

  const [success, mark] =
    useState(false);

  // ========================================
  // FIND OR SAVE STUDENT
  // ========================================

  async function run(save: boolean) {
    if (
      busy ||
      !sid.trim() ||
      (save && !member)
    ) {
      return;
    }

    lock(true);

    say("");

    mark(false);

    try {
      const studentId = sid.trim();

      // SAVE ACCESS

      if (save && member) {
        await api(
          path,

          {
            action: "save",

            studentId,

            id: member.id,

            batch: member.batch,

            courses: member.courses,
          },

          true
        );

        mark(true);

        say(
          "Student notice access saved successfully."
        );
      }

      // FIND STUDENT

      else {
        set(undefined);

        const result =
          await api<Member>(
            path,

            {
              action: "lookup",

              studentId,
            },

            true
          );

        set(result);
      }
    } catch (error) {
      mark(false);

      say(
        error instanceof Error
          ? error.message
          : "Request failed."
      );
    } finally {
      lock(false);
    }
  }

  // ========================================
  // USER INTERFACE
  // ========================================

  return (
    <fieldset
      disabled={busy}

      className="
        space-y-5 rounded-2xl
        border border-slate-200
        bg-white p-5 shadow-sm
        dark:border-slate-700
        dark:bg-[#19223b]
        dark:text-white
      "
    >
      {/* HEADER */}

      <div
        className="
          flex items-center gap-3
        "
      >
        <span
          className="
            grid size-12 place-items-center
            rounded-xl bg-indigo-100
            text-indigo-600
            dark:bg-indigo-950
            dark:text-indigo-300
          "
        >
          <Users size={24} />
        </span>

        <div>
          <h2 className="text-lg font-bold">
            Student Notice Access
          </h2>

          <p
            className="
              text-sm text-slate-500
              dark:text-slate-400
            "
          >
            Assign batch and course access
            for notices.
          </p>
        </div>
      </div>

      {/* STUDENT SEARCH */}

      <form
        className="
          flex flex-wrap gap-3
        "

        onSubmit={(event) => {
          event.preventDefault();

          void run(false);
        }}
      >
        <input
          required

          type="text"

          aria-label="Student ID"

          placeholder="Enter Student ID"

          className={
            field +
            " min-w-0 flex-1"
          }

          value={sid}

          onChange={(event) => {
            setId(event.target.value);

            set(undefined);

            say("");
          }}
        />

        <button
          type="submit"

          className={primary}
        >
          {busy ? (
            <LoaderCircle
              size={18}

              className="animate-spin"
            />
          ) : (
            <Search size={18} />
          )}

          Find Student
        </button>
      </form>

      {/* STUDENT DETAILS */}

      {member && (
        <>
          <div
            className="
              flex items-center gap-3
              rounded-xl bg-slate-50
              p-4 dark:bg-slate-800
            "
          >
            <GraduationCap
              size={26}

              className="text-indigo-500"
            />

            <div>
              <h3 className="font-semibold">
                {member.name}
              </h3>

              <p
                className="
                  text-sm text-slate-500
                  dark:text-slate-400
                "
              >
                Student ID: {sid}
              </p>
            </div>
          </div>

          {/* BATCH SELECTION */}

          <label
            className="
              block text-sm font-semibold
            "
          >
            Batch

            <select
              className={
                field +
                " mt-2 block w-full"
              }

              value={member.batch}

              onChange={(event) => {
                set({
                  ...member,

                  batch:
                    event.target.value,

                  courses: [],
                });

                say("");
              }}
            >
              <option value="">
                All-student notices only
              </option>

              {[
                ...new Set(
                  member.terms.map(
                    (term) => term.batch
                  )
                ),
              ].map((batch) => (
                <option
                  key={batch}

                  value={batch}
                >
                  {batch}
                </option>
              ))}
            </select>
          </label>

          {/* COURSE SELECTION */}

          {member.batch && (
            <div className="space-y-3">
              <h3
                className="
                  text-sm font-semibold
                "
              >
                Course Access
              </h3>

              <div
                className="
                  grid gap-3
                  sm:grid-cols-2
                  lg:grid-cols-3
                "
              >
                {member.terms

                  .filter(
                    (term) =>
                      term.batch ===
                      member.batch
                  )

                  .flatMap(
                    (term) => term.courses
                  )

                  .map((course) => (
                    <label
                      key={course.id}

                      className="
                        flex cursor-pointer
                        items-center gap-3
                        rounded-xl border
                        border-slate-200 p-4
                        hover:border-indigo-400
                        dark:border-slate-700
                      "
                    >
                      <input
                        type="checkbox"

                        className="
                          size-5
                          accent-indigo-600
                        "

                        checked={
                          member.courses.includes(
                            course.id
                          )
                        }

                        onChange={(event) => {
                          const courses =
                            event.target.checked

                              ? [
                                  ...member.courses,

                                  course.id,
                                ]

                              : member.courses.filter(
                                  (id) =>
                                    id !==
                                    course.id
                                );

                          set({
                            ...member,

                            courses,
                          });

                          say("");
                        }}
                      />

                      <span className="text-sm">
                        {course.label}
                      </span>
                    </label>
                  ))}
              </div>
            </div>
          )}

          {/* SAVE ACCESS */}

          <button
            type="button"

            className={primary}

            onClick={() =>
              void run(true)
            }
          >
            <Save size={18} />

            Save Access
          </button>
        </>
      )}

      {/* FEEDBACK */}

      {message && (
        <div
          role={success ? "status" : "alert"}

          className={
            "rounded-xl p-4 text-sm " +
            (
              success
                ? "bg-emerald-100 text-emerald-800"
                : "bg-red-100 text-red-800"
            )
          }
        >
          {message}
        </div>
      )}
    </fieldset>
  );
}