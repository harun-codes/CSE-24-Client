"use client";

import {
  useEffect,
  useState,
} from "react";

import { api } from "@/lib/auth-api";

import {
  BarChart3,
  Activity,
  RefreshCw,
  Download,
  TrendingUp,
} from "lucide-react";

// ==========================================
// TYPES
// ==========================================

type Month = {
  month: string;
  students: number;
  uploads: number;
  downloads: number;
};

type Report = {
  totals: Record<string, number>;

  months: Month[];

  courses: {
    _id: string;
    n: number;
  }[];

  top: {
    _id: string;
    title: string;
    course: string;
    n: number;
  }[];
};

type Log = {
  rows: {
    _id: string;
    at: string;
    actor: string;
    area: string;
    action: string;
    method: string;
  }[];

  more: boolean;
};

// ==========================================
// STYLES
// ==========================================

const box =
  "rounded-2xl border border-slate-200 " +
  "bg-white p-5 shadow-sm " +
  "dark:border-slate-700 dark:bg-[#19223b]";

const btn =
  "inline-flex min-h-11 items-center justify-center " +
  "gap-2 rounded-xl border border-slate-200 " +
  "px-3 py-2 text-sm font-semibold transition " +
  "disabled:opacity-40 aria-pressed:bg-indigo-600 " +
  "aria-pressed:text-white dark:border-slate-600";

const series = [
  "students",
  "uploads",
  "downloads",
] as const;

const colors = [
  "#6366f1",
  "#059669",
  "#ea580c",
];

// ==========================================
// MONTHLY ACTIVITY CHART
// ==========================================

function Trend({
  rows,
}: {
  rows: Month[];
}) {
  const max = Math.max(
    1,
    ...rows.flatMap((row) =>
      series.map(
        (key) => row[key],
      ),
    ),
  );

  return (
    <section className={box}>
      <h3 className="flex items-center gap-2 text-lg font-bold">
        <TrendingUp
          size={21}
          className="text-indigo-500"
        />

        Monthly Activity
      </h3>

      <p className="mt-1 text-sm opacity-70">
        Last six months · Bangladesh time
      </p>

      {/* CHART LEGEND */}

      <div className="my-5 flex flex-wrap gap-4">
        {series.map((key, index) => (
          <span
            key={key}
            className="flex items-center gap-2 text-sm capitalize"
          >
            <span
              className="size-3 rounded-full"
              style={{
                backgroundColor:
                  colors[index],
              }}
            />

            {key}
          </span>
        ))}
      </div>

      {/* LINE CHART */}

      <div className="overflow-x-auto">
        <div className="min-w-[420px]">
          <svg
            viewBox="0 0 600 174"
            className="w-full"
            aria-hidden="true"
          >
            {[10, 80, 150].map((y) => (
              <path
                key={y}
                d={
                  "M40 " +
                  y +
                  " H560"
                }
                stroke="currentColor"
                opacity=".15"
              />
            ))}

            {rows.map((row, index) => (
              <text
                key={row.month}
                x={50 + index * 100}
                y="170"
                textAnchor="middle"
                fill="currentColor"
                fontSize="13"
              >
                {row.month}
              </text>
            ))}

            {series.map((key, index) => (
              <polyline
                key={key}
                fill="none"
                stroke={colors[index]}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={rows
                  .map((row, i) =>
                    [
                      50 + i * 100,

                      150 -
                        (row[key] * 140) /
                          max,
                    ].join(","),
                  )
                  .join(" ")}
              />
            ))}

            {series.map((key, index) =>
              rows.map((row, i) => (
                <circle
                  key={key + row.month}
                  cx={50 + i * 100}
                  cy={
                    150 -
                    (row[key] * 140) /
                      max
                  }
                  r="4"
                  fill={colors[index]}
                >
                  <title>
                    {key} · {row[key]}
                  </title>
                </circle>
              )),
            )}
          </svg>

          {/* EXACT VALUES */}

          <table className="mt-5 w-full text-right text-sm">
            <thead>
              <tr>
                <th className="py-2">
                  Month
                </th>

                {series.map(
                  (key, index) => (
                    <th
                      className="capitalize"
                      key={key}
                    >
                      <span
                        style={{
                          color:
                            colors[index],
                        }}
                      >
                        ●{" "}
                      </span>

                      {key}
                    </th>
                  ),
                )}
              </tr>
            </thead>

            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.month}
                  className="border-t border-slate-200 dark:border-slate-700"
                >
                  <td className="py-2">
                    {row.month}
                  </td>

                  {series.map((key) => (
                    <td key={key}>
                      {row[key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

// ==========================================
// ADMIN ANALYTICS
// ==========================================

export default function AdminAnalytics({
  compact = false,
}: {
  compact?: boolean;
}) {
  const [log, toggle] =
    useState(false);

  const [page, go] =
    useState(1);

  const [tick, reload] =
    useState(0);

  const [report, set] =
    useState<Report>();

  const [events, list] =
    useState<Log>();

  const [failed, fail] =
    useState(false);

  // ========================================
  // LOAD DATA
  // ========================================

  useEffect(() => {
    let live = true;

    fail(false);

    set(undefined);

    list(undefined);

    const path = "/admin/insights";

    async function read() {
      try {
        if (log) {
          const result =
            await api<Log>(
              path +
                "?log=1&page=" +
                page,

              undefined,

              true,
            );

          if (live) {
            list(result);
          }
        } else {
          const result =
            await api<Report>(
              path,
              undefined,
              true,
            );

          if (!result || !Array.isArray(result.courses) || !Array.isArray(result.months) ||
              !Array.isArray(result.top) || !result.totals || typeof result.totals !== "object") {
            throw Error("Invalid insights response");
          }
          if (live) {
            set(result);
          }
        }
      } catch {
        if (live) {
          fail(true);
        }
      }
    }

    void read();

    return () => {
      live = false;
    };
  }, [log, page, tick]);

  const max =
    report?.courses[0]?.n || 1;

  // ========================================
  // UI
  // ========================================

  return (
    <section className="mb-5 space-y-4">
      {/* HEADER */}

      <div className="flex flex-wrap items-center gap-2">
        {compact ? (
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <BarChart3
              className="text-indigo-500"
              size={22}
            />

            Academic Statistics
          </h2>
        ) : (
          <>
            <button
              type="button"
              className={btn}
              aria-pressed={!log}
              onClick={() => {
                toggle(false);
                go(1);
              }}
            >
              <BarChart3 size={18} />

              Analytics Overview
            </button>

            <button
              type="button"
              className={btn}
              aria-pressed={log}
              onClick={() => {
                toggle(true);
                go(1);
              }}
            >
              <Activity size={18} />

              Activity Log
            </button>
          </>
        )}

        <button
          type="button"
          className={btn + " ml-auto"}
          onClick={() =>
            reload((n) => n + 1)
          }
        >
          <RefreshCw size={17} />

          Refresh
        </button>
      </div>

      {/* LOADING AND ERROR */}

      {failed ? (
        <div
          role="alert"
          className={box + " text-rose-500"}
        >
          Could not load analytics.
          Please try Refresh.
        </div>
      ) : !report && !events ? (
        <div
          role="status"
          className={box}
        >
          Loading…
        </div>
      ) : null}

      {/* ANALYTICS REPORT */}

      {report && (
        <>
          {/* STATISTICS CARDS */}

          <div
            className="
              grid grid-cols-2 gap-3
              sm:grid-cols-3
              xl:grid-cols-5
            "
          >
            {Object.entries(
              report.totals,
            ).map(([key, value]) => (
              <div
                className={
                  box +
                  " transition hover:border-indigo-300"
                }
                key={key}
              >
                <p className="text-sm font-medium opacity-75">
                  {key}
                </p>

                <strong
                  className="
                    mt-3 block text-3xl
                    font-extrabold
                    text-indigo-600
                    dark:text-indigo-300
                  "
                >
                  {value.toLocaleString()}
                </strong>
              </div>
            ))}
          </div>

          {!compact && (
            <>
              {/* MONTHLY CHART */}

              <Trend rows={report.months} />

              <div className="grid gap-4 lg:grid-cols-2">
                {/* COURSE DOWNLOADS */}

                <section className={box}>
                  <h3 className="flex items-center gap-2 text-lg font-bold">
                    <Download
                      size={20}
                      className="text-indigo-500"
                    />

                    Downloads by Course
                  </h3>

                  {!report.courses.length && (
                    <p className="mt-5 text-sm opacity-70">
                      No downloads yet.
                    </p>
                  )}

                  {report.courses.map(
                    (course) => (
                      <div
                        key={course._id}
                        className="mt-5"
                      >
                        <p className="flex justify-between gap-3">
                          {course._id}

                          <strong>
                            {course.n}
                          </strong>
                        </p>

                        <div
                          className="
                            mt-2 h-3 rounded-full
                            bg-slate-200
                            dark:bg-slate-700
                          "
                        >
                          <div
                            className="
                              h-full rounded-full
                              bg-indigo-600
                              transition-all
                            "
                            style={{
                              width:
                                (
                                  course.n /
                                  max
                                ) *
                                  100 +
                                "%",
                            }}
                          />
                        </div>
                      </div>
                    ),
                  )}
                </section>

                {/* TOP MATERIALS */}

                <section className={box}>
                  <h3 className="flex items-center gap-2 text-lg font-bold">
                    <TrendingUp
                      size={20}
                      className="text-emerald-500"
                    />

                    Most Downloaded Materials
                  </h3>

                  {!report.top.length && (
                    <p className="mt-5 text-sm opacity-70">
                      No downloads yet.
                    </p>
                  )}

                  {report.top.map(
                    (item, index) => (
                      <div
                        className="
                          mt-4 flex items-center
                          justify-between gap-3
                          border-b border-slate-200
                          pb-3 dark:border-slate-700
                        "
                        key={item._id}
                      >
                        <span
                          className="
                            grid size-8 shrink-0
                            place-items-center
                            rounded-lg bg-indigo-100
                            text-sm font-bold
                            text-indigo-700
                            dark:bg-indigo-950
                            dark:text-indigo-300
                          "
                        >
                          {index + 1}
                        </span>

                        <div className="min-w-0 flex-1 break-words">
                          <p className="text-sm font-semibold">
                            {item.title}
                          </p>

                          <small className="block opacity-70">
                            {item.course}
                          </small>
                        </div>

                        <strong className="text-indigo-600 dark:text-indigo-300">
                          {item.n}
                        </strong>
                      </div>
                    ),
                  )}
                </section>
              </div>
            </>
          )}
        </>
      )}

      {/* ACTIVITY LOG */}

      {events && (
        <div className={box}>
          <h2 className="mb-4 text-lg font-bold">
            Admin Activity Log
          </h2>

          {!events.rows.length && (
            <p className="text-sm opacity-70">
              No admin activity yet.
            </p>
          )}

          {events.rows.map((event) => (
            <article
              className="
                flex flex-wrap items-center
                justify-between gap-4
                border-b border-slate-200
                py-4 dark:border-slate-700
              "
              key={event._id}
            >
              <div className="flex items-start gap-3">
                <div
                  className="
                    grid size-10 shrink-0
                    place-items-center rounded-xl
                    bg-indigo-100 text-indigo-600
                    dark:bg-indigo-950
                    dark:text-indigo-300
                  "
                >
                  <Activity size={19} />
                </div>

                <div>
                  <strong>
                    {event.actor}
                  </strong>

                  <p className="mt-1 text-sm">
                    {event.area}
                  </p>

                  <p className="mt-1 text-xs font-semibold capitalize text-indigo-600 dark:text-indigo-300">
                    {event.action} · {event.method}
                  </p>
                </div>
              </div>

              <small className="opacity-70">
                {new Date(
                  event.at,
                ).toLocaleString(
                  "en-GB",
                  {
                    timeZone:
                      "Asia/Dhaka",
                  },
                )}{" "}
                Dhaka
              </small>
            </article>
          ))}

          {/* PAGINATION */}

          <div className="mt-5 flex items-center justify-between">
            <button
              type="button"
              className={btn}
              disabled={page === 1}
              onClick={() =>
                go(page - 1)
              }
            >
              Previous
            </button>

            <span>Page {page}</span>

            <button
              type="button"
              className={btn}
              disabled={!events.more}
              onClick={() =>
                go(page + 1)
              }
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
