"use client";

import { confirmStudy } from "@/lib/confirm-study";
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Bookmark,
  NotebookPen,
  Trash2,
  X,
  Save,
  ChevronRight,
} from "lucide-react";

import {
  api,
} from "@/lib/auth-api";

// ==========================================
// Types
// ==========================================

type Entry = {
  page: number;

  marked: boolean;

  note: string;
};

type Props = {
  path: string;

  page: number;

  total: number;

  jump: (n: number) => void;

  close: () => void;
};

// ==========================================
// Common Styles
// ==========================================

const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";

// ==========================================
// Page Tools
// ==========================================

export default function PageTools({
  path,
  page,
  total,
  jump,
  close,
}: Props) {
  const ref =
    useRef<HTMLDialogElement>(null);

  // Extract Material ID

  const id =
    new URLSearchParams(
      path.split("?")[1]
    ).get("pdf");

  const url =
    "/study/reading/" +
    encodeURIComponent(
      id ?? ""
    ) +
    "/pages";

  // ========================================
  // Component State
  // ========================================

  const [rows, set] =
    useState<Entry[]>();

  const [draft, edit] =
    useState("");

  const [busy, lock] =
    useState(false);

  const [message, msg] =
    useState("");

  const [attempt, retry] =
    useState(0);

  const current =
    rows?.find(
      (x) => x.page === page
    );

  const dirty =
    draft !==
    (current?.note ?? "");

  // ========================================
  // Modal Initialization
  // ========================================

  useEffect(() => {
    const dialog =
      ref.current!;

    dialog.showModal();

    return () => {
      dialog.close();
    };
  }, []);

  // ========================================
  // Load Saved Pages
  // ========================================

  useEffect(() => {
    let live = true;

    api<Entry[]>(
      url,

      undefined,

      true
    )
      .then((data) => {
        if (!Array.isArray(data)) {
          throw Error(
            "Unexpected response."
          );
        }

        if (!live) return;

        set(
          data.filter(
            (x) =>
              x.page >= 1 &&
              x.page <= total
          )
        );

        edit(
          data.find(
            (x) => x.page === page
          )?.note ?? ""
        );
      })

      .catch(() => {
        if (live) {
          msg(
            "Could not load your pages."
          );
        }
      });

    return () => {
      live = false;
    };
  }, [
    url,
    page,
    total,
    attempt,
  ]);

  // ========================================
  // Close or Jump
  // ========================================

  async function leave(
    n?: number
  ) {
    if (busy) return;

    if (
      dirty &&
      !await confirmStudy(
        "Discard unsaved changes?"
      )
    ) {
      return;
    }

    close();

    if (n !== undefined) {
      jump(n);
    }
  }

  // ========================================
  // Save Bookmark or Note
  // ========================================

  async function save(
    change:
      | {
          marked: boolean;
        }
      | {
          note: string;
        }
  ) {
    if (busy) return;

    lock(true);

    msg("Saving...");

    try {
      const x =
        await api<Entry>(
          url,

          {
            page,

            total,

            ...change,
          },

          true,

          "PATCH"
        );

      set((old) => {
        const rest =
          (old ?? []).filter(
            (y) =>
              y.page !== page
          );

        return x.marked || x.note
          ? [...rest, x]
          : rest;
      });

      if ("note" in change) {
        edit(x.note);

        msg(
          x.note
            ? "Note saved."
            : "Note deleted."
        );
      } else {
        msg(
          x.marked
            ? "Page bookmarked."
            : "Page bookmark removed."
        );
      }

    } catch {
      msg(
        "Save failed. Please retry."
      );

    } finally {
      lock(false);
    }
  }

  // ========================================
  // User Interface
  // ========================================

  return (
    <dialog
      ref={ref}

      aria-label="Page bookmarks and notes"

      onCancel={(e) => {
        e.preventDefault();

        leave();
      }}

      className="
        fixed inset-0 m-auto
        max-h-[90dvh]
        w-[94vw] max-w-lg
        overflow-auto
        rounded-2xl
        bg-white p-4
        text-slate-900
        shadow-xl
        backdrop:bg-black/60
        sm:p-6
        dark:bg-slate-900
        dark:text-white
      "
    >
      {/* Header */}

      <div
        className="
          flex items-center
          justify-between gap-2
        "
      >
        <div>

          <h2
            className="
              flex items-center
              gap-2 text-lg
              font-bold
            "
          >
            <NotebookPen
              size={22}

              className="text-indigo-500"
            />

            Pages & Notes
          </h2>

          <p
            className="
              mt-1 text-sm
              text-slate-500
              dark:text-slate-400
            "
          >
            Page {page} of {total}
          </p>

        </div>

        <button
          type="button"

          aria-label="Close page tools"

          disabled={busy}

          onClick={() => leave()}

          className="
            grid size-11
            shrink-0
            place-items-center
            rounded-xl
            bg-slate-100
            hover:bg-slate-200
            dark:bg-slate-800
            dark:hover:bg-slate-700
          "
        >
          <X size={20} />
        </button>

      </div>

      {/* Feedback */}

      <p
        role="status"

        className="
          my-3 text-sm
          font-medium
          text-indigo-600
          dark:text-indigo-300
        "
      >
        {message ||
          (!rows
            ? "Loading..."
            : "")}
      </p>

      {!rows ? (
        message && (
          <button
            type="button"

            className={btn}

            onClick={() => {
              msg("");

              retry(
                (n) => n + 1
              );
            }}
          >
            Retry
          </button>
        )
      ) : (
        <>
          {/* Page Bookmark */}

          <button
            type="button"

            disabled={busy}

            aria-pressed={
              !!current?.marked
            }

            onClick={() =>
              save({
                marked:
                  !current?.marked,
              })
            }

            className={
              "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:opacity-50 " +
              (
                current?.marked
                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                  : "bg-indigo-600 text-white hover:bg-indigo-700"
              )
            }
          >
            <Bookmark
              size={19}

              fill={
                current?.marked
                  ? "currentColor"
                  : "none"
              }
            />

            {current?.marked
              ? "Remove page bookmark"
              : "Bookmark this page"}
          </button>

          {/* Personal Note */}

          <label
            className="
              mt-5 block
              font-semibold
            "
          >
            My note

            <textarea
              rows={5}

              maxLength={2000}

              value={draft}

              disabled={busy}

              placeholder="Write a note for this page..."

              className="
                mt-2 block
                w-full
                resize-y
                rounded-xl
                border
                border-slate-300
                bg-transparent
                p-3
                text-base
                font-normal
                outline-none
                transition
                focus:border-indigo-500
                focus:ring-2
                focus:ring-indigo-500/20
                dark:border-slate-600
              "

              onChange={(e) => {
                edit(e.target.value);

                msg("");
              }}
            />
          </label>

          {/* Character Counter */}

          <div
            className="
              mt-1 flex
              items-center
              justify-between
              gap-2 text-xs
              text-slate-500
              dark:text-slate-400
            "
          >
            <span>
              {dirty
                ? "Unsaved changes"
                : "Personal note"}
            </span>

            <span>
              {draft.length}/2000
            </span>
          </div>

          {/* Note Actions */}

          <div
            className="
              mt-3 flex
              flex-wrap gap-2
            "
          >
            <button
              type="button"

              className={btn}

              disabled={
                busy ||
                !dirty ||
                !draft.trim()
              }

              onClick={() =>
                save({
                  note: draft.trim(),
                })
              }
            >
              <Save size={17} />

              {current?.note
                ? "Update note"
                : "Save note"}
            </button>

            {current?.note && (
              <button
                type="button"

                disabled={busy}

                className="
                  inline-flex
                  min-h-11
                  items-center
                  justify-center
                  gap-2 rounded-xl
                  bg-rose-50
                  px-4 text-sm
                  font-semibold
                  text-rose-600
                  hover:bg-rose-100
                  dark:bg-rose-950
                  dark:text-rose-300
                "

                onClick={async () => {
                  if (
                    await confirmStudy(
                      "Delete this note and any unsaved edits?"
                    )
                  ) {
                    void save({
                      note: "",
                    });
                  }
                }}
              >
                <Trash2 size={17} />

                Delete note
              </button>
            )}
          </div>

          {/* Saved Pages List */}

          <h3
            className="
              mt-6 border-t
              border-slate-200
              pt-4 font-bold
              dark:border-slate-700
            "
          >
            Saved pages ({rows.length})
          </h3>

          {!rows.length && (
            <p
              className="
                mt-3 text-sm
                text-slate-500
                dark:text-slate-400
              "
            >
              No bookmarks or notes yet.
            </p>
          )}

          {[...rows]
            .sort(
              (a, b) =>
                a.page - b.page
            )
            .map((x) => (
              <button
                type="button"

                key={x.page}

                disabled={busy}

                onClick={() =>
                  leave(x.page)
                }

                className={
                  "mt-2 flex min-h-12 w-full items-center gap-3 rounded-xl border p-3 text-left transition hover:border-indigo-500 " +
                  (
                    x.page === page
                      ? "border-indigo-400 bg-indigo-50 dark:bg-indigo-950"
                      : "border-slate-200 dark:border-slate-700"
                  )
                }
              >
                {x.marked ? (
                  <Bookmark
                    size={19}

                    fill="currentColor"

                    className="
                      shrink-0
                      text-amber-500
                    "
                  />
                ) : (
                  <NotebookPen
                    size={19}

                    className="
                      shrink-0
                      text-indigo-500
                    "
                  />
                )}

                <span className="min-w-0 flex-1">

                  <strong className="block text-sm">
                    Page {x.page}
                  </strong>

                  {x.note && (
                    <span
                      className="
                        mt-1 block
                        truncate text-sm
                        text-slate-500
                        dark:text-slate-300
                      "
                    >
                      {x.note}
                    </span>
                  )}

                </span>

                <ChevronRight
                  size={18}

                  className="shrink-0"
                />
              </button>
            ))}
        </>
      )}
    </dialog>
  );
}
