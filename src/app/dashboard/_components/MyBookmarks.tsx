"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Bookmark,
  RefreshCw,
} from "lucide-react";

import { api } from "@/lib/auth-api";

import type { Hit } from "./GlobalSearch";

import BookmarkButton from "./BookmarkButton";

import {
  bank,
  btn,
  card,
} from "./QuestionGallery";

import AcademicDocumentViewer, {
  type Preview,
} from "./AcademicDocumentViewer";

// ==========================================
// BOOKMARK CATEGORIES
// ==========================================

const names = {
  material: "Study material",

  notice: "Notice",

  assignment: "Assignment",

  exam: "Exam",

  question: "Previous question",
};

// ==========================================
// TYPES
// ==========================================

type Item = Hit & {
  kind: keyof typeof names;

  savedAt: number;
};

type List = {
  rows: Item[];

  total: number;

  more: boolean;
};

// ==========================================
// MY BOOKMARKS
// ==========================================

export default function MyBookmarks({
  browse,
}: {
  browse: (id: string) => void;
}) {
  const [page, go] =
    useState(1);

  const [tick, refresh] =
    useState(0);

  const [data, set] =
    useState<List>();

  const [error, fail] =
    useState("");

  const [file, preview] =
    useState<Preview>();

  const [busy, lock] =
    useState(false);

  const pending =
    useRef<AbortController | null>(
      null,
    );

  const reload = () =>
    refresh((n) => n + 1);

  // ========================================
  // LOAD BOOKMARKS
  // ========================================

  useEffect(() => {
    let live = true;

    fail("");

    set(undefined);

    api<List>(
      "/study/discovery/bookmarks?page=" +
        page,

      undefined,

      true,
    )
      .then((result) => {
        if (!live) return;

        const last = Math.max(
          1,
          Math.ceil(
            result.total / 20,
          ),
        );

        if (page > last) {
          go(last);
        } else {
          set(result);
        }
      })
      .catch(() => {
        if (live) {
          fail(
            "Could not load bookmarks. Please refresh.",
          );
        }
      });

    return () => {
      live = false;
    };
  }, [page, tick]);

  // ========================================
  // CLEANUP
  // ========================================

  useEffect(() => {
    return () => {
      pending.current?.abort();
    };
  }, []);

  // ========================================
  // OPEN BOOKMARK
  // ========================================

  async function open(row: Item) {
    if (busy) return;

    const ctrl =
      new AbortController();

    pending.current = ctrl;

    lock(true);

    fail("");

    try {
      // ====================================
      // STUDY MATERIAL
      // ====================================

      if (row.kind === "material") {
        const parts =
          row.path?.match(
            /^\/study\/materials\/([a-f0-9]{24})\/([^/:?#]+)$/i,
          );

        if (!parts) {
          throw Error();
        }

        browse(
          [
            "course",
            parts[1],
            parts[2],
            row.id,
          ].join(":"),
        );
      }

      // ====================================
      // PREVIOUS QUESTIONS
      // ====================================

      else if (
        row.kind === "question"
      ) {
        if (!row.folderId) {
          throw Error();
        }

        const response =
          await bank(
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

        if (!ctrl.signal.aborted) {
          preview({
            title: row.title,

            name: row.title,

            blob,
          });
        }
      }

      // ====================================
      // NOTICE / ASSIGNMENT / EXAM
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

        if (
          location.hash === hash
        ) {
          window.dispatchEvent(
            new Event(
              "hashchange",
            ),
          );
        } else {
          location.hash = hash;
        }
      }
    } catch {
      if (!ctrl.signal.aborted) {
        fail(
          "Unable to open this item. Refresh and try again.",
        );
      }
    } finally {
      if (!ctrl.signal.aborted) {
        lock(false);
      }
    }
  }

  // ========================================
  // UI
  // ========================================

  return (
    <section className="space-y-4 pb-24">
      {/* HEADER */}

      <header
        className={
          card +
          " flex flex-wrap items-center justify-between gap-3"
        }
      >
        <h2
          className="
            flex items-center
            gap-2 text-xl font-bold
          "
        >
          <Bookmark
            className="text-indigo-500"
          />

          My Bookmarks

          {data &&
            " (" + data.total + ")"}
        </h2>

        <div className="flex gap-2">
          <button
            type="button"
            className={btn}
            onClick={() => browse("")}
          >
            Browse PDFs
          </button>

          <button
            type="button"
            className={btn}
            aria-label="Refresh bookmarks"
            disabled={busy}
            onClick={reload}
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </header>

      {/* ERROR */}

      {error && (
        <p
          role="alert"
          className="text-rose-500"
        >
          {error}
        </p>
      )}

      {/* LOADING */}

      {!error &&
        (!data || busy) && (
          <p role="status">
            {busy
              ? "Opening…"
              : "Loading bookmarks…"}
          </p>
        )}

      {/* EMPTY STATE */}

      {data?.total === 0 && (
        <div
          className={
            card +
            " py-12 text-center"
          }
        >
          <Bookmark
            size={42}
            className="
              mx-auto mb-4
              text-indigo-500
            "
          />

          <h3 className="text-lg font-bold">
            No bookmarks yet
          </h3>

          <p className="mt-2 text-sm opacity-70">
            Use Save to keep an item here.
          </p>
        </div>
      )}

      {/* BOOKMARK CARDS */}

      {data?.rows.map((row) => (
        <article
          key={
            row.kind +
            ":" +
            row.id
          }
          className={
            card +
            " flex flex-wrap items-center justify-between gap-3"
          }
        >
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void open(row)
            }
            className="
              min-w-0 flex-1
              basis-52 break-words
              text-left
              hover:text-indigo-500
            "
          >
            <span
              className="
                inline-block
                rounded-lg
                bg-indigo-50
                px-3 py-1
                text-xs font-semibold
                uppercase
                text-indigo-600
                dark:bg-indigo-950
                dark:text-indigo-300
              "
            >
              {names[row.kind]}
            </span>

            <strong
              className="
                my-2 block
                text-base
              "
            >
              {row.title}
            </strong>

            <span
              className="
                text-sm opacity-75
              "
            >
              {row.subtitle}
            </span>
          </button>

          <BookmarkButton
            kind={row.kind}
            id={row.id}
            title={row.title}
            removed={reload}
          />
        </article>
      ))}

      {/* PAGINATION */}

      {data &&
        (page > 1 || data.more) && (
          <div
            className="
              flex items-center
              justify-between gap-3
            "
          >
            <button
              type="button"
              className={btn}
              disabled={
                busy ||
                page === 1
              }
              onClick={() =>
                go(page - 1)
              }
            >
              Previous
            </button>

            <span className="text-sm">
              Page {page}
            </span>

            <button
              type="button"
              className={btn}
              disabled={
                busy ||
                !data.more
              }
              onClick={() =>
                go(page + 1)
              }
            >
              Next
            </button>
          </div>
        )}

      {/* QUESTION VIEWER */}

      {file && (
        <AcademicDocumentViewer
          file={file}
          close={() =>
            preview(undefined)
          }
        />
      )}
    </section>
  );
}