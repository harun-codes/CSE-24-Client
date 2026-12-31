"use client";

import {
  useState,
} from "react";

import {
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";

import {
  blank,
  calculate,
  grades,
  type Entry,
} from "./gradeMath";

// ==========================================
// SHARED STYLES
// ==========================================

export const field =
  "min-h-11 w-full min-w-0 rounded-xl " +
  "border border-slate-300 bg-white " +
  "px-3 text-sm outline-none " +
  "focus:ring-2 focus:ring-indigo-500 " +
  "dark:border-slate-600 dark:bg-slate-900";

export const btn =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "border border-slate-200 px-3 " +
  "text-sm font-semibold transition-colors " +
  "hover:bg-indigo-50 " +
  "dark:border-slate-600 dark:hover:bg-slate-800";

export const panel =
  "rounded-2xl border border-slate-200 " +
  "bg-white p-4 shadow-sm sm:p-6 " +
  "dark:border-slate-700 dark:bg-[#19223b]";

// ==========================================
// COMPONENT PROPERTIES
// ==========================================

type Props = {
  initial: Entry[];

  cgpa?: boolean;
};

// ==========================================
// CALCULATOR FORM
// ==========================================

export function CalculatorForm({
  initial,
  cgpa = false,
}: Props) {
  const [rows, set] =
    useState(initial);

  const result = calculate(
    rows,
    cgpa,
  );

  const label = cgpa
    ? "Semester"
    : "Course";

  // ========================================
  // UPDATE INPUT
  // ========================================

  function update(
    index: number,
    key: keyof Entry,
    value: string,
  ) {
    set((old) =>
      old.map((row, position) =>
        position === index
          ? {
              ...row,
              [key]: value,
            }
          : row,
      ),
    );
  }

  // ========================================
  // REMOVE ROW
  // ========================================

  function remove(index: number) {
    set(
      rows.length === 1
        ? [blank()]
        : rows.filter(
            (_, position) =>
              position !== index,
          ),
    );
  }

  // ========================================
  // CALCULATOR UI
  // ========================================

  return (
    <div
      className="
        grid items-start gap-4
        xl:grid-cols-[1fr_260px]
      "
    >
      {/* INPUT PANEL */}

      <div
        className={
          panel +
          " min-w-0 space-y-4"
        }
      >
        {rows.map((row, index) => (
          <div
            key={index}
            className="
              grid grid-cols-2
              items-end gap-3
              border-b border-slate-200
              pb-4 text-sm
              dark:border-slate-700
              sm:grid-cols-[1.4fr_1fr_1fr_auto]
            "
          >
            {/* COURSE / SEMESTER NAME */}

            <label className="min-w-0">
              <span className="mb-2 block font-semibold">
                {label} {index + 1}
              </span>

              <input
                className={field}
                value={row.name}
                placeholder={
                  cgpa
                    ? "Level 1 - I"
                    : "CSE 259"
                }
                onChange={(event) =>
                  update(
                    index,
                    "name",
                    event.target.value,
                  )
                }
              />
            </label>

            {/* CREDIT INPUT */}

            <label className="min-w-0">
              <span className="mb-2 block font-semibold">
                Credits
              </span>

              <input
                className={field}
                inputMode="decimal"
                value={row.credit}
                placeholder={
                  cgpa
                    ? "20.50"
                    : "3.00"
                }
                onChange={(event) =>
                  update(
                    index,
                    "credit",
                    event.target.value,
                  )
                }
              />
            </label>

            {/* GPA OR GRADE INPUT */}

            {cgpa ? (
              <label className="min-w-0">
                <span className="mb-2 block font-semibold">
                  GPA
                </span>

                <input
                  className={field}
                  inputMode="decimal"
                  value={row.value}
                  placeholder="3.75"
                  onChange={(event) =>
                    update(
                      index,
                      "value",
                      event.target.value,
                    )
                  }
                />
              </label>
            ) : (
              <label className="min-w-0">
                <span className="mb-2 block font-semibold">
                  Grade
                </span>

                <select
                  className={field}
                  value={row.value}
                  onChange={(event) =>
                    update(
                      index,
                      "value",
                      event.target.value,
                    )
                  }
                >
                  <option value="">
                    Select
                  </option>

                  {grades.map(
                    ([grade, point]) => (
                      <option
                        key={grade}
                        value={grade}
                      >
                        {grade} ·{" "}
                        {point.toFixed(2)}
                      </option>
                    ),
                  )}
                </select>
              </label>
            )}

            {/* REMOVE BUTTON */}

            <button
              type="button"
              className={
                btn +
                " text-rose-500"
              }
              aria-label={
                "Remove " +
                label +
                " " +
                (index + 1)
              }
              onClick={() =>
                remove(index)
              }
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}

        {/* ACTION BUTTONS */}

        <div className="flex flex-wrap justify-between gap-2">
          <button
            type="button"
            className={
              btn +
              " text-indigo-600 dark:text-indigo-300"
            }
            onClick={() =>
              set([
                ...rows,
                blank(),
              ])
            }
          >
            <Plus size={17} />

            Add {label}
          </button>

          <button
            type="button"
            className={btn}
            onClick={() =>
              set(initial)
            }
          >
            <RotateCcw size={16} />

            Reset
          </button>
        </div>

        {/* HELPER INFORMATION */}

        <div
          className="
            rounded-xl bg-indigo-50
            p-4 text-sm leading-6
            text-indigo-700
            dark:bg-indigo-950/50
            dark:text-indigo-300
          "
        >
          {cgpa
            ? "Use counted credits and GPA (0–4). Rounded semester GPAs can affect the estimate."
            : "F carries 0 points. Its credits are excluded from this estimate."}

          {" "}Names are optional.
        </div>

        {/* VALIDATION */}

        {!result && (
          <p
            role="status"
            className="
              text-sm text-amber-700
              dark:text-amber-300
            "
          >
            Enter positive credits and{" "}

            {cgpa
              ? "a GPA from 0 to 4"
              : "a grade"}

            {" "}for every row. Use up to
            two decimal places.
          </p>
        )}
      </div>

      {/* RESULT PANEL */}

      <aside
        aria-live="polite"
        className={
          panel +
          " text-center xl:sticky xl:top-20"
        }
      >
        <h3 className="text-lg font-bold">
          {cgpa
            ? "Estimated CGPA"
            : "Semester GPA"}
        </h3>

        {/* CIRCULAR RESULT INDICATOR */}

        <div
          className="
            mx-auto my-6
            grid size-36
            place-items-center
            rounded-full
          "
          style={{
            background:
              "conic-gradient(#4f46e5 " +
              (result?.score ?? 0) *
                90 +
              "deg, #cbd5e1 0)",
          }}
        >
          <div
            className="
              grid size-32
              content-center
              rounded-full bg-white
              dark:bg-[#19223b]
            "
          >
            <strong
              className="
                text-3xl font-extrabold
                text-indigo-600
                dark:text-indigo-300
              "
            >
              {result?.score.toFixed(2) ??
                "—"}
            </strong>

            <small className="mt-1 opacity-70">
              out of 4.00
            </small>
          </div>
        </div>

        {/* RESULT SUMMARY */}

        <div
          className="
            space-y-3 border-t
            border-slate-200 pt-4
            text-left text-sm
            dark:border-slate-700
          "
        >
          <div className="flex justify-between gap-3">
            <span className="opacity-75">
              Total {label}s
            </span>

            <strong>
              {rows.length}
            </strong>
          </div>

          <div className="flex justify-between gap-3">
            <span className="opacity-75">
              Counted credits
            </span>

            <strong>
              {result?.credits.toFixed(2) ??
                "—"}
            </strong>
          </div>

          {!!result?.failed && (
            <div
              className="
                flex justify-between
                gap-3 text-rose-500
              "
            >
              <span>
                Excluded F credits
              </span>

              <strong>
                {result.failed.toFixed(2)}
              </strong>
            </div>
          )}

          <div className="flex justify-between gap-3">
            <span className="opacity-75">
              Weighted points
            </span>

            <strong>
              {result?.weighted.toFixed(4) ??
                "—"}
            </strong>
          </div>
        </div>

        {/* RESULT STATUS */}

        <div
          className="
            mt-5 rounded-xl
            bg-slate-50 p-3
            text-xs leading-5
            text-slate-600
            dark:bg-slate-800
            dark:text-slate-300
          "
        >
          {result
            ? "Calculated automatically from your entries."
            : "Complete all required fields to see your result."}
        </div>
      </aside>
    </div>
  );
}