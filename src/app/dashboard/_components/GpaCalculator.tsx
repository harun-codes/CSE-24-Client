"use client";

import {
  useEffect,
  useState,
} from "react";

import { api } from "@/lib/auth-api";

import { blank } from "./gradeMath";

import {
  CalculatorForm,
  field,
  btn,
} from "./CalculatorForm";

// ==========================================
// SEMESTER TYPES
// ==========================================

type Term = {
  _id: string;

  batch: string;

  level: number;

  semester: number;

  courses: {
    code: string;
    credits: number;
  }[];
};

// ==========================================
// GPA CALCULATOR
// ==========================================

export default function GpaCalculator() {
  const [terms, set] =
    useState<Term[]>([]);

  const [id, pick] =
    useState("");

  const [status, say] =
    useState("Loading semesters…");

  const [tick, retry] =
    useState(0);

  // ========================================
  // LOAD EXISTING SEMESTERS
  // ========================================

  useEffect(() => {
    let live = true;

    say("Loading semesters…");

    api<Term[]>(
      "/study/semesters",

      undefined,

      true,
    )
      .then((data) => {
        if (!live) return;

        const list = data.filter(
          (term) =>
            Array.isArray(
              term.courses,
            ) &&
            term.courses.length,
        );

        set(list);

        say(
          list.length
            ? ""
            : "No courses available. Use manual entry.",
        );
      })
      .catch(() => {
        if (live) {
          say(
            "Unable to load semesters. Manual entry is available.",
          );
        }
      });

    return () => {
      live = false;
    };
  }, [tick]);

  // ========================================
  // SELECTED SEMESTER
  // ========================================

  const term = terms.find(
    (item) => item._id === id,
  );

  // ========================================
  // AUTOMATIC COURSE AND CREDIT LOADING
  // ========================================

  const initial = term
    ? term.courses.map((course) => ({
        name: course.code,

        credit: String(
          course.credits ?? "",
        ),

        value: "",
      }))
    : [blank()];

  // ========================================
  // GPA CALCULATOR UI
  // ========================================

  return (
    <div className="space-y-4">
      {/* SEMESTER SELECTOR */}

      <div
        className="
          rounded-2xl border
          border-slate-200 bg-white
          p-4 shadow-sm
          sm:p-5 dark:border-slate-700
          dark:bg-[#19223b]
        "
      >
        <label
          className="
            block max-w-md
            text-sm font-semibold
          "
        >
          Select semester

          <select
            className={
              field + " mt-2"
            }
            value={id}
            onChange={(event) =>
              pick(event.target.value)
            }
          >
            <option value="">
              Manual entry
            </option>

            {terms.map((item) => (
              <option
                value={item._id}
                key={item._id}
              >
                {item.batch}
                {" · Level "}
                {item.level}
                {" · Semester "}
                {item.semester}
              </option>
            ))}
          </select>
        </label>

        {/* SELECTED SEMESTER INFORMATION */}

        {term && (
          <div
            className="
              mt-4 flex flex-wrap
              gap-2 text-xs
              font-semibold
            "
          >
            <span
              className="
                rounded-lg bg-indigo-100
                px-3 py-2 text-indigo-700
                dark:bg-indigo-950
                dark:text-indigo-300
              "
            >
              {term.courses.length} Courses
            </span>

            <span
              className="
                rounded-lg bg-emerald-100
                px-3 py-2 text-emerald-700
                dark:bg-emerald-950
                dark:text-emerald-300
              "
            >
              Courses loaded automatically
            </span>
          </div>
        )}

        <p
          className="
            mt-3 text-sm
            text-slate-500
            dark:text-slate-400
          "
        >
          {term
            ? "Course codes and credits have been loaded. Select your grades."
            : "Enter courses manually or select a semester to load your courses."}
        </p>

        <p className="mt-2 text-xs opacity-70">
          Changing semester replaces the
          current course list and grades.
        </p>

        {/* LOADING OR ERROR */}

        {status && (
          <div
            role="status"
            className="
              mt-3 flex flex-wrap
              items-center gap-3
              text-sm
            "
          >
            {status}

            {status !==
              "Loading semesters…" && (
              <button
                type="button"
                className={btn}
                onClick={() =>
                  retry((n) => n + 1)
                }
              >
                Retry
              </button>
            )}
          </div>
        )}
      </div>

      {/* GPA FORM */}

      <CalculatorForm
        key={id}
        initial={initial}
      />
    </div>
  );
}