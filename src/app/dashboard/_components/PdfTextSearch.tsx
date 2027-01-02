"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import { api } from "@/lib/auth-api";

import {
  Search,
  FileText,
  LoaderCircle,
  ArrowUpRight,
} from "lucide-react";

// ==========================================
// STUDYMATE BATCH 22.3.1
// MULTIPLE PDF FULL TEXT SEARCH
// ==========================================

type FileRow = {
  _id: string;
  path: string;
  title: string;
  bytes: number;
};

type Hit<T> = {
  file: T;
  page: number;
  excerpt: string;
};

const base = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000/api"
).replace(/\/+$/, "");

const MB = 1024 * 1024;

// ==========================================
// NORMALIZE TEXT
// ==========================================

function clean(text: string) {
  return text
    .normalize("NFKC")
    .replace(/\u00ad/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// ==========================================
// AUTHENTICATED PDF LOADING
// ==========================================

export async function read(
  file: FileRow,
  signal: AbortSignal,
) {
  const data = new Uint8Array(
    file.bytes,
  );

  const url =
    base +
    file.path +
    "?pdf=" +
    encodeURIComponent(file._id);

  for (
    let i = 0;
    i < file.bytes;
    i += MB
  ) {
    signal.throwIfAborted();

    const { token } = await api<{
      token: string;
    }>("/auth/token");

    if (!token) {
      throw Error("auth");
    }

    const end =
      Math.min(i + MB, file.bytes) - 1;

    const range = i + "-" + end;

    const response = await fetch(url, {
      credentials: "include",

      cache: "no-store",

      signal: AbortSignal.any([
        signal,
        AbortSignal.timeout(75000),
      ]),

      headers: {
        Authorization:
          "Bearer " + token,

        Range: "bytes=" + range,
      },
    });

    if (
      response.status === 401 ||
      response.status === 403
    ) {
      throw Error("auth");
    }

    if (
      response.status !== 206 ||
      response.headers.get(
        "content-range",
      ) !==
        "bytes " +
          range +
          "/" +
          file.bytes
    ) {
      throw Error("range");
    }

    const part = new Uint8Array(
      await response.arrayBuffer(),
    );

    if (part.length !== end - i + 1) {
      throw Error("size");
    }

    data.set(part, i);
  }

  return data;
}

// ==========================================
// SEARCH COMPONENT
// ==========================================

export default function PdfTextSearch<
  T extends FileRow,
>({
  files,
  open,
}: {
  files: T[];

  open: (
    file: T,
    page: number,
  ) => void;
}) {
  const [q, setQ] = useState("");

  const [hits, setHits] =
    useState<Hit<T>[]>([]);

  const [msg, say] = useState("");

  const [busy, setBusy] =
    useState(false);

  const ref =
    useRef<AbortController | null>(
      null,
    );

  const bytes = files.reduce(
    (sum, file) => sum + file.bytes,
    0,
  );

  // ========================================
  // CLEANUP
  // ========================================

  useEffect(() => {
    return () => {
      ref.current?.abort();
    };
  }, []);

  // ========================================
  // SEARCH MULTIPLE PDFS
  // ========================================

  async function search() {
    const term = clean(q).toLowerCase();

    if (
      !term ||
      !files.length ||
      ref.current
    ) {
      return;
    }

    const ctrl =
      new AbortController();

    ref.current = ctrl;

    const signal = ctrl.signal;

    setBusy(true);

    setHits([]);

    say("Preparing search…");

    let skipped = 0;

    let empty = 0;

    let count = 0;

    const found: Hit<T>[] = [];

    try {
      const pdf = await import(
        "pdfjs-dist/legacy/build/pdf.mjs"
      );

      pdf.GlobalWorkerOptions.workerSrc =
        "/pdfjs/pdf.worker.min.mjs";

      for (const file of files) {
        signal.throwIfAborted();

        // Mobile memory protection

        if (
          !Number.isSafeInteger(
            file.bytes,
          ) ||
          file.bytes < 1 ||
          file.bytes > 32 * MB
        ) {
          skipped++;

          continue;
        }

        say("Reading " + file.title);

        try {
          const data = await read(
            file,
            signal,
          );

          signal.throwIfAborted();

          const task = pdf.getDocument({
            data,
          });

          try {
            const doc =
              await task.promise;

            let hasText = false;

            for (
              let n = 1;
              n <= doc.numPages;
              n++
            ) {
              signal.throwIfAborted();

              const page =
                await doc.getPage(n);

              try {
                const content =
                  await page.getTextContent();

                signal.throwIfAborted();

                const text = clean(
                  content.items
                    .map((item) =>
                      "str" in item
                        ? item.str +
                          (item.hasEOL
                            ? " "
                            : "")
                        : "",
                    )
                    .join(""),
                );

                if (text) {
                  hasText = true;
                }

                const pos = text
                  .toLowerCase()
                  .indexOf(term);

                // Matching page

                if (pos >= 0) {
                  count++;

                  if (found.length < 100) {
                    found.push({
                      file,

                      page: n,

                      excerpt: text.slice(
                        Math.max(
                          0,
                          pos - 48,
                        ),

                        pos +
                          term.length +
                          70,
                      ),
                    });
                  }
                }

                // Update progress

                if (
                  n === 1 ||
                  n % 10 === 0 ||
                  n === doc.numPages
                ) {
                  say(
                    file.title +
                      " · Page " +
                      n +
                      " / " +
                      doc.numPages,
                  );

                  setHits([...found]);
                }
              } finally {
                page.cleanup();
              }
            }

            if (!hasText) {
              empty++;
            }
          } finally {
            await task.destroy();
          }
        } catch (error) {
          if (signal.aborted) {
            return;
          }

          if (
            error instanceof Error &&
            error.message === "auth"
          ) {
            setHits([]);

            say(
              "Access changed. Reload and sign in again.",
            );

            return;
          }

          skipped++;
        }
      }

      if (!signal.aborted) {
        setHits([...found]);

        say(
          count +
            " matching pages" +
            (count > 100
              ? " · First 100 shown"
              : "") +
            " · " +
            empty +
            " PDFs without text · " +
            skipped +
            " skipped or incomplete",
        );
      }
    } catch {
      if (!signal.aborted) {
        say(
          "Search failed. Please reload.",
        );
      }
    } finally {
      if (ref.current === ctrl) {
        ref.current = null;

        if (!signal.aborted) {
          setBusy(false);
        }
      }
    }
  }

  // ========================================
  // STOP SEARCH
  // ========================================

  function stop() {
    ref.current?.abort();

    ref.current = null;

    setBusy(false);

    say(
      "Stopped. Results may be incomplete.",
    );
  }

  // ========================================
  // USER INTERFACE
  // ========================================

  return (
    <details
      className="
        my-3 rounded-2xl
        border border-indigo-200
        bg-white p-4
        shadow-sm
        dark:border-indigo-900
        dark:bg-slate-900
      "
      onToggle={(event) => {
        if (
          !event.currentTarget.open &&
          ref.current
        ) {
          stop();
        }
      }}
    >
      <summary
        className="
          cursor-pointer
          font-semibold
          text-indigo-700
          dark:text-indigo-300
        "
      >
        <span className="inline-flex items-center gap-2">
          <Search size={19} />

          Search inside PDFs

          <span
            className="
              rounded-full
              bg-indigo-100
              px-2 py-0.5
              text-xs
              text-indigo-700
              dark:bg-indigo-950
              dark:text-indigo-300
            "
          >
            {files.length}
          </span>
        </span>
      </summary>

      <p
        className="
          my-3 text-sm
          text-slate-500
          dark:text-slate-400
        "
      >
        Search the text of these PDFs.
        Up to {(bytes / MB).toFixed(1)} MB
        of data may be used per search.
      </p>

      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();

          void search();
        }}
      >
        <input
          type="search"

          aria-label="Search inside PDFs"

          disabled={busy}

          className="
            min-w-0 flex-1
            rounded-xl border
            border-slate-300
            bg-transparent
            px-3 py-3
            outline-none
            focus:border-indigo-500
            focus:ring-2
            focus:ring-indigo-200
            dark:border-slate-700
            dark:focus:ring-indigo-900
          "

          placeholder="Enter a word or phrase"

          maxLength={120}

          value={q}

          onChange={(event) => {
            setQ(event.target.value);

            setHits([]);

            say("");
          }}
        />

        {busy ? (
          <button
            type="button"

            onClick={stop}

            className="
              rounded-xl
              bg-red-50
              px-4 py-2
              font-semibold
              text-red-600
              dark:bg-red-950
              dark:text-red-300
            "
          >
            Stop
          </button>
        ) : (
          <button
            type="submit"

            disabled={
              !q.trim() || !files.length
            }

            className="
              rounded-xl
              bg-indigo-600
              px-4 py-2
              font-semibold
              text-white
              hover:bg-indigo-700
              disabled:opacity-50
            "
          >
            Search
          </button>
        )}
      </form>

      <p
        className="
          mt-2 text-xs
          text-slate-500
          dark:text-slate-400
        "
      >
        Files over 32 MB are skipped.
        Scanned images require OCR.
      </p>

      {/* SEARCH PROGRESS */}

      <div
        role="status"

        className="
          my-3 flex items-center
          gap-2 break-words
          text-sm
        "
      >
        {busy && (
          <LoaderCircle
            size={17}
            className="
              shrink-0 animate-spin
              text-indigo-600
            "
          />
        )}

        <span className="min-w-0">
          {msg}
        </span>
      </div>

      {/* SEARCH RESULTS */}

      <div
        className="
          max-h-96
          space-y-2
          overflow-auto
        "
      >
        {hits.map((hit) => (
          <button
            key={
              hit.file._id +
              ":" +
              hit.page
            }

            type="button"

            onClick={() => {
              if (ref.current) {
                stop();
              }

              open(
                hit.file,
                hit.page,
              );
            }}

            className="
              block w-full
              rounded-xl
              border border-slate-200
              p-3 text-left
              transition
              hover:border-indigo-400
              hover:bg-indigo-50
              dark:border-slate-700
              dark:hover:bg-slate-800
            "
          >
            <div
              className="
                flex items-start gap-2
              "
            >
              <FileText
                size={19}
                className="
                  mt-0.5 shrink-0
                  text-indigo-600
                "
              />

              <div className="min-w-0 flex-1">
                <p
                  className="
                    break-words
                    font-semibold
                  "
                >
                  {hit.file.title}
                </p>

                <span
                  className="
                    mt-1 inline-block
                    rounded-lg
                    bg-indigo-100
                    px-2 py-1
                    text-xs font-semibold
                    text-indigo-700
                    dark:bg-indigo-950
                    dark:text-indigo-300
                  "
                >
                  Page {hit.page}
                </span>

                <p
                  className="
                    mt-2 break-words
                    text-sm leading-6
                    text-slate-600
                    dark:text-slate-300
                  "
                >
                  {hit.excerpt}
                </p>
              </div>

              <ArrowUpRight
                size={18}
                className="
                  shrink-0
                  text-indigo-500
                "
              />
            </div>
          </button>
        ))}
      </div>
    </details>
  );
}