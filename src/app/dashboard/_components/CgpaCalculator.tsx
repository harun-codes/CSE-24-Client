"use client";

import {
  GraduationCap,
} from "lucide-react";

import { blank } from "./gradeMath";

import {
  CalculatorForm,
  panel,
} from "./CalculatorForm";

// ==========================================
// CGPA CALCULATOR
// ==========================================

export default function CgpaCalculator() {
  return (
    <div className="space-y-4">
      {/* INFORMATION PANEL */}

      <div className={panel}>
        <div
          className="
            flex items-start gap-4
          "
        >
          <div
            className="
              flex h-12 w-12
              shrink-0 items-center
              justify-center
              rounded-2xl bg-indigo-100
              text-indigo-600
              dark:bg-indigo-950
              dark:text-indigo-300
            "
          >
            <GraduationCap size={25} />
          </div>

          <div>
            <h3
              className="
                text-lg font-bold
              "
            >
              Cumulative GPA
            </h3>

            <p
              className="
                mt-1 text-sm leading-6
                text-slate-600
                dark:text-slate-300
              "
            >
              Enter the GPA and counted
              credits for each completed
              semester to calculate your
              estimated CGPA.
            </p>
          </div>
        </div>

        {/* INFORMATION */}

        <div
          className="
            mt-4 rounded-xl
            bg-slate-50 p-4
            text-sm leading-6
            text-slate-600
            dark:bg-slate-800
            dark:text-slate-300
          "
        >
          <p className="font-semibold">
            Example
          </p>

          <p className="mt-1">
            Level 1 – Semester I · 20 Credits
            · GPA 3.50
          </p>

          <p>
            Level 1 – Semester II · 21 Credits
            · GPA 3.75
          </p>
        </div>
      </div>

      {/* CALCULATION FORM */}

      <CalculatorForm
        cgpa
        initial={[
          blank(),
          blank(),
        ]}
      />
    </div>
  );
}