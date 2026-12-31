"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  LoaderCircle,
  PanelsTopLeft,
} from "lucide-react";

import type {
  PDFDocumentProxy,
  RenderTask,
} from "pdfjs-dist";

// ==========================================
// TYPES
// ==========================================

export type SearchHit = {
  page: number;

  text: string;

  x: number;

  y: number;

  width: number;

  height: number;
};

type SearchProps = {
  doc: PDFDocumentProxy;

  close: () => void;

  select: (hit: SearchHit) => void;
};

type ThumbnailProps = {
  doc: PDFDocumentProxy;

  page: number;

  jump: (page: number) => void;

  close: () => void;
};

// ==========================================
// STYLES
// ==========================================

const btn =
  "inline-flex min-h-10 items-center " +
  "justify-center gap-2 rounded-xl " +
  "bg-indigo-600 px-3 text-sm font-semibold " +
  "text-white hover:bg-indigo-700 " +
  "disabled:cursor-not-allowed " +
  "disabled:opacity-40";

const icon =
  "inline-flex size-10 shrink-0 " +
  "items-center justify-center rounded-xl " +
  "border border-slate-200 bg-white " +
  "text-slate-700 hover:bg-indigo-50 " +
  "disabled:opacity-40 " +
  "dark:border-slate-700 dark:bg-slate-800 " +
  "dark:text-slate-200 dark:hover:bg-indigo-950";

// ==========================================
// NORMALIZE SEARCH TEXT
// ==========================================

function normalize(text: string) {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/\s+/gu, " ");
}

// ==========================================
// PDF TEXT SEARCH
// ==========================================

export function ReaderSearch({
  doc,
  close,
  select,
}: SearchProps) {
  const input =
    useRef<HTMLInputElement>(null);

  const generation =
    useRef(0);

  const [query, setQuery] =
    useState("");

  const [hits, setHits] =
    useState<SearchHit[]>([]);

  const [active, setActive] =
    useState(-1);

  const [busy, setBusy] =
    useState(false);

  const [scanned, setScanned] =
    useState(0);

  const [message, setMessage] =
    useState("");

  useEffect(() => {
    input.current?.focus();

    return () => {
      generation.current++;
    };
  }, []);

  // ========================================
  // SEARCH PDF DOCUMENT
  // ========================================

  async function searchPdf() {
    const keyword =
      normalize(query).trim();

    if (!keyword) {
      setMessage(
        "Enter a word or phrase."
      );

      return;
    }

    const run =
      ++generation.current;

    setBusy(true);

    setHits([]);

    setActive(-1);

    setScanned(0);

    setMessage("");

    const results: SearchHit[] = [];

    let failedPages = 0;

    let readablePages = 0;

    try {
      for (
        let number = 1;
        number <= doc.numPages;
        number++
      ) {
        if (
          run !== generation.current
        ) {
          return;
        }

        try {
          const page =
            await doc.getPage(number);

          if (
            run !== generation.current
          ) {
            return;
          }

          const content =
            await page.getTextContent();

          if (
            run !== generation.current
          ) {
            return;
          }

          const viewport =
            page.getViewport({
              scale: 1,
            });

          let text = "";

          const segments: {
            start: number;
            end: number;
            x: number;
            y: number;
            width: number;
            height: number;
          }[] = [];

          for (
            const item of content.items
          ) {
            if (!("str" in item)) {
              continue;
            }

            const value =
              normalize(item.str);

            if (!value) {
              if (
                item.hasEOL &&
                !text.endsWith(" ")
              ) {
                text += " ";
              }

              continue;
            }

            const start =
              text.length;

            text += value;

            const point =
              viewport.convertToViewportPoint(
                item.transform[4],
                item.transform[5]
              );

            const x =
              (point[0] ?? 0) /
              viewport.width;

            const height =
              Math.max(
                item.height,
                5
              ) / viewport.height;

            const y =
              (point[1] ?? 0) /
                viewport.height -
              height;

            segments.push({
              start,

              end: text.length,

              x,

              y,

              width:
                item.width /
                viewport.width,

              height,
            });

            if (
              item.hasEOL &&
              !text.endsWith(" ")
            ) {
              text += " ";
            }
          }

          if (text.trim()) {
            readablePages++;
          }

          // ==================================
          // FIND ALL MATCHES
          // ==================================

          let offset = 0;

          while (
            offset < text.length
          ) {
            const index =
              text.indexOf(
                keyword,
                offset
              );

            if (index === -1) {
              break;
            }

            const segment =
              segments.find(
                (entry) =>
                  index >= entry.start &&
                  index < entry.end
              );

            if (segment) {
              const length =
                Math.max(
                  1,
                  segment.end -
                    segment.start
                );

              const relative =
                (
                  index -
                  segment.start
                ) / length;

              const matchLength =
                Math.min(
                  keyword.length,

                  segment.end - index
                );

              results.push({
                page: number,

                text:
                  text
                    .slice(
                      Math.max(
                        0,
                        index - 25
                      ),

                      index +
                        keyword.length +
                        35
                    )
                    .trim(),

                x:
                  segment.x +
                  segment.width *
                    relative,

                y: segment.y,

                width:
                  segment.width *
                  matchLength /
                  length,

                height:
                  segment.height,
              });
            }

            offset =
              index +
              keyword.length;

            // Avoid unlimited search results.

            if (
              results.length >= 2000
            ) {
              break;
            }
          }
        } catch {
          failedPages++;
        }

        if (
          run !== generation.current
        ) {
          return;
        }

        setScanned(number);

        // Update search results progressively.

        if (
          number % 5 === 0 ||
          number === doc.numPages
        ) {
          setHits([...results]);

          await new Promise<void>(
            (resolve) =>
              setTimeout(resolve, 0)
          );
        }

        if (
          results.length >= 2000
        ) {
          break;
        }
      }

      if (
        run !== generation.current
      ) {
        return;
      }

      setHits([...results]);

      if (results.length) {
        setActive(0);

        select(results[0]!);

        if (
          results.length >= 2000
        ) {
          setMessage(
            "Showing the first 2,000 matches."
          );
        } else if (failedPages) {
          setMessage(
            failedPages +
              " pages could not be searched."
          );
        }
      } else if (
        failedPages === doc.numPages
      ) {
        setMessage(
          "Could not search this PDF."
        );
      } else if (!readablePages) {
        setMessage(
          "No searchable text. This PDF may contain scanned images."
        );
      } else {
        setMessage(
          failedPages
            ? "No matches in the searchable pages."
            : "No matches found."
        );
      }
    } finally {
      if (
        run === generation.current
      ) {
        setBusy(false);
      }
    }
  }

  // ========================================
  // NAVIGATE SEARCH RESULTS
  // ========================================

  function move(
    direction: 1 | -1
  ) {
    if (!hits.length) {
      return;
    }

    const next =
      active < 0
        ? 0
        : (
            active +
            direction +
            hits.length
          ) % hits.length;

    setActive(next);

    select(hits[next]!);
  }

  function stopSearch() {
    generation.current++;

    setBusy(false);

    setMessage("Search stopped.");

    if (
      hits.length &&
      active < 0
    ) {
      setActive(0);

      select(hits[0]!);
    }
  }

  return (
    <section
      aria-label="Search inside PDF"

      className="
        shrink-0 space-y-2
        border-b border-slate-200
        bg-indigo-50/70 px-3 py-2
        dark:border-slate-700
        dark:bg-slate-900
      "
    >
      <div
        className="
          flex flex-wrap
          items-center gap-2
        "
      >
        <label
          className="
            flex min-h-11
            min-w-0 flex-[1_1_180px]
            items-center gap-2
            rounded-xl border
            border-slate-300
            bg-white px-3
            focus-within:ring-2
            focus-within:ring-indigo-500
            dark:border-slate-600
            dark:bg-slate-800
          "
        >
          <Search
            size={18}
            className="shrink-0 text-indigo-500"
          />

          <input
            ref={input}

            type="search"

            aria-label="Find text in PDF"

            placeholder="Search inside PDF…"

            value={query}

            maxLength={150}

            onChange={(event) => {
              generation.current++;

              setQuery(
                event.target.value
              );

              setHits([]);

              setActive(-1);

              setBusy(false);

              setMessage("");
            }}

            onKeyDown={(event) => {
              if (
                event.key === "Enter"
              ) {
                event.preventDefault();

                if (busy) return;

                if (hits.length) {
                  move(
                    event.shiftKey
                      ? -1
                      : 1
                  );
                } else {
                  void searchPdf();
                }
              }

              if (
                event.key === "Escape"
              ) {
                event.preventDefault();

                event.stopPropagation();

                close();
              }
            }}

            className="
              min-w-0 flex-1
              bg-transparent
              text-base outline-none
            "
          />
        </label>

        <button
          type="button"

          className={btn}

          onClick={() => {
            if (busy) {
              stopSearch();
            } else {
              void searchPdf();
            }
          }}
        >
          {busy ? (
            <>
              <LoaderCircle
                size={17}
                className="animate-spin"
              />

              Stop
            </>
          ) : (
            "Search"
          )}
        </button>

        <span
          aria-live="polite"

          className="
            min-w-12 text-center
            text-sm font-semibold
            tabular-nums
          "
        >
          {active + 1} / {hits.length}
        </span>

        <button
          type="button"

          className={icon}

          aria-label="Previous match"

          disabled={
            !hits.length || busy
          }

          onClick={() => move(-1)}
        >
          <ChevronLeft size={18} />
        </button>

        <button
          type="button"

          className={icon}

          aria-label="Next match"

          disabled={
            !hits.length || busy
          }

          onClick={() => move(1)}
        >
          <ChevronRight size={18} />
        </button>

        <button
          type="button"

          aria-label="Close search"

          className={icon}

          onClick={close}
        >
          <X size={18} />
        </button>
      </div>

      {busy && (
        <div className="space-y-1">
          <progress
            max={doc.numPages}

            value={scanned}

            className="
              block h-1.5 w-full
              accent-indigo-600
            "
          />

          <p className="text-xs">
            Searching page {scanned} of{" "}
            {doc.numPages}…
          </p>
        </div>
      )}

      {message && (
        <p
          role="status"

          className="
            text-sm text-slate-600
            dark:text-slate-300
          "
        >
          {message}
        </p>
      )}

      {!busy && active >= 0 &&
        hits[active] && (
          <p
            className="
              truncate text-sm
              text-indigo-800
              dark:text-indigo-200
            "
          >
            Page {hits[active]!.page}
            {" · "}
            {hits[active]!.text}
          </p>
        )}
    </section>
  );
}

// ==========================================
// SINGLE PAGE THUMBNAIL
// ==========================================

function Thumbnail({
  doc,
  number,
  selected,
  jump,
}: {
  doc: PDFDocumentProxy;

  number: number;

  selected: boolean;

  jump: (page: number) => void;
}) {
  const host =
    useRef<HTMLDivElement>(null);

  const [state, setState] =
    useState<
      "loading" | "ready" | "error"
    >("loading");

  useEffect(() => {
    const box = host.current;

    if (!box) return;

    let live = true;

    let started = false;

    let job:
      | RenderTask
      | undefined;

    let canvas:
      | HTMLCanvasElement
      | undefined;

    async function render() {
      const page =
        await doc.getPage(number);

      if (!live) return;

      const original =
        page.getViewport({
          scale: 1,
        });

      const scale =
        Math.min(
          240 / original.width,

          310 / original.height
        );

      const viewport =
        page.getViewport({
          scale,
        });

      canvas =
        document.createElement(
          "canvas"
        );

      canvas.width =
        Math.ceil(
          viewport.width
        );

      canvas.height =
        Math.ceil(
          viewport.height
        );

      canvas.style.cssText =
        "display:block;" +
        "width:100%;" +
        "height:auto;" +
        "max-height:155px;" +
        "object-fit:contain;" +
        "background:white;";

      job = page.render({
        canvas,
        viewport,
      });

      await job.promise;

      if (live && box) {
        box.replaceChildren(
          canvas
        );

        setState("ready");
      }
    }

    // Only render visible thumbnail pages.

    const observer =
      new IntersectionObserver(
        (entries) => {
          if (
            started ||
            !live ||
            !entries.some(
              (entry) =>
                entry.isIntersecting
            )
          ) {
            return;
          }

          started = true;

          observer.disconnect();

          void render().catch(() => {
            if (live) {
              setState("error");
            }
          });
        },

        {
          rootMargin: "150px",
        }
      );

    observer.observe(box);

    return () => {
      live = false;

      observer.disconnect();

      job?.cancel();

      box.replaceChildren();

      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    };
  }, [
    doc,
    number,
  ]);

  return (
    <button
      type="button"

      aria-label={
        "Open page " + number
      }

      aria-current={
        selected
          ? "page"
          : undefined
      }

      onClick={() =>
        jump(number)
      }

      className={
        "block w-full rounded-xl " +
        "border-2 p-2 text-center " +
        "motion-safe:transition " +
        (
          selected
            ? "border-indigo-600 bg-indigo-100 dark:bg-indigo-950"
            : "border-transparent hover:border-indigo-300"
        )
      }
    >
      <div
        className="
          relative flex min-h-24
          items-center justify-center
          overflow-hidden rounded-lg
          bg-white shadow-sm
        "
      >
        <div
          ref={host}

          className="
            min-h-24 w-full
          "
        />

        {state === "loading" && (
          <LoaderCircle
            size={20}

            className="
              absolute animate-spin
              text-indigo-500
            "
          />
        )}

        {state === "error" && (
          <span
            className="
              absolute text-xs
              text-slate-500
            "
          >
            No preview
          </span>
        )}
      </div>

      <span
        className={
          "mt-2 block text-xs font-bold " +
          (
            selected
              ? "text-indigo-700 dark:text-indigo-300"
              : "text-slate-600 dark:text-slate-300"
          )
        }
      >
        Page {number}
      </span>
    </button>
  );
}

// ==========================================
// THUMBNAIL SIDEBAR
// ==========================================

export function ReaderThumbnails({
  doc,
  page,
  jump,
  close,
}: ThumbnailProps) {
  const perGroup = 12;

  const [group, setGroup] =
    useState(
      Math.floor(
        (page - 1) / perGroup
      )
    );

  const list =
    useRef<HTMLDivElement>(null);

  const groups =
    Math.ceil(
      doc.numPages / perGroup
    );

  const first =
    group * perGroup + 1;

  const end =
    Math.min(
      first + perGroup - 1,

      doc.numPages
    );

  useEffect(() => {
    setGroup(
      Math.floor(
        (page - 1) / perGroup
      )
    );
  }, [page]);

  useEffect(() => {
    const box = list.current;

    if (!box) return;

    const active =
      box.querySelector<HTMLElement>(
        '[aria-current="page"]'
      );

    if (active) {
      active.scrollIntoView({
        block: "nearest",

        inline: "nearest",
      });
    } else {
      box.scrollTop = 0;
    }
  }, [
    page,
    group,
  ]);

  return (
    <aside
      aria-label="PDF page thumbnails"

      className="
        absolute inset-y-0 left-0
        z-20 flex w-44
        shrink-0 flex-col
        border-r border-slate-200
        bg-slate-50 shadow-xl
        sm:relative sm:w-48
        sm:shadow-none
        dark:border-slate-700
        dark:bg-slate-900
      "
    >
      <div
        className="
          flex items-center
          justify-between gap-2
          border-b border-slate-200
          p-2 dark:border-slate-700
        "
      >
        <strong
          className="
            flex items-center
            gap-2 text-sm
          "
        >
          <PanelsTopLeft size={17} />

          Pages
        </strong>

        <button
          type="button"

          aria-label="Close thumbnails"

          className={icon}

          onClick={close}
        >
          <X size={17} />
        </button>
      </div>

      <div
        ref={list}

        className="
          min-h-0 flex-1
          space-y-2 overflow-y-auto
          overscroll-contain p-2
        "
      >
        {Array.from(
          {
            length:
              end - first + 1,
          },

          (_, index) => {
            const number =
              first + index;

            return (
              <Thumbnail
                key={number}

                doc={doc}

                number={number}

                selected={
                  number === page
                }

                jump={jump}
              />
            );
          }
        )}
      </div>

      {/* Thumbnail Pagination */}

      <div
        className="
          flex items-center
          justify-between gap-1
          border-t border-slate-200
          p-2 dark:border-slate-700
        "
      >
        <button
          type="button"

          className={icon}

          disabled={group <= 0}

          aria-label="Previous thumbnails"

          onClick={() =>
            setGroup(
              (current) =>
                Math.max(
                  0,
                  current - 1
                )
            )
          }
        >
          <ChevronLeft size={16} />
        </button>

        <span
          className="
            text-xs font-semibold
            tabular-nums
          "
        >
          {first}–{end}
        </span>

        <button
          type="button"

          className={icon}

          disabled={
            group >= groups - 1
          }

          aria-label="Next thumbnails"

          onClick={() =>
            setGroup(
              (current) =>
                Math.min(
                  groups - 1,
                  current + 1
                )
            )
          }
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </aside>
  );
}