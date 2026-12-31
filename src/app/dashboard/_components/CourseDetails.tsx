"use client";

import {
  useState,
  useRef,
} from "react";

// ==========================================
// TYPES
// ==========================================

type Teacher = {
  name: string;
  designation?: string;
  department?: string;
  email?: string;
  phone?: string;
};

export type Extra = {
  faculty?: Teacher[];
  description?: string;
  topics?: string[];
  teachers?: string[];
  weeklyHours?: number;
  code: string;
  type: string;
};

// ==========================================
const field =
  "mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 text-base font-normal focus:ring-2 focus:ring-indigo-400 dark:border-slate-600 dark:bg-slate-900";

const btn =
  "min-h-11 rounded-xl bg-indigo-50 px-3 font-semibold text-indigo-800 motion-safe:transition hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-200";

const keys = [
  "name",
  "designation",
  "department",
  "email",
  "phone",
] as const;

// ==========================================
// EXISTING TEACHER COMPATIBILITY
// ==========================================

function people(
  course?: Extra
): Teacher[] {
  return (
    course?.faculty ??

    course?.teachers?.map(
      (name) => ({
        name,
      })
    ) ??

    []
  );
}

// ==========================================
// READ FORM DATA
// ==========================================

export function readDetails(
  data: FormData
) {
  const values = (key: string) =>
    data
      .getAll(key)
      .map((value) =>
        String(value).trim()
      );

  const faculty =
    values("nameOfTeacher").map(
      (name, i) => ({
        name,

        designation:
          values("designation")[i],

        department:
          values("department")[i],

        email:
          values("email")[i],

        phone:
          values("phone")[i],
      })
    );

  const topics = String(
    data.get("topics") ?? ""
  )
    .split("\n")
    .map((topic) =>
      topic.trim()
    )
    .filter(Boolean);

  if (
    topics.length > 200 ||
    topics.some(
      (topic) =>
        topic.length > 300
    )
  ) {
    throw Error(
      "Use up to 200 topics, each up to 300 characters."
    );
  }

  const hours =
    data.get("hours");

  return {
    faculty,

    topics,

    description: String(
      data.get("description") ?? ""
    ).trim(),

    weeklyHours: hours
      ? Number(hours)
      : null,
  };
}

// ==========================================
// COURSE DETAILS FORM
// ==========================================

export function DetailFields({
  course,
  term,
}: {
  course?: Extra;

  term?: {
    batch: string;
    level: number;
    semester: number;
  };
}) {
  const [rows, set] = useState(
    () =>
      people(course).map(
        (p, id) => ({
          p,
          id,
        })
      )
  );

  const next =
    useRef(rows.length);

  const [hours, change] =
    useState(
      String(
        course?.weeklyHours ?? ""
      )
    );

  const [desc, describe] =
    useState(
      course?.description ?? ""
    );

  const [topics, update] =
    useState(
      course?.topics?.join("\n") ??
        ""
    );

  return (
    <div className="space-y-3 sm:col-span-2">
      {/* Weekly Hours */}

      <label className="block">
        Weekly hours (optional)

        <input
          className={field}
          type="number"
          name="hours"
          step="any"
          min="0"
          inputMode="decimal"
          value={hours}
          onChange={(e) =>
            change(e.target.value)
          }
        />
      </label>

      {/* Course Description */}

      <label className="block">
        Course description

        <textarea
          name="description"
          rows={3}
          maxLength={3000}
          className={
            field + " py-2"
          }
          value={desc}
          onChange={(e) =>
            describe(e.target.value)
          }
        />
      </label>

      {/* Course Topics */}

      <label className="block">
        Topics or lab activities · one
        per line

        <textarea
          name="topics"
          rows={4}
          className={
            field + " py-2"
          }
          value={topics}
          onChange={(e) =>
            update(e.target.value)
          }
        />
      </label>

      {/* Teacher Management Header */}

      <div className="flex flex-wrap items-center justify-between gap-2">
        Teachers ({rows.length})

        <button
          type="button"
          className={btn}
          disabled={
            rows.length >= 200
          }
          onClick={() =>
            set([
              ...rows,

              {
                id: next.current++,

                p: {
                  name: "",
                },
              },
            ])
          }
        >
          + Add teacher
        </button>
      </div>

      {/* Dynamic Teacher Forms */}

      {rows.map(({ p, id }, i) => (
        <fieldset
          key={id}
          className="grid min-w-0 gap-3 rounded-xl border border-slate-300 p-3 sm:grid-cols-2"
        >
          <legend>
            Teacher {i + 1}
          </legend>

          {keys.map((k) => (
            <label
              key={k}
              className="min-w-0 capitalize"
            >
              {k}

              {k === "name" && " *"}

              <input
                name={
                  k === "name"
                    ? "nameOfTeacher"
                    : k
                }
                className={field}
                defaultValue={p[k]}
                required={
                  k === "name"
                }
                maxLength={300}
                type={
                  k === "email"
                    ? "email"
                    : k === "phone"
                      ? "tel"
                      : "text"
                }
              />
            </label>
          ))}

          <button
            type="button"
            className="min-h-11 text-rose-700 dark:text-rose-300"
            onClick={() =>
              set(
                rows.filter(
                  (row) =>
                    row.id !== id
                )
              )
            }
          >
            Remove teacher
          </button>
        </fieldset>
      ))}
    </div>
  );
}

// ==========================================
// COURSE DETAILS DISPLAY
// ==========================================

export function CourseDetails({
  course: c,
}: {
  course: Extra;
}) {
  const lab =
    c.type === "Sessional";

  return (
    <details className="rounded-xl bg-slate-50 px-3 text-sm dark:bg-slate-900">
      <summary className="cursor-pointer py-3 font-bold text-indigo-700 dark:text-indigo-300">
        {lab
          ? "Lab & project details"
          : "Theory details"}{" "}

        · {people(c).length} teachers
      </summary>

      <div className="space-y-3 pb-4 wrap-anywhere">
        {/* Description */}

        <p>
          {c.description ||
            "No description yet."}
        </p>

        {/* Topics */}

        <strong>
          {lab
            ? "Lab activities"
            : "Syllabus topics"}
        </strong>

        <ol className="list-decimal space-y-1 pl-5">
          {c.topics?.map(
            (topic, i) => (
              <li key={i}>
                {topic}
              </li>
            )
          )}
        </ol>

        {!c.topics?.length && (
          <p>
            No topics added.
          </p>
        )}

        {/* Teachers */}

        {people(c).map((p, i) => (
          <div
            key={i}
            className="border-t border-slate-300 pt-2"
          >
            <strong>
              {p.name}
            </strong>

            <p>
              {[
                p.designation,
                p.department,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>

            <p>{p.email}</p>

            <p>{p.phone}</p>
          </div>
        ))}
      </div>
    </details>
  );
}