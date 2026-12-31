"use client";

import {
  useRef,
  useState,
} from "react";

import {
  Calculator,
  X,
  BookOpen,
  GraduationCap,
  Info,
} from "lucide-react";

import { grades } from "./gradeMath";

import {
  btn,
  panel,
} from "./CalculatorForm";

import GpaCalculator from "./GpaCalculator";

import CgpaCalculator from "./CgpaCalculator";

// ==========================================
// ACADEMIC CALCULATOR
// ==========================================

export default function AcademicCalculator() {
  const [cgpa, choose] =
    useState(false);

  const modal =
    useRef<HTMLDialogElement>(null);

  // ========================================
  // TAB STYLES
  // ========================================

  const tab =
    "inline-flex min-h-11 flex-1 items-center " +
    "justify-center gap-2 rounded-xl px-4 py-3 " +
    "text-sm font-semibold transition " +
    "text-slate-600 dark:text-slate-300 " +
    "hover:bg-indigo-50 dark:hover:bg-slate-700 " +
    "aria-pressed:bg-indigo-600 " +
    "aria-pressed:text-white " +
    "aria-pressed:shadow-sm " +
    "aria-pressed:hover:bg-indigo-700";

  return (
    <section className="space-y-5 pb-24">
      {/* MAIN HEADER */}

      <div
        className={
          panel + " space-y-5"
        }
      >
        <div
          className="
            flex flex-wrap
            items-center
            justify-between gap-4
          "
        >
          <div className="flex items-center gap-3">
            <div
              className="
                flex h-14 w-14
                shrink-0 items-center
                justify-center
                rounded-2xl bg-indigo-100
                text-indigo-600
                dark:bg-indigo-950
                dark:text-indigo-300
              "
            >
              <Calculator size={28} />
            </div>

            <div>
              <h2
                className="
                  text-lg font-bold
                  sm:text-xl
                "
              >
                GPA &amp; CGPA Calculator
              </h2>

              <p
                className="
                  mt-1 text-sm
                  text-slate-500
                  dark:text-slate-400
                "
              >
                Based on the HSTU grading scale
              </p>
            </div>
          </div>

          {/* GRADING SYSTEM BUTTON */}

          <button
            type="button"
            className={btn}
            onClick={() =>
              modal.current?.showModal()
            }
          >
            <BookOpen
              size={18}
              className="text-indigo-500"
            />

            View Grading System
          </button>
        </div>

        {/* GPA AND CGPA TABS */}

        <div
          className="
            flex flex-wrap gap-2
            rounded-2xl bg-slate-100
            p-1.5 dark:bg-slate-900/60
          "
        >
          <button
            type="button"
            className={tab}
            aria-pressed={!cgpa}
            onClick={() =>
              choose(false)
            }
          >
            <Calculator size={18} />

            GPA Calculator
          </button>

          <button
            type="button"
            className={tab}
            aria-pressed={cgpa}
            onClick={() =>
              choose(true)
            }
          >
            <GraduationCap size={19} />

            CGPA Calculator
          </button>
        </div>

        {/* PRIVACY INFORMATION */}

        <div
          className="
            flex items-start gap-2
            text-xs leading-5
            text-slate-500
            dark:text-slate-400
          "
        >
          <Info
            size={16}
            className="mt-0.5 shrink-0"
          />

          <p>
            Your results are temporary.
            Leaving this page or refreshing
            the browser clears your entries.
          </p>
        </div>
      </div>

      {/* GPA CALCULATOR */}

      <div hidden={cgpa}>
        <GpaCalculator />
      </div>

      {/* CGPA CALCULATOR */}

      <div hidden={!cgpa}>
        <CgpaCalculator />
      </div>

      {/* HSTU GRADING SYSTEM MODAL */}

      <dialog
        ref={modal}
        aria-labelledby="grading-title"
        onClick={(event) => {
          if (
            event.target ===
            event.currentTarget
          ) {
            modal.current?.close();
          }
        }}
        className="
          m-auto max-h-[85dvh]
          w-[92vw] max-w-lg
          overflow-y-auto
          rounded-3xl border-0
          bg-white p-0
          text-slate-900 shadow-2xl
          backdrop:bg-slate-950/50
          backdrop:backdrop-blur-sm
          dark:bg-[#19223b]
          dark:text-white
        "
      >
        <div className="space-y-5 p-5 sm:p-7">
          {/* MODAL HEADER */}

          <div className="flex items-start justify-between gap-4">
            <div
              className="
                flex h-14 w-14
                items-center
                justify-center
                rounded-2xl bg-indigo-100
                text-indigo-600
                dark:bg-indigo-950
                dark:text-indigo-300
              "
            >
              <GraduationCap size={28} />
            </div>

            <button
              type="button"
              aria-label="Close"
              className="
                rounded-xl p-2
                text-slate-500
                hover:bg-slate-100
                dark:text-slate-300
                dark:hover:bg-slate-800
              "
              onClick={() =>
                modal.current?.close()
              }
            >
              <X size={23} />
            </button>
          </div>

          {/* MODAL TITLE */}

          <div>
            <h3
              id="grading-title"
              className="text-xl font-bold"
            >
              HSTU Grading System
            </h3>

            <p
              className="
                mt-2 text-sm leading-6
                text-slate-500
                dark:text-slate-400
              "
            >
              Hajee Mohammad Danesh Science
              and Technology University
            </p>
          </div>

          {/* GRADING TABLE */}

          <div
            className="
              overflow-hidden rounded-2xl
              border border-slate-200
              dark:border-slate-700
            "
          >
            <table className="w-full text-left text-sm">
              <thead
                className="
                  bg-indigo-50
                  text-indigo-700
                  dark:bg-indigo-950
                  dark:text-indigo-300
                "
              >
                <tr>
                  <th className="px-3 py-3">
                    Marks (%)
                  </th>

                  <th className="px-3 py-3 text-center">
                    Grade
                  </th>

                  <th className="px-3 py-3 text-right">
                    Point
                  </th>
                </tr>
              </thead>

              <tbody>
                {grades.map(
                  ([grade, point, range]) => (
                    <tr
                      key={grade}
                      className="
                        border-t border-slate-200
                        dark:border-slate-700
                      "
                    >
                      <td className="px-3 py-3">
                        {range}
                      </td>

                      <td className="px-3 py-3 text-center">
                        <span
                          className={
                            "inline-flex min-w-10 justify-center rounded-lg px-2 py-1 font-semibold " +
                            (
                              grade === "F"
                                ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                                : grade.startsWith("A")
                                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                                  : "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                            )
                          }
                        >
                          {grade}
                        </span>
                      </td>

                      <td className="px-3 py-3 text-right font-semibold">
                        {point.toFixed(2)}
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>

          {/* GRADING INFORMATION */}

          <div
            className="
              rounded-xl bg-slate-50
              p-4 text-sm leading-6
              text-slate-600
              dark:bg-slate-800
              dark:text-slate-300
            "
          >
            <div className="flex justify-between">
              <span>Maximum GPA</span>

              <strong>4.00</strong>
            </div>

            <div className="mt-2 flex justify-between">
              <span>Minimum passing grade</span>

              <strong>D</strong>
            </div>

            <div className="mt-2 flex justify-between">
              <span>Passing marks</span>

              <strong>40%</strong>
            </div>

            <p className="mt-3 border-t border-slate-200 pt-3 text-xs dark:border-slate-700">
              This calculator provides an
              estimate. Your official academic
              result may differ due to rounding,
              retakes or improvement rules.
            </p>
          </div>

          {/* CLOSE BUTTON */}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                modal.current?.close()
              }
              className="
                inline-flex min-h-11
                items-center justify-center
                gap-2 rounded-xl
                bg-indigo-600 px-5 py-3
                text-sm font-semibold
                text-white shadow-sm
                hover:bg-indigo-700
              "
            >
              <X size={18} />

              Close
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}