"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Search,
  FileText,
  ExternalLink,
  Bookmark,
  RotateCcw,
  Eye,
  Link2,
  ChevronLeft,
  ChevronRight,
  BookOpen,
} from "lucide-react";

import { api } from "@/lib/auth-api";

import StudentPdfViewer from "./StudentPdfViewer";

import type {
  LibraryCourse,
} from "./CourseDetailsModal";

// ==========================================
// TYPES
// ==========================================

type BaseResource = {
  id: string;
  cid: string;
  fid: string;
  folder: string;
  title: string;
};

export type PdfResource =
  BaseResource & {
    kind: "pdf";
    bytes: number;
    tags: string[];
    page: number;
    total: number;
    saved: boolean;
    readAt: number;
  };

export type LinkResource =
  BaseResource & {
    kind: "link";
    url: string;
  };

export type Resource =
  | PdfResource
  | LinkResource;

// ==========================================
// STYLES
// ==========================================

const box =
  "min-w-0 rounded-2xl border " +
  "border-slate-200 bg-white p-4 " +
  "dark:border-slate-700 dark:bg-slate-900";

const field =
  "mt-2 min-h-12 w-full min-w-0 " +
  "rounded-xl border border-slate-300 " +
  "bg-white px-3 text-sm " +
  "outline-none focus:ring-2 " +
  "focus:ring-indigo-500 " +
  "dark:border-slate-600 dark:bg-slate-800";

const primary =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "bg-indigo-600 px-4 text-sm " +
  "font-semibold text-white " +
  "hover:bg-indigo-700 disabled:opacity-50";

const secondary =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "border border-slate-300 px-3 " +
  "text-sm font-semibold " +
  "dark:border-slate-600 " +
  "disabled:opacity-50";

const muted =
  "text-sm text-slate-600 dark:text-slate-300";

// ==========================================
// RESOURCE DATA LOADER
// ==========================================

export function useSemesterResources(
  sid: string
) {
  const [items, setItems] =
    useState<Resource[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [attempt, retry] =
    useState(0);

  useEffect(() => {
    let live = true;

    setLoading(true);

    setError("");

    setItems([]);

    api<Resource[]>(
      "/study/reading/semester/" +
        encodeURIComponent(sid),

      undefined,

      true
    )
      .then((data) => {
        if (!Array.isArray(data)) {
          throw new Error();
        }

        if (live) {
          setItems(data);
        }
      })
      .catch(() => {
        if (live) {
          setError(
            "Could not load semester resources."
          );
        }
      })
      .finally(() => {
        if (live) {
          setLoading(false);
        }
      });

    return () => {
      live = false;
    };
  }, [sid, attempt]);

  function update(
    id: string,
    changes: Partial<
      Pick<
        PdfResource,
        "page" | "total" | "saved" | "readAt"
      >
    >
  ) {
    setItems((current) =>
      current.map((item) =>
        item.kind === "pdf" &&
        item.id === id
          ? {
              ...item,
              ...changes,
            }
          : item
      )
    );
  }

  return {
    items,

    loading,

    error,

    update,

    refresh: () =>
      retry((value) => value + 1),
  };
}

// ==========================================
// PROGRESS CALCULATION
// ==========================================

function ratio(pdf: PdfResource) {
  return pdf.total > 0
    ? Math.min(
        1,

        Math.max(
          0,
          pdf.page / pdf.total
        )
      )
    : 0;
}

export function resourceStats(
  rows: Resource[]
) {
  const pdfs = rows.filter(
    (item): item is PdfResource =>
      item.kind === "pdf"
  );

  const total = pdfs.length;

  const completed = pdfs.filter(
    (pdf) => ratio(pdf) === 1
  ).length;

  const reading = pdfs.filter(
    (pdf) =>
      ratio(pdf) > 0 &&
      ratio(pdf) < 1
  ).length;

  const saved = pdfs.filter(
    (pdf) => pdf.saved
  ).length;

  const notStarted =
    total - completed - reading;

  const percent = !total
    ? 0
    : completed === total
      ? 100
      : Math.min(
          99,

          Math.round(
            pdfs.reduce(
              (sum, pdf) =>
                sum + ratio(pdf),

              0
            ) *
              100 /
              total
          )
        );

  return {
    total,

    completed,

    reading,

    saved,

    notStarted,

    percent,

    links: rows.length - total,
  };
}

// ==========================================
// COURSE PROGRESS CARD
// ==========================================

export function CourseProgress({
  items,
}: {
  items: Resource[];
}) {
  const stats =
    resourceStats(items);

  return (
    <section
      className="
        space-y-3 rounded-2xl
        bg-slate-50 p-4
        dark:bg-slate-800/70
      "
    >
      <div
        className="
          flex flex-wrap
          items-center justify-between
          gap-2 text-sm
        "
      >
        <strong>
          Reading progress
        </strong>

        <strong
          className="
            text-indigo-600
            dark:text-indigo-300
          "
        >
          {stats.total
            ? stats.percent + "%"
            : "—"}
        </strong>
      </div>

      <progress
        aria-label="Course reading progress"

        max={100}

        value={stats.percent}

        className="
          block h-2.5 w-full
          accent-indigo-600
        "
      />

      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className={muted}>
            Completed
          </p>

          <strong className="text-emerald-600 dark:text-emerald-300">
            {stats.completed}
          </strong>
        </div>

        <div>
          <p className={muted}>
            Reading
          </p>

          <strong className="text-indigo-600 dark:text-indigo-300">
            {stats.reading}
          </strong>
        </div>

        <div>
          <p className={muted}>
            Not started
          </p>

          <strong>
            {stats.notStarted}
          </strong>
        </div>

        <div>
          <p className={muted}>
            Bookmarked
          </p>

          <strong>
            {stats.saved}
          </strong>
        </div>
      </div>

      <div
        className="
          flex flex-wrap
          justify-between gap-2
          border-t border-slate-200
          pt-3 text-sm
          dark:border-slate-700
        "
      >
        <span>
          {stats.total} PDFs
        </span>

        <span>
          {stats.links} links
        </span>
      </div>
    </section>
  );
}

// ==========================================
// HELPERS
// ==========================================

function normalize(value: string) {
  return value
    .normalize("NFC")
    .toLowerCase()
    .trim();
}

function size(bytes: number) {
  if (bytes < 1024) {
    return bytes + " B";
  }

  if (bytes < 1048576) {
    return (
      (bytes / 1024).toFixed(1) +
      " KB"
    );
  }

  return (
    (bytes / 1048576).toFixed(2) +
    " MB"
  );
}

function domain(url: string) {
  try {
    const parsed = new URL(url);

    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password
    ) {
      return "";
    }

    return parsed.hostname;
  } catch {
    return "";
  }
}

// ==========================================
// ADVANCED LIBRARY SEARCH
// ==========================================

export default function SemesterLibrary({
  courses,
  items,
  update,
}: {
  courses: LibraryCourse[];

  items: Resource[];

  update: (
    id: string,

    changes: Partial<
      Pick<
        PdfResource,
        "page" | "total" | "saved" | "readAt"
      >
    >
  ) => void;
}) {
  const [query, search] =
    useState("");

  const [courseId, chooseCourse] =
    useState("all");

  const [courseType, chooseType] =
    useState("all");

  const [kind, chooseKind] =
    useState("all");

  const [status, chooseStatus] =
    useState("all");

  const [topic, chooseTopic] =
    useState("");

  const [order, sort] =
    useState("az");

  const [page, setPage] =
    useState(1);

  const [pdf, show] =
    useState<PdfResource>();

  const [busy, lock] =
    useState(false);

  const [notice, notify] =
    useState("");

  const queue =
    useRef(Promise.resolve());

  const perPage = 12;

  const courseMap = new Map(
    courses.map(
      (course) => [
        course._id,
        course,
      ]
    )
  );

  // ========================================
  // AVAILABLE TOPICS
  // ========================================

  const topics =
    new Map<string, string>();

  for (const item of items) {
    if (item.kind !== "pdf") {
      continue;
    }

    for (const tag of item.tags ?? []) {
      const key = normalize(tag);

      if (key && !topics.has(key)) {
        topics.set(key, tag);
      }
    }
  }

  const availableTopics = [
    ...topics.entries(),
  ].sort(
    (a, b) =>
      a[1].localeCompare(b[1])
  );

  // ========================================
  // FILTERING
  // ========================================

  const words = normalize(query)
    .split(/\s+/)
    .filter(Boolean);

  const results = items.filter(
    (item) => {
      const course =
        courseMap.get(item.cid);

      if (!course) return false;

      if (
        courseId !== "all" &&
        item.cid !== courseId
      ) {
        return false;
      }

      if (
        courseType !== "all" &&
        course.type !== courseType
      ) {
        return false;
      }

      if (
        kind !== "all" &&
        item.kind !== kind
      ) {
        return false;
      }

      // Topic filter

      if (topic) {
        if (item.kind !== "pdf") {
          return false;
        }

        if (
          !(item.tags ?? []).some(
            (tag) =>
              normalize(tag) === topic
          )
        ) {
          return false;
        }
      }

      // Reading status filter

      if (status !== "all") {
        if (item.kind !== "pdf") {
          return false;
        }

        const progress = ratio(item);

        if (
          status === "new" &&
          progress !== 0
        ) {
          return false;
        }

        if (
          status === "reading" &&
          (
            progress <= 0 ||
            progress >= 1
          )
        ) {
          return false;
        }

        if (
          status === "completed" &&
          progress !== 1
        ) {
          return false;
        }

        if (
          status === "saved" &&
          !item.saved
        ) {
          return false;
        }
      }

      // Global search

      const searchable = normalize(
        [
          item.title,

          item.folder,

          course.code,

          course.code.replace(
            /\s+/g,
            ""
          ),

          course.name,

          item.kind === "pdf"
            ? (item.tags ?? []).join(" ")
            : domain(item.url),
        ].join(" ")
      );

      return words.every(
        (word) =>
          searchable.includes(word)
      );
    }
  );

  // ========================================
  // SORTING
  // ========================================

  const compare =
    new Intl.Collator(
      "en",
      {
        numeric: true,
        sensitivity: "base",
      }
    );

  results.sort((a, b) => {
    if (
      order === "az" ||
      order === "za"
    ) {
      return (
        compare.compare(
          a.title,
          b.title
        ) *
        (order === "az" ? 1 : -1)
      );
    }

    if (a.kind !== b.kind) {
      return a.kind === "pdf"
        ? -1
        : 1;
    }

    if (
      a.kind === "pdf" &&
      b.kind === "pdf"
    ) {
      if (order === "recent") {
        return b.readAt - a.readAt;
      }

      if (order === "big") {
        return b.bytes - a.bytes;
      }

      if (order === "small") {
        return a.bytes - b.bytes;
      }

      if (order === "progress") {
        return ratio(b) - ratio(a);
      }
    }

    return compare.compare(
      a.title,
      b.title
    );
  });

  // ========================================
  // PAGINATION
  // ========================================

  const pages = Math.max(
    1,

    Math.ceil(
      results.length / perPage
    )
  );

  const current = Math.min(
    page,
    pages
  );

  const visible = results.slice(
    (current - 1) * perPage,

    current * perPage
  );

  // ========================================
  // RESET FILTERS
  // ========================================

  function reset() {
    search("");

    chooseCourse("all");

    chooseType("all");

    chooseKind("all");

    chooseStatus("all");

    chooseTopic("");

    sort("az");

    setPage(1);

    notify("");
  }

  // ========================================
  // BOOKMARK MANAGEMENT
  // ========================================

  async function bookmark(
    item: PdfResource
  ) {
    if (busy) return;

    lock(true);

    try {
      const saved = !item.saved;

      await api(
        "/study/reading/" + item.id,

        { saved },

        true,

        "PATCH"
      );

      update(
        item.id,
        { saved }
      );

      notify(
        saved
          ? "Bookmark saved."
          : "Bookmark removed."
      );
    } catch {
      notify(
        "Could not update bookmark."
      );
    } finally {
      lock(false);
    }
  }

  // ========================================
  // READING PROGRESS
  // ========================================

  function progress(
    item: PdfResource,

    position: number,

    total: number
  ) {
    queue.current =
      queue.current.then(async () => {
        try {
          await api(
            "/study/reading/" +
              item.id,

            {
              page: position,
              total,
            },

            true,

            "PATCH"
          );

          update(item.id, {
            page: position,

            total,

            readAt: Date.now(),
          });

          notify(
            "Reading progress saved."
          );
        } catch {
          notify(
            "Could not save reading progress."
          );
        }
      });
  }

  // ========================================
  // ADVANCED SEARCH UI
  // ========================================

  return (
    <section className="min-w-0 space-y-4">
      <div className={box}>
        <div className="flex items-center gap-2">
          <Search
            size={21}

            className="text-indigo-500"
          />

          <h3 className="text-lg font-bold">
            Advanced library search
          </h3>
        </div>

        <p className={"mt-1 " + muted}>
          Search across all courses in
          this semester.
        </p>

        {/* SEARCH INPUT */}

        <input
          type="search"

          aria-label="Search semester resources"

          className={field}

          placeholder="Search PDFs, courses, topics, folders or links..."

          value={query}

          onChange={(e) => {
            search(e.target.value);

            setPage(1);
          }}
        />

        {/* FILTERS */}

        <div
          className="
            mt-4 grid gap-3
            sm:grid-cols-2
            xl:grid-cols-3
          "
        >
          <label className="min-w-0 text-sm font-semibold">
            Course

            <select
              className={field}

              value={courseId}

              onChange={(e) => {
                chooseCourse(e.target.value);

                setPage(1);
              }}
            >
              <option value="all">
                All courses
              </option>

              {courses.map((course) => (
                <option
                  key={course._id ?? course.code}

                  value={course._id}
                >
                  {course.code} · {course.name}
                </option>
              ))}
            </select>
          </label>

          <label className="min-w-0 text-sm font-semibold">
            Course type

            <select
              className={field}

              value={courseType}

              onChange={(e) => {
                chooseType(e.target.value);

                setPage(1);
              }}
            >
              <option value="all">
                All types
              </option>

              <option value="Theory">
                Theory
              </option>

              <option value="Sessional">
                Lab
              </option>
            </select>
          </label>

          <label className="min-w-0 text-sm font-semibold">
            Resource type

            <select
              className={field}

              value={kind}

              onChange={(e) => {
                chooseKind(e.target.value);

                if (e.target.value === "link") {
                  chooseStatus("all");

                  chooseTopic("");
                }

                setPage(1);
              }}
            >
              <option value="all">
                All resources
              </option>

              <option value="pdf">
                PDF
              </option>

              <option value="link">
                External links
              </option>
            </select>
          </label>

          <label className="min-w-0 text-sm font-semibold">
            Reading status

            <select
              className={field}

              value={status}

              disabled={kind === "link"}

              onChange={(e) => {
                chooseStatus(e.target.value);

                setPage(1);
              }}
            >
              <option value="all">
                All statuses
              </option>

              <option value="new">
                Not started
              </option>

              <option value="reading">
                Reading
              </option>

              <option value="completed">
                Completed
              </option>

              <option value="saved">
                Bookmarked
              </option>
            </select>
          </label>

          <label className="min-w-0 text-sm font-semibold">
            Topic

            <select
              className={field}

              value={topic}

              disabled={kind === "link"}

              onChange={(e) => {
                chooseTopic(e.target.value);

                setPage(1);
              }}
            >
              <option value="">
                All topics
              </option>

              {availableTopics.map(
                ([key, label]) => (
                  <option
                    key={key}

                    value={key}
                  >
                    {label}
                  </option>
                )
              )}
            </select>
          </label>

          <label className="min-w-0 text-sm font-semibold">
            Sort by

            <select
              className={field}

              value={order}

              onChange={(e) => {
                sort(e.target.value);

                setPage(1);
              }}
            >
              <option value="az">
                Name A-Z
              </option>

              <option value="za">
                Name Z-A
              </option>

              <option value="recent">
                Recently read
              </option>

              <option value="big">
                Largest PDF
              </option>

              <option value="small">
                Smallest PDF
              </option>

              <option value="progress">
                Highest progress
              </option>
            </select>
          </label>
        </div>

        {/* RESULT COUNT */}

        <div
          className="
            mt-4 flex flex-wrap
            items-center
            justify-between gap-3
          "
        >
          <strong aria-live="polite">
            {results.length} of{" "}
            {items.length} resources
          </strong>

          <button
            type="button"

            className={secondary}

            onClick={reset}
          >
            <RotateCcw size={16} />

            Reset filters
          </button>
        </div>
      </div>

      {/* NOTIFICATIONS */}

      {notice && (
        <p
          role="status"

          className="
            rounded-xl bg-indigo-50
            p-3 text-sm text-indigo-800
            dark:bg-indigo-950
            dark:text-indigo-200
          "
        >
          {notice}
        </p>
      )}

      {/* EMPTY STATE */}

      {!visible.length && (
        <div className={box + " py-10 text-center"}>
          <BookOpen
            size={35}

            className="mx-auto mb-3 text-slate-400"
          />

          <h4 className="font-bold">
            No matching resources
          </h4>

          <button
            type="button"

            className={secondary + " mt-4"}

            onClick={reset}
          >
            Clear filters
          </button>
        </div>
      )}

      {/* RESOURCE RESULTS */}

      {visible.map((item) => {
        const course =
          courseMap.get(item.cid);

        const isPdf =
          item.kind === "pdf";

        return (
          <article
            key={
              item.kind +
              ":" +
              item.cid +
              ":" +
              item.fid +
              ":" +
              item.id
            }

            className={
              box +
              " flex flex-wrap " +
              "items-center gap-4 " +
              "[overflow-wrap:anywhere]"
            }
          >
            <span
              className={
                "grid size-11 shrink-0 " +
                "place-items-center rounded-xl " +
                (
                  isPdf
                    ? "bg-rose-100 text-rose-700"
                    : "bg-indigo-100 text-indigo-700"
                )
              }
            >
              {isPdf ? (
                <FileText size={23} />
              ) : (
                <Link2 size={23} />
              )}
            </span>

            <div className="min-w-0 flex-[1_1_220px]">
              <strong>
                {item.title}
              </strong>

              <p className={"mt-1 " + muted}>
                {course?.code}
                {" · "}
                {item.folder}
                {" · "}
                {item.kind === "pdf"
                  ? size(item.bytes)
                  : domain(item.url)}
              </p>

              {item.kind === "pdf" && (
                <>
                  {/* TOPICS */}

                  {!!item.tags?.length && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {item.tags.map((tag) => (
                        <button
                          key={tag}

                          type="button"

                          className="
                            rounded-lg bg-indigo-50
                            px-3 py-2 text-xs
                            font-semibold text-indigo-700
                            dark:bg-indigo-950
                            dark:text-indigo-200
                          "

                          onClick={() => {
                            chooseTopic(
                              normalize(tag)
                            );

                            setPage(1);
                          }}
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* PROGRESS */}

                  {item.page > 0 &&
                    item.total > 0 && (
                      <div className="mt-3">
                        <p className={muted}>
                          Page {item.page} of{" "}
                          {item.total}
                          {" · "}
                          {Math.floor(
                            ratio(item) * 100
                          )}%
                        </p>

                        <progress
                          aria-label="Reading progress"

                          max={item.total}

                          value={item.page}

                          className="
                            mt-2 block h-2
                            w-full accent-indigo-600
                          "
                        />
                      </div>
                    )}
                </>
              )}
            </div>

            {/* ACTIONS */}

            {item.kind === "pdf" ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"

                  disabled={busy}

                  aria-pressed={item.saved}

                  aria-label={
                    item.saved
                      ? "Remove bookmark"
                      : "Add bookmark"
                  }

                  className={secondary}

                  onClick={() =>
                    bookmark(item)
                  }
                >
                  <Bookmark
                    size={19}

                    fill={
                      item.saved
                        ? "currentColor"
                        : "none"
                    }
                  />
                </button>

                <button
                  type="button"

                  className={primary}

                  onClick={() =>
                    show(item)
                  }
                >
                  <Eye size={18} />

                  {item.page > 0
                    ? "Resume"
                    : "Open"}
                </button>
              </div>
            ) : (
              domain(item.url) && (
                <a
                  href={item.url}

                  target="_blank"

                  rel="noopener noreferrer"

                  className={primary}
                >
                  Open Link

                  <ExternalLink size={17} />
                </a>
              )
            )}
          </article>
        );
      })}

      {/* PAGINATION */}

      {pages > 1 && (
        <div
          className="
            flex flex-wrap items-center
            justify-between gap-3
          "
        >
          <button
            type="button"

            className={secondary}

            disabled={current <= 1}

            onClick={() =>
              setPage(current - 1)
            }
          >
            <ChevronLeft size={18} />

            Previous
          </button>

          <span className="text-sm font-semibold">
            Page {current} of {pages}
          </span>

          <button
            type="button"

            className={secondary}

            disabled={current >= pages}

            onClick={() =>
              setPage(current + 1)
            }
          >
            Next

            <ChevronRight size={18} />
          </button>
        </div>
      )}

      {/* EXISTING PDF VIEWER */}

      {pdf && (
        <StudentPdfViewer
          path={
            "/study/materials/" +

            encodeURIComponent(pdf.cid) +

            "/" +

            encodeURIComponent(pdf.fid) +

            "?pdf=" +

            encodeURIComponent(pdf.id)
          }

          title={pdf.title}

          bytes={pdf.bytes}

          start={pdf.page || 1}

          close={() =>
            show(undefined)
          }

          progress={(position, total) =>
            progress(
              pdf,
              position,
              total
            )
          }
        />
      )}
    </section>
  );
}