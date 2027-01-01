"use client";

import { confirmStudy } from "@/lib/confirm-study";
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  NotebookPen,
  History,
  Pencil,
  Trash2,
  BookOpen,
  RotateCcw,
  RefreshCw,
} from "lucide-react";

import {
  api,
} from "@/lib/auth-api";

import StudentPdfViewer
  from "./StudentPdfViewer";

// ==========================================
// Types
// ==========================================

type Item = {
  _id: string;

  title: string;

  location: string;

  path: string;

  bytes: number;

  page: number;

  total?: number;

  readAt?: number;

  note?: string;
};

// ==========================================
// Styles
// ==========================================

const box =
  "min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-[#19223b]";

const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

const primary =
  btn +
  " bg-indigo-600 text-white hover:bg-indigo-700";

const secondary =
  btn +
  " bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700";

const danger =
  btn +
  " text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950";

const field =
  "min-h-11 min-w-0 rounded-xl border border-slate-300 bg-white p-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-900";

const root =
  "/study/reading";

// ==========================================
// Personal Library
// ==========================================

export default function PersonalLibrary({
  notes,
}: {
  notes: boolean;
}) {
  const [rows, set] =
    useState<Item[]>();

  const [error, fail] =
    useState(false);

  const [version, reload] =
    useState(0);

  const [query, search] =
    useState("");

  const [order, sort] =
    useState(
      notes ? "title" : "recent"
    );

  const [editing, edit] =
    useState<Item>();

  const [draft, type] =
    useState("");

  const [pdf, open] =
    useState<Item>();

  const [busy, lock] =
    useState(false);

  const [notice, msg] =
    useState("");

  const queue =
    useRef(Promise.resolve());

  const failed =
    useRef(false);

  // ========================================
  // Refresh Data
  // ========================================

  async function refresh() {
    fail(false);

    set(undefined);

    reload((n) => n + 1);
  }

  // ========================================
  // Load Notes or History
  // ========================================

  useEffect(() => {
    let live = true;

    api<Item[]>(
      notes
        ? root + "/notes"
        : root,

      undefined,

      true
    )
      .then((data) => {
        if (!Array.isArray(data)) {
          throw Error(
            "Unexpected response."
          );
        }

        if (live) {
          set(
            data.filter(
              (x) =>
                notes
                  ? !!x.note
                  : x.page > 0
            )
          );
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
  }, [
    notes,
    version,
  ]);

  // ========================================
  // Shared API Update
  // ========================================

  async function change(
    path: string,

    body: object,

    success: string
  ) {
    if (busy) return;

    lock(true);

    msg("");

    try {
      await api(
        path,

        body,

        true,

        "PATCH"
      );

      edit(undefined);

      msg(success);

      refresh();

    } catch {
      msg(
        "Could not save. Check your connection or refresh if the record changed."
      );

    } finally {
      lock(false);
    }
  }

  // ========================================
  // Edit or Delete Note
  // ========================================

  async function note(
    x: Item,

    remove = false
  ) {
    if (
      remove &&

      !await confirmStudy(
        "Delete your note on page " +
          x.page +
          "?"
      )
    ) {
      return;
    }

    void change(
      root +
        "/" +
        x._id +
        "/notes",

      {
        page: x.page,

        previous: x.note,

        note: remove
          ? ""
          : draft.trim(),
      },

      remove
        ? "Note deleted."
        : "Note updated."
    );
  }

  // ========================================
  // History Management
  // ========================================

  async function history(
    action:
      | "reset"
      | "remove"
      | "clear",

    x?: Item
  ) {
    const question =
      action === "clear"
        ? "Clear all your reading history, including hidden PDFs?"

        : action === "reset"
          ? "Reset " +
            x?.title +
            " to page 1?"

          : "Remove " +
            x?.title +
            " from reading history?";

    if (
      !await confirmStudy(
        question +
          " Notes and bookmarks will stay."
      )
    ) {
      return;
    }

    void change(
      root + "/history/actions",

      {
        action,

        id: x?._id,

        confirm: true,
      },

      "Reading history updated."
    );
  }

  // ========================================
  // Reading Progress
  // ========================================

  function savePage(
    x: Item,

    page: number,

    total: number
  ) {
    queue.current =
      queue.current.then(
        async () => {
          try {
            await api(
              root + "/" + x._id,

              {
                page,
                total,
              },

              true,

              "PATCH"
            );

          } catch {
            failed.current = true;
          }
        }
      );
  }

  // ========================================
  // Close PDF Viewer
  // ========================================

  async function close() {
    open(undefined);

    lock(true);

    msg(
      "Updating reading history..."
    );

    await queue.current;

    msg(
      failed.current
        ? "Some reading progress could not be saved."
        : ""
    );

    failed.current = false;

    lock(false);

    refresh();
  }

  // ========================================
  // Search
  // ========================================

  const terms = query
    .normalize("NFC")
    .toLowerCase()
    .trim()
    .split(/\s+/);

  const list = (rows ?? []).filter(
    (x) => {
      const text = [
        x.title,

        x.location,

        x.note,

        x.page,
      ]
        .join(" ")
        .normalize("NFC")
        .toLowerCase();

      return terms.every(
        (t) => text.includes(t)
      );
    }
  );

  // ========================================
  // Sorting
  // ========================================

  list.sort((a, b) => {
    if (order === "title") {
      return (
        a.title.localeCompare(
          b.title,

          "en",

          {
            numeric: true,
          }
        ) ||

        a.page - b.page
      );
    }

    if (order === "page") {
      return a.page - b.page;
    }

    return (
      (
        (b.readAt ?? 0) -
        (a.readAt ?? 0)
      ) *
      (
        order === "old"
          ? -1
          : 1
      )
    );
  });

  // ========================================
  // UI
  // ========================================

  return (
    <section
      className="
        min-w-0 space-y-4
        pb-24
        [overflow-wrap:anywhere]
      "
    >
      {/* Page Heading */}

      <div>
        <h2
          className="
            flex items-center
            gap-3 text-2xl
            font-bold
          "
        >
          {notes ? (
            <NotebookPen
              className="text-indigo-500"
            />
          ) : (
            <History
              className="text-indigo-500"
            />
          )}

          {notes
            ? "My notes"
            : "Reading history"}
        </h2>

        <p
          className="
            mt-2 text-sm
            text-slate-500
            dark:text-slate-400
          "
        >
          {notes
            ? "Your personal notes from published PDFs."
            : "Manage your recently opened PDFs and reading progress."}
        </p>
      </div>

      {/* Feedback */}

      {notice && (
        <p
          role="status"

          className="
            rounded-xl
            bg-indigo-50
            px-4 py-3
            text-sm
            text-indigo-700
            dark:bg-indigo-950
            dark:text-indigo-300
          "
        >
          {notice}
        </p>
      )}

      {/* Error State */}

      {error ? (
        <div className={box}>
          <p className="mb-3">
            Could not load your data.
          </p>

          <button
            type="button"

            className={primary}

            onClick={refresh}
          >
            Retry
          </button>
        </div>
      ) : !rows ? (

        /* Loading */

        <div
          role="status"

          className="space-y-3"
        >
          <span className="sr-only">
            Loading...
          </span>

          {[1, 2, 3].map((i) => (
            <div
              key={i}

              className="
                h-28 rounded-2xl
                bg-slate-200
                motion-safe:animate-pulse
                dark:bg-slate-800
              "
            />
          ))}
        </div>
      ) : (
        <>
          {/* Search and Sorting */}

          <div
            className={
              box +
              " flex flex-wrap items-center gap-3"
            }
          >
            <input
              type="search"

              aria-label="Search"

              className={
                field +
                " flex-[1_1_220px]"
              }

              placeholder={
                notes
                  ? "Search notes, PDFs, courses or pages"
                  : "Search PDFs or courses"
              }

              disabled={!!editing}

              value={query}

              onChange={(e) =>
                search(e.target.value)
              }
            />

            <select
              className={field}

              aria-label="Sort"

              value={order}

              onChange={(e) =>
                sort(e.target.value)
              }
            >
              {!notes && (
                <option value="recent">
                  Recently read
                </option>
              )}

              {!notes && (
                <option value="old">
                  Oldest first
                </option>
              )}

              <option value="title">
                PDF title
              </option>

              <option value="page">
                Page number
              </option>
            </select>

            <button
              type="button"

              className={secondary}

              disabled={
                busy || !!editing
              }

              onClick={refresh}
            >
              <RefreshCw size={16} />

              Refresh
            </button>

            {!notes && (
              <button
                type="button"

                className={danger}

                disabled={busy}

                onClick={() =>
                  history("clear")
                }
              >
                <Trash2 size={16} />

                Clear all history
              </button>
            )}
          </div>

          {/* Counter */}

          <p
            aria-live="polite"

            className="
              text-sm font-semibold
              text-slate-600
              dark:text-slate-300
            "
          >
            {notes
              ? "Notes"
              : "Reading history"}

            {" "}({list.length} of {rows.length})
          </p>

          {/* Empty State */}

          {!list.length && (
            <div
              className={
                box +
                " py-10 text-center"
              }
            >
              {notes ? (
                <NotebookPen
                  size={38}

                  className="mx-auto mb-3 text-slate-400"
                />
              ) : (
                <History
                  size={38}

                  className="mx-auto mb-3 text-slate-400"
                />
              )}

              <p>
                {rows.length
                  ? "No matches."

                  : notes
                    ? "No notes yet. Open a PDF and choose Pages & Notes."

                    : "No reading history yet."}
              </p>
            </div>
          )}

          {/* Notes and History Cards */}

          {list.map((x) => (
            <article
              className={
                box +
                " space-y-3 transition hover:border-indigo-300"
              }

              key={
                x._id +
                ":" +
                x.page
              }
            >
              <h3
                className="
                  break-words
                  font-bold
                "
              >
                {x.title}
              </h3>

              <div
                className="
                  flex flex-wrap
                  items-center gap-2
                "
              >
                <span
                  className="
                    rounded-lg
                    bg-indigo-50
                    px-3 py-1
                    text-xs font-semibold
                    text-indigo-700
                    dark:bg-indigo-950
                    dark:text-indigo-300
                  "
                >
                  {x.location}
                </span>

                <span
                  className="
                    text-sm
                    text-slate-500
                    dark:text-slate-400
                  "
                >
                  Page {x.page}

                  {!notes &&
                    " of " + x.total}
                </span>
              </div>

              {/* Note Editor */}

              {editing === x ? (
                <div className="space-y-2">

                  <textarea
                    aria-label="Edit note"

                    className={
                      field +
                      " w-full"
                    }

                    rows={5}

                    maxLength={2000}

                    value={draft}

                    disabled={busy}

                    onChange={(e) =>
                      type(e.target.value)
                    }
                  />

                  <p className="text-right text-xs opacity-70">
                    {draft.length}/2000
                  </p>

                  <div className="flex flex-wrap gap-2">

                    <button
                      type="button"

                      className={primary}

                      disabled={
                        busy ||
                        !draft.trim() ||
                        draft.trim() === x.note
                      }

                      onClick={() =>
                        note(x)
                      }
                    >
                      Save changes
                    </button>

                    <button
                      type="button"

                      className={secondary}

                      disabled={busy}

                      onClick={() =>
                        edit(undefined)
                      }
                    >
                      Cancel
                    </button>

                  </div>
                </div>
              ) : (
                <>
                  {/* Note Content */}

                  {notes ? (
                    <div
                      className="
                        whitespace-pre-wrap
                        rounded-xl
                        bg-amber-50
                        p-4
                        leading-7
                        text-slate-800
                        [overflow-wrap:anywhere]
                        dark:bg-slate-800
                        dark:text-slate-100
                      "
                    >
                      {x.note}
                    </div>
                  ) : (
                    <>
                      {/* Reading Progress */}

                      <div>
                        <div className="mb-1 flex justify-between text-sm">

                          <span>
                            Reading progress
                          </span>

                          <strong className="text-indigo-600 dark:text-indigo-300">
                            {x.total
                              ? Math.round(
                                  x.page /
                                  x.total *
                                  100
                                )
                              : 0}%
                          </strong>

                        </div>

                        <progress
                          aria-label="Reading position"

                          className="
                            block h-2 w-full
                            accent-indigo-600
                          "

                          value={x.page}

                          max={x.total}
                        />
                      </div>

                      <p
                        className="
                          text-sm
                          text-slate-500
                          dark:text-slate-400
                        "
                      >
                        {x.readAt
                          ? "Last read · " +
                            new Date(
                              x.readAt
                            ).toLocaleString()
                          : ""}
                      </p>
                    </>
                  )}

                  {/* Actions */}

                  <fieldset
                    className="
                      flex min-w-0
                      flex-wrap gap-2
                    "

                    disabled={
                      busy || !!editing
                    }
                  >
                    <button
                      type="button"

                      className={primary}

                      onClick={() => {
                        msg("");

                        open(x);
                      }}
                    >
                      <BookOpen size={17} />

                      {notes
                        ? "Open page"
                        : "Resume"}
                    </button>

                    {notes ? (
                      <>
                        <button
                          type="button"

                          className={secondary}

                          onClick={() => {
                            edit(x);

                            type(x.note ?? "");

                            msg("");
                          }}
                        >
                          <Pencil size={16} />

                          Edit
                        </button>

                        <button
                          type="button"

                          className={danger}

                          onClick={() =>
                            note(x, true)
                          }
                        >
                          <Trash2 size={16} />

                          Delete note
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"

                          className={secondary}

                          onClick={() =>
                            history(
                              "reset",
                              x
                            )
                          }
                        >
                          <RotateCcw size={16} />

                          Reset to page 1
                        </button>

                        <button
                          type="button"

                          className={danger}

                          onClick={() =>
                            history(
                              "remove",
                              x
                            )
                          }
                        >
                          <Trash2 size={16} />

                          Remove
                        </button>
                      </>
                    )}
                  </fieldset>
                </>
              )}
            </article>
          ))}
        </>
      )}

      {/* Existing PDF Viewer */}

      {pdf && (
        <StudentPdfViewer

          path={
            pdf.path +
            "?pdf=" +
            encodeURIComponent(pdf._id)
          }

          title={pdf.title}

          bytes={pdf.bytes}

          start={pdf.page}

          close={close}

          progress={(p, n) =>
            savePage(
              pdf,
              p,
              n
            )
          }
        />
      )}
    </section>
  );
}
