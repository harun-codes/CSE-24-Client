"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  Bookmark,
  BookOpenCheck,
} from "lucide-react";

import { api } from "@/lib/auth-api";

import type { View } from "./DashboardShell";

// ==========================================
// TYPES
// ==========================================

type RecordItem = {
  _id: string;

  title: string;

  location: string;

  page: number;

  total: number;

  readAt: number;

  saved: boolean;
};

// ==========================================
// STYLES
// ==========================================

const panel =
  "border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-[#19223b] dark:text-white";

const btn =
  "flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl px-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 motion-safe:transition-colors";

// ==========================================
// READING CARD
// ==========================================

export default function ReadingCard({
  visit,
}: {
  visit: (
    view: View,
    id?: string,
  ) => void;
}) {
  const [data, set] =
    useState<RecordItem[]>();

  const [failed, fail] =
    useState(false);

  const [attempt, retry] =
    useState(0);

  useEffect(() => {
    let live = true;

    fail(false);

    api<RecordItem[]>(
      "/study/reading",
      undefined,
      true,
    )
      .then((rows) => {
        if (!Array.isArray(rows)) {
          throw Error();
        }

        if (live) {
          set(rows);
        }
      })
      .catch(() => {
        if (live) {
          fail(true);
        }
      });

    return () => {
      live = false;
    };
  }, [attempt]);

  const last = data
    ?.filter(
      (item) =>
        item.page > 0 &&
        item.total >= item.page,
    )
    .sort(
      (a, b) =>
        b.readAt - a.readAt,
    )[0];

  return (
    <section
      className={
        panel +
        " rounded-2xl border border-l-4 border-l-indigo-500 p-4 shadow-sm sm:p-5 [&_progress]:rounded-full [&_progress]:overflow-hidden"
      }
    >
      <div
        className="
          flex flex-wrap
          items-center
          justify-between gap-3
        "
      >
        <h2
          className="
            flex items-center
            gap-2 text-lg font-bold
          "
        >
          <BookOpenCheck
            size={22}
            className="text-indigo-500"
          />

          Continue reading
        </h2>

        <button
          type="button"
          className={
            btn +
            " text-indigo-600 dark:text-indigo-300"
          }
          onClick={() =>
            visit("Bookmarks")
          }
        >
          <Bookmark size={18} />

          Bookmarks
        </button>
      </div>

      {failed ? (
        <button
          type="button"
          className={btn}
          onClick={() =>
            retry((n) => n + 1)
          }
        >
          Reading history unavailable.
          Retry
        </button>
      ) : !data ? (
        <p className="mt-4 text-sm opacity-70">
          Loading reading history…
        </p>
      ) : (
        <div
          className="
            mt-4 flex flex-wrap
            items-center gap-4
          "
        >
          <div className="min-w-0 flex-[1_1_220px]">
            {last ? (
              <>
                <strong className="block break-words">
                  {last.title}
                </strong>

                <p className="mt-1 text-sm opacity-75">
                  {last.location}
                </p>

                <div
                  className="
                    mt-3 mb-1
                    flex flex-wrap
                    justify-between
                    gap-2 text-sm
                  "
                >
                  <span>
                    Page {last.page} of{" "}
                    {last.total}
                  </span>

                  <strong
                    className="
                      text-indigo-600
                      dark:text-indigo-300
                    "
                  >
                    {Math.round(
                      (
                        last.page /
                        last.total
                      ) * 100,
                    )}
                    %
                  </strong>
                </div>

                <progress
                  aria-label="Reading position"
                  className="
                    block h-2 w-full
                    accent-indigo-600
                  "
                  value={last.page}
                  max={last.total}
                />
              </>
            ) : (
              <p>
                Open a PDF to start reading.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="
                min-h-11 rounded-xl
                bg-indigo-600 px-5
                font-semibold text-white
                hover:bg-indigo-700
              "
              onClick={() =>
                last
                  ? visit(
                      "Continue reading",
                      last._id,
                    )
                  : visit("Browse")
              }
            >
              {last
                ? "Resume"
                : "Browse PDFs"}
            </button>

            {last && (
              <button
                type="button"
                className={btn}
                onClick={() =>
                  visit(
                    "Continue reading",
                  )
                }
              >
                View all
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}