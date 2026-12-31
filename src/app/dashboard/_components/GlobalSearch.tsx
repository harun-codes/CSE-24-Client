"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Search,
  X,
  ArrowUpRight,
  LoaderCircle,
} from "lucide-react";

import { api } from "@/lib/auth-api";

import { bank } from "./QuestionGallery";

import AcademicDocumentViewer, {
  type Preview,
} from "./AcademicDocumentViewer";

// ==========================================
// SEARCH CATEGORIES
// ==========================================

const groups = {
  course: "Courses",
  material: "Study materials",
  notice: "Notices",
  assignment: "Assignments",
  exam: "Exams",
  question: "Previous questions",
};

type Kind = keyof typeof groups;

// ==========================================
// TYPES
// ==========================================

export type Hit = {
  kind: Kind;
  id: string;
  title: string;
  subtitle?: string;
  path?: string;
  folderId?: string;
  version?: number;
  saved: boolean;
};

type Result = {
  rows: Hit[];
  total: number;
  more: boolean;
};

type Props = {
  browse: (target: string) => void;
};

// ==========================================
// GLOBAL SEARCH BUTTON
// ==========================================

export default function GlobalSearch({
  browse,
}: Props) {
  const [active, set] =
    useState(false);

  const [file, preview] =
    useState<Preview>();

  // ========================================
  // KEYBOARD SHORTCUT
  // ========================================

  useEffect(() => {
    function shortcut(
      event: KeyboardEvent,
    ) {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        event.altKey ||
        !(
          event.ctrlKey ||
          event.metaKey
        ) ||
        event.key.toLowerCase() !== "k"
      ) {
        return;
      }

      if (
        !active &&
        document.querySelector(
          "dialog[open]",
        )
      ) {
        return;
      }

      event.preventDefault();

      set(true);
    }

    window.addEventListener(
      "keydown",
      shortcut,
    );

    return () => {
      window.removeEventListener(
        "keydown",
        shortcut,
      );
    };
  }, [active]);

  return (
    <>
      <button
        type="button"
        aria-label="Global search"
        title="Search (Ctrl / ⌘ + K)"
        onClick={() => set(true)}
        className="
          inline-flex
          h-11 min-w-11
          items-center justify-center
          gap-3 rounded-xl
          hover:bg-indigo-50
          lg:border
          lg:border-slate-200
          lg:px-3
          dark:border-slate-700
          dark:hover:bg-slate-800
        "
      >
        <Search size={20} />

        <span className="hidden text-sm lg:inline">
          Search
        </span>

        <kbd className="hidden text-xs opacity-70 xl:inline">
          Ctrl K
        </kbd>
      </button>

      {active && (
        <SearchDialog
          browse={browse}
          close={() => set(false)}
          preview={preview}
        />
      )}

      {file && (
        <AcademicDocumentViewer
          file={file}
          close={() =>
            preview(undefined)
          }
        />
      )}
    </>
  );
}

// ==========================================
// SEARCH DIALOG
// ==========================================

function SearchDialog({
  browse,
  close,
  preview,
}: Props & {
  close: () => void;

  preview: (
    file: Preview,
  ) => void;
}) {
  const dialog =
    useRef<HTMLDialogElement>(null);

  const input =
    useRef<HTMLInputElement>(null);

  const pending =
    useRef<AbortController | null>(
      null,
    );

  const [text, type] =
    useState("");

  const [page, go] =
    useState(1);

  const [attempt, retry] =
    useState(0);

  const [data, show] =
    useState<Result>();

  const [error, fail] =
    useState("");

  const [opening, lock] =
    useState(false);

  const q = text.trim();

  const valid =
    q.replace(/\s/g, "").length >= 2;

  // ========================================
  // INITIALIZE MODAL
  // ========================================

  useEffect(() => {
    const node = dialog.current!;

    node.showModal();

    input.current?.focus();

    return () => {
      pending.current?.abort();

      node.close();
    };
  }, []);

  // ========================================
  // LIVE SEARCH WITH DEBOUNCE
  // ========================================

  useEffect(() => {
    if (!valid) return;

    let live = true;

    const timer =
      window.setTimeout(
        async () => {
          try {
            const params =
              new URLSearchParams({
                q,

                page: String(page),
              });

            const result =
              await api<Result>(
                "/study/discovery/search?" +
                  params,

                undefined,

                true,
              );

            if (live) {
              show(result);
            }
          } catch {
            if (live) {
              fail(
                "Search failed. Please try again.",
              );
            }
          }
        },
        350,
      );

    return () => {
      live = false;

      window.clearTimeout(timer);
    };
  }, [
    text,
    q,
    valid,
    page,
    attempt,
  ]);

  // ========================================
  // RESET SEARCH
  // ========================================

  function reset(
    value: string,
    number: number,
  ) {
    type(value);

    go(number);

    fail("");

    show(undefined);

    retry((n) => n + 1);

    input.current?.focus();
  }

  // ========================================
  // OPEN SEARCH RESULT
  // ========================================

  async function open(row: Hit) {
    if (opening) return;

    lock(true);

    fail("");

    const ctrl =
      new AbortController();

    pending.current = ctrl;

    try {
      // ====================================
      // PREVIOUS QUESTIONS
      // ====================================

      if (row.kind === "question") {
        if (!row.folderId) {
          throw Error();
        }

        const response = await bank(
          "/" +
            row.folderId +
            "/files/" +
            row.id,

          "GET",

          undefined,

          ctrl.signal,
        );

        const blob =
          await response.blob();

        if (ctrl.signal.aborted) {
          return;
        }

        if (
          !blob.size ||
          ![
            "application/pdf",
            "image/jpeg",
            "image/png",
            "image/webp",
          ].includes(blob.type)
        ) {
          throw Error();
        }

        preview({
          title: row.title,

          name: row.title,

          blob,
        });
      }

      // ====================================
      // COURSES
      // ====================================

      else if (row.kind === "course") {
        browse(
          "course:" + row.id,
        );
      }

      // ====================================
      // STUDY MATERIALS
      // ====================================

      else if (
        row.kind === "material"
      ) {
        const match =
          row.path?.match(
            /^\/study\/materials\/([a-f0-9]{24})\/([^/:?#]+)$/i,
          );

        if (!match) {
          throw Error();
        }

        browse(
          [
            "course",
            match[1],
            match[2],
            row.id,
          ].join(":"),
        );
      }

      // ====================================
      // NOTICE, ASSIGNMENT AND EXAM
      // ====================================

      else {
        if (!row.version) {
          throw Error();
        }

        const hash =
          "#notice/" +
          row.id +
          "/" +
          row.version;

        if (location.hash === hash) {
          window.dispatchEvent(
            new Event("hashchange"),
          );
        } else {
          location.hash = hash;
        }
      }

      close();
    } catch {
      if (!ctrl.signal.aborted) {
        lock(false);

        fail(
          "Could not open this item. Try again.",
        );
      }
    }
  }

  // ========================================
  // GROUP RESULTS
  // ========================================

  const sections = (
    Object.keys(groups) as Kind[]
  ).map((kind) => ({
    kind,

    rows:
      data?.rows.filter(
        (row) => row.kind === kind,
      ) ?? [],
  }));

  const first = sections.find(
    (section) => section.rows.length,
  )?.rows[0];

  const btn =
    "rounded-xl border px-3 py-2 text-sm font-semibold disabled:opacity-40 dark:border-slate-600";

  // ========================================
  // SEARCH MODAL UI
  // ========================================

  return (
    <dialog
      ref={dialog}
      aria-label="Search StudyMate"
      className="
        fixed inset-0 m-auto
        w-[94vw] max-w-2xl
        rounded-3xl bg-white
        p-0 text-slate-900
        shadow-2xl
        backdrop:bg-slate-950/50
        backdrop:backdrop-blur-sm
        dark:bg-[#19223b]
        dark:text-white
      "
      onCancel={(event) => {
        event.preventDefault();

        close();
      }}
      onClick={(event) => {
        if (
          event.target ===
          event.currentTarget
        ) {
          close();
        }
      }}
      onKeyDown={(event) => {
        if (
          event.key !== "ArrowDown" &&
          event.key !== "ArrowUp"
        ) {
          return;
        }

        const items = Array.from(
          event.currentTarget
            .querySelectorAll<HTMLButtonElement>(
              "[data-hit]",
            ),
        );

        if (
          !items.length ||
          opening
        ) {
          return;
        }

        event.preventDefault();

        const index =
          items.findIndex(
            (button) =>
              button ===
              document.activeElement,
          );

        const next =
          index +
          (
            event.key === "ArrowDown"
              ? 1
              : -1
          );

        if (
          next < 0 ||
          next >= items.length
        ) {
          input.current?.focus();
        } else {
          items[next]?.focus();
        }
      }}
    >
      <div className="flex max-h-[82dvh] flex-col">
        {/* SEARCH INPUT */}

        <div
          className="
            flex items-center
            gap-3 border-b p-4
            dark:border-slate-700
          "
        >
          <Search
            className="text-indigo-500"
          />

          <input
            ref={input}
            value={text}
            maxLength={100}
            readOnly={opening}
            aria-label="Search resources"
            placeholder="Search courses, files, notices…"
            className="
              min-w-0 flex-1
              bg-transparent
              text-base outline-none
            "
            onChange={(event) =>
              reset(
                event.target.value,
                1,
              )
            }
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.nativeEvent
                  .isComposing &&
                first
              ) {
                event.preventDefault();

                void open(first);
              }
            }}
          />

          <button
            type="button"
            aria-label="Close search"
            className="p-2"
            onClick={close}
          >
            <X />
          </button>
        </div>

        {/* SEARCH CONTENT */}

        <div className="min-h-0 overflow-y-auto p-4">
          {/* ERROR STATE */}

          {error && (
            <div
              role="alert"
              className="mb-3 text-rose-500"
            >
              {error}{" "}

              <button
                type="button"
                className={btn}
                onClick={() =>
                  reset(text, page)
                }
              >
                Retry
              </button>
            </div>
          )}

          {/* LOADING AND EMPTY STATE */}

          <div
            role="status"
            className="
              text-sm
              text-slate-500
              dark:text-slate-300
            "
          >
            {!valid ? (
              "Type at least 2 characters. Try CSE 259."
            ) : opening ? (
              "Opening…"
            ) : !data && !error ? (
              <span className="flex gap-2">
                <LoaderCircle
                  className="animate-spin"
                  size={18}
                />

                Searching…
              </span>
            ) : data ? (
              data.total ? (
                data.total + " results"
              ) : (
                "No matches found."
              )
            ) : null}
          </div>

          {/* GROUPED SEARCH RESULTS */}

          {sections.map(
            ({ kind, rows }) =>
              rows.length > 0 && (
                <section
                  key={kind}
                  className="mt-4"
                >
                  <h3
                    className="
                      mb-1 text-xs
                      font-bold uppercase
                      tracking-wide
                      text-indigo-600
                      dark:text-indigo-300
                    "
                  >
                    {groups[kind]}
                  </h3>

                  {rows.map((row) => (
                    <button
                      type="button"
                      data-hit
                      key={row.id}
                      disabled={opening}
                      onClick={() =>
                        void open(row)
                      }
                      className="
                        flex w-full
                        items-center
                        justify-between
                        gap-3 rounded-xl
                        p-3 text-left
                        hover:bg-indigo-50
                        focus-visible:ring-2
                        focus-visible:ring-indigo-500
                        dark:hover:bg-slate-700
                      "
                    >
                      <span
                        className="
                          min-w-0
                          break-words
                          font-semibold
                        "
                      >
                        {row.title}

                        <small
                          className="
                            block font-normal
                            opacity-70
                          "
                        >
                          {row.subtitle}
                        </small>
                      </span>

                      <ArrowUpRight
                        className="
                          shrink-0
                          text-indigo-500
                        "
                        size={18}
                      />
                    </button>
                  ))}
                </section>
              ),
          )}
        </div>

        {/* PAGINATION */}

        {data &&
          (page > 1 || data.more) && (
            <footer
              className="
                flex items-center
                justify-between
                border-t p-3
                dark:border-slate-700
              "
            >
              <button
                type="button"
                className={btn}
                disabled={
                  page === 1 ||
                  opening
                }
                onClick={() =>
                  reset(text, page - 1)
                }
              >
                Previous
              </button>

              <span>
                Page {page}
              </span>

              <button
                type="button"
                className={btn}
                disabled={
                  !data.more ||
                  opening
                }
                onClick={() =>
                  reset(text, page + 1)
                }
              >
                Next
              </button>
            </footer>
          )}
      </div>
    </dialog>
  );
}