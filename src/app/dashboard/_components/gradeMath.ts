// ==========================================
// HSTU GRADING SYSTEM
// ==========================================

export const grades = [
  ["A+", 4.00, "80–100"],
  ["A", 3.75, "75–<80"],
  ["A-", 3.50, "70–<75"],
  ["B+", 3.25, "65–<70"],
  ["B", 3.00, "60–<65"],
  ["B-", 2.75, "55–<60"],
  ["C+", 2.50, "50–<55"],
  ["C", 2.25, "45–<50"],
  ["D", 2.00, "40–<45"],
  ["F", 0.00, "0–<40"],
] as const;

// ==========================================
// CALCULATOR ENTRY
// ==========================================

export type Entry = {
  name: string;

  credit: string;

  value: string;
};

// ==========================================
// EMPTY ENTRY
// ==========================================

export const blank = (): Entry => ({
  name: "",

  credit: "",

  value: "",
});

// ==========================================
// GET GRADE POINT
// ==========================================

export function points(
  grade: string,
) {
  return grades.find(
    (item) => item[0] === grade,
  )?.[1];
}

// ==========================================
// DECIMAL VALIDATION
// ==========================================

function hundredths(
  raw: string,
) {
  const value = raw.trim();

  if (
    !/^(?:\d{1,5}(?:\.\d{1,2})?|\.\d{1,2})$/.test(
      value,
    )
  ) {
    return NaN;
  }

  return Math.round(
    Number(value) * 100,
  );
}

// ==========================================
// GPA AND CGPA CALCULATION
// ==========================================

export function calculate(
  rows: Entry[],
  cgpa: boolean,
) {
  let credits = 0;

  let weighted = 0;

  let failed = 0;

  for (const row of rows) {
    const credit = hundredths(
      row.credit,
    );

    const point = cgpa
      ? hundredths(row.value)
      : (
          points(row.value) ?? NaN
        ) * 100;

    // Validate input

    if (
      !(
        credit > 0 &&
        point >= 0 &&
        point <= 400
      )
    ) {
      return null;
    }

    // Exclude failed course credits
    // from the semester GPA estimate.

    if (
      !cgpa &&
      point === 0
    ) {
      failed += credit;

      continue;
    }

    credits += credit;

    weighted += credit * point;
  }

  if (!rows.length) {
    return null;
  }

  return {
    credits: credits / 100,

    failed: failed / 100,

    weighted: weighted / 10000,

    score: credits
      ? Math.floor(
          (
            weighted +
            credits / 2
          ) / credits,
        ) / 100
      : 0,
  };
}