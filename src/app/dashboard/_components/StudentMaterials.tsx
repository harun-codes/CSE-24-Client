"use client";

import { useContext, useEffect, useRef, useState, type ReactNode } from "react";

import {
  BookOpen,
  Folder,
  FileText,
  Bookmark,
  Eye,
  Download,
  LoaderCircle,
  ChevronRight,
} from "lucide-react";

import { api } from "@/lib/auth-api";

import { Picker, type StudyTerm } from "./Folders";

import { StudyNav, type View } from "./DashboardShell";

import StudentPdfViewer from "./StudentPdfViewer";
import PdfTextSearch, { read as readPdfBytes } from "./PdfTextSearch";
import FolderBrowser from "./FolderBrowser";

// ==========================================
// Types
// ==========================================

type Dir = {
  id: string;
  name: string;
  archived: boolean;
};

type Course = {
  _id: string;
  code: string;
  name: string;
  type: string;
  credits: number;
  folders: Dir[];
};

type Term = StudyTerm & {
  courses: Course[];
};

type Pdf = {
  _id: string;

  title: string;

  bytes: number;

  tags?: string[];
};

type Item = Pdf & {
  path: string;
  location: string;
};

type Reading = Item & {
  saved: boolean;
  savedAt: number;
  page: number;
  total: number;
  readAt: number;
};

// ==========================================
// Styles
// ==========================================

const box =
  "min-w-0 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900";

const card =
  box + " flex items-center gap-3 text-left transition hover:border-indigo-500";

const link =
  "min-h-11 px-2 font-semibold text-indigo-600 hover:underline dark:text-indigo-300";

const grid = "grid gap-3 sm:grid-cols-2 xl:grid-cols-3";

const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50";

const field =
  "mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-normal outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-900";

const MB = 1048576;

// ==========================================
// Authenticated Data Loader
// ==========================================

function Load<T>({
  path,
  children,
}: {
  path: string;

  children: (data: T[]) => ReactNode;
}) {
  const [rows, set] = useState<T[]>();

  const [error, fail] = useState("");

  const [attempt, retry] = useState(0);

  useEffect(() => {
    let live = true;

    api<T[]>(
      path,

      undefined,

      true,
    )
      .then((data) => {
        if (!Array.isArray(data)) {
          throw Error("Unexpected response.");
        }

        if (live) set(data);
      })
      .catch((e) => {
        if (live) {
          fail(e.message || "Could not load data.");
        }
      });

    return () => {
      live = false;
    };
  }, [path, attempt]);

  if (error) {
    return (
      <div role="alert" className={box}>
        <p>{error}</p>

        <button
          type="button"
          className={link}
          onClick={() => {
            fail("");

            retry((n) => n + 1);
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  if (!rows) {
    return (
      <div role="status" className="space-y-3">
        <span className="sr-only">Loading...</span>

        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-20 rounded-xl bg-slate-200 motion-safe:animate-pulse dark:bg-slate-800"
          />
        ))}
      </div>
    );
  }

  return children(rows);
}

// ==========================================
// File Size Formatter
// ==========================================

function size(n: number) {
  return n < 1024
    ? n + " B"
    : n < MB
      ? (n / 1024).toFixed(1) + " KB"
      : (n / MB).toFixed(2) + " MB";
}

// ==========================================
// TOPIC TAG HELPERS
// ==========================================

function normalizeTag(value: string) {
  return value.normalize("NFC").trim().replace(/\s+/gu, " ").toLowerCase();
}

function materialTopics(item: Pdf): string[] {
  if (!Array.isArray(item.tags)) {
    return [];
  }

  return item.tags.filter(
    (tag) => typeof tag === "string" && tag.trim().length > 0,
  );
}

// ==========================================
// TOPIC CHIP STYLES
// ==========================================

const topicChip =
  "inline-flex min-h-10 max-w-full " +
  "items-center justify-center " +
  "rounded-xl border px-3 py-2 " +
  "text-left text-sm font-semibold " +
  "motion-safe:transition " +
  "[overflow-wrap:anywhere] ";

const topicActive =
  "border-indigo-600 bg-indigo-600 " + "text-white hover:bg-indigo-700";

const topicNormal =
  "border-indigo-200 bg-indigo-50 " +
  "text-indigo-800 hover:border-indigo-400 " +
  "dark:border-indigo-800 " +
  "dark:bg-indigo-950 " +
  "dark:text-indigo-200";

// ==========================================
// PDF List
// ==========================================

function PdfQuickDownload({ file }: { file: Item }) {
  const task = useRef<AbortController | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => () => task.current?.abort(), []);

  async function download() {
    if (task.current) return;
    const controller = new AbortController();
    task.current = controller;
    setLoading(true);
    setFailed(false);
    try {
      if (!file.bytes) throw Error("Empty PDF");
      const data = await readPdfBytes(file, controller.signal);
      controller.signal.throwIfAborted();
      const url = URL.createObjectURL(new Blob([data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = file.title.replace(/\.pdf$/i, "") + ".pdf";
      document.body.append(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      void api("/study/reading/download", { id: file._id }, true).catch(() => {});
    } catch {
      if (!controller.signal.aborted) setFailed(true);
    } finally {
      task.current = null;
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 disabled:opacity-60 dark:bg-indigo-950 dark:text-indigo-300"
        title="Download PDF"
        aria-label={(loading ? "Downloading " : "Download ") + file.title}
        disabled={loading}
        onClick={download}
      >
        {loading ? <LoaderCircle size={20} className="animate-spin" /> : <Download size={20} />}
      </button>
      {failed && <span className="order-last basis-full text-sm text-red-600 dark:text-red-300" role="alert">Download failed. Please retry.</span>}
    </>
  );
}

function List({
  folderView = false,
  continueReading = false,
  items,
  history,
  save,
  open,
  busy,
  empty,
}: {
  folderView?: boolean;
  continueReading?: boolean;
  items: Item[];

  history: Map<string, Reading>;

  save: (f: Item, b: boolean) => void;
  open: (f: Item, page?: number) => void;

  busy: boolean;

  empty: string;
}) {
  const [query, search] = useState("");

  const [order, sort] = useState("new");

  const [group, filter] = useState("all");

  // ==========================================
  // TOPIC TAG FILTER STATE
  // ==========================================

  const [selectedTags, selectTags] = useState<string[]>([]);

  const topicMap = new Map<string, string>();

  for (const item of items) {
    for (const tag of materialTopics(item)) {
      const key = normalizeTag(tag);

      if (!topicMap.has(key)) {
        topicMap.set(key, tag);
      }
    }
  }

  // Available unique topics

  const availableTags = [...topicMap.entries()].sort((a, b) =>
    a[1].localeCompare(b[1], undefined, {
      numeric: true,

      sensitivity: "base",
    }),
  );

  // Ignore tags that are no longer available.

  const activeTags = selectedTags.filter((tag) => topicMap.has(tag));

  // ==========================================
  // TOGGLE TOPIC FILTER
  // ==========================================

  function toggleTag(tag: string) {
    const key = normalizeTag(tag);

    selectTags((current) => {
      const valid = current.filter((item) => topicMap.has(item));

      return valid.includes(key)
        ? valid.filter((item) => item !== key)
        : [...valid, key];
    });
  }

  const words = query.normalize("NFC").toLowerCase().trim().split(/\s+/);

  // ==========================================
  // TITLE, TOPIC AND FILE SIZE FILTERING
  // ==========================================

  const results = items.filter((f) => {
    const tags = materialTopics(f);

    const searchable = [f.title, ...tags]
      .join(" ")
      .normalize("NFC")
      .toLowerCase();

    // Search by title and topic

    if (!words.every((word) => searchable.includes(word))) {
      return false;
    }

    // Multiple selected topics
    // All selected topics must match.

    if (activeTags.length) {
      const keys = new Set(tags.map(normalizeTag));

      if (!activeTags.every((tag) => keys.has(tag))) {
        return false;
      }
    }

    // Existing file size filters

    if (group === "small") {
      return f.bytes < MB;
    }

    if (group === "medium") {
      return f.bytes >= MB && f.bytes < 10 * MB;
    }

    if (group === "large") {
      return f.bytes >= 10 * MB;
    }

    return true;
  });

  // ========================================
  // Sorting
  // ========================================

  if (order === "old") {
    results.reverse();
  }

  if (order === "az" || order === "za") {
    const cmp = new Intl.Collator(
      "en",

      {
        numeric: true,

        sensitivity: "base",
      },
    );

    results.sort(
      (a, b) => cmp.compare(a.title, b.title) * (order === "az" ? 1 : -1),
    );
  }

  if (order === "big") {
    results.sort((a, b) => b.bytes - a.bytes);
  }

  if (order === "tiny") {
    results.sort((a, b) => a.bytes - b.bytes);
  }

  // ========================================
  // Empty State
  // ========================================

  if (!items.length) {
    return (
      <div className={box + " py-10 text-center"}>
        <BookOpen size={38} className="mx-auto mb-3 text-slate-400" />

        <p>{empty}</p>
      </div>
    );
  }

  return (
    <>
      {!folderView && !continueReading && (
        <>
          {/* BATCH 22.3.1 — FULL TEXT SEARCH */}

          <PdfTextSearch
            key={results.map((file) => file._id).join(",")}
            files={results}
            open={open}
          />
          {/* Search Panel */}

          <div className={box}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="min-w-0 font-semibold sm:col-span-2">
                Search PDFs
                <input
                  type="search"
                  className={field}
                  placeholder="Search by PDF title or topic..."
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>

              <label className="min-w-0 font-semibold">
                Sort by
                <select
                  className={field}
                  value={order}
                  onChange={(e) => sort(e.target.value)}
                >
                  <option value="new">Newest first</option>

                  <option value="old">Oldest first</option>

                  <option value="az">Name A-Z</option>

                  <option value="za">Name Z-A</option>

                  <option value="big">Largest first</option>

                  <option value="tiny">Smallest first</option>
                </select>
              </label>

              <label className="min-w-0 font-semibold">
                File size
                <select
                  className={field}
                  value={group}
                  onChange={(e) => filter(e.target.value)}
                >
                  <option value="all">All sizes</option>

                  <option value="small">Under 1 MB</option>

                  <option value="medium">1 to under 10 MB</option>

                  <option value="large">10 MB or more</option>
                </select>
              </label>
            </div>

            {/* ======================================
        TOPIC TAG FILTERS
    ====================================== */}

            {availableTags.length > 0 && (
              <section
                aria-label="Filter by topic"
                className="
          mt-5 border-t
          border-slate-200 pt-4
          dark:border-slate-700
        "
              >
                <div
                  className="
            flex flex-wrap
            items-center
            justify-between gap-2
          "
                >
                  <h3 className="font-bold">Topics ({availableTags.length})</h3>

                  {activeTags.length > 0 && (
                    <button
                      type="button"
                      className={link}
                      onClick={() => selectTags([])}
                    >
                      Clear topics ({activeTags.length})
                    </button>
                  )}
                </div>

                <div
                  className="
            mt-3 flex flex-wrap gap-2
          "
                >
                  {/* ALL TOPICS */}

                  <button
                    type="button"
                    aria-pressed={activeTags.length === 0}
                    className={
                      topicChip +
                      (activeTags.length === 0 ? topicActive : topicNormal)
                    }
                    onClick={() => selectTags([])}
                  >
                    All topics
                  </button>

                  {/* INDIVIDUAL TOPICS */}

                  {availableTags.map(([key, label]) => {
                    const selected = activeTags.includes(key);

                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={selected}
                        className={
                          topicChip + (selected ? topicActive : topicNormal)
                        }
                        onClick={() => toggleTag(label)}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {activeTags.length > 1 && (
                  <p
                    className="
              mt-3 text-xs
              text-slate-500
              dark:text-slate-400
            "
                  >
                    Showing PDFs that match all selected topics.
                  </p>
                )}
              </section>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between">
              <strong aria-live="polite">
                Published PDFs ({results.length} of {items.length})
              </strong>

              <button
                type="button"
                className={link}
                onClick={() => {
                  search("");

                  sort("new");

                  filter("all");

                  selectTags([]);
                }}
              >
                Reset
              </button>
            </div>
          </div>

          {!results.length && (
            <p className={box}>
              No matching PDFs. Try another title or reset the filters.
            </p>
          )}

        </>
      )}

      {/* PDF Cards */}

      {results.map((f) => {
        const row = history.get(f._id);

        const saved = !!row?.saved;

        return (
          <article
            key={f._id}
            className={
              box +
              " flex flex-wrap items-center gap-3 transition hover:border-indigo-300"
            }
          >
            <FileText
              size={28}
              className="hidden shrink-0 text-rose-500 sm:block"
            />

            <div className="min-w-0 flex-[1_1_200px]">
              <strong>{f.title}</strong>

              {/* MATERIAL TOPIC TAGS */}

              {materialTopics(f).length > 0 && (
                <div
                  className="
      mt-2 flex flex-wrap gap-2
    "
                >
                  {materialTopics(f).map((tag) => {
                    if (folderView || continueReading) return <span key={normalizeTag(tag)} className={topicChip + topicNormal}>#{tag}</span>;
                    const selected = activeTags.includes(normalizeTag(tag));

                    return (
                      <button
                        key={normalizeTag(tag)}
                        type="button"
                        aria-pressed={selected}
                        aria-label={"Filter by topic " + tag}
                        onClick={() => toggleTag(tag)}
                        className={
                          topicChip + (selected ? topicActive : topicNormal)
                        }
                      >
                        #{tag}
                      </button>
                    );
                  })}
                </div>
              )}

              <p className="mt-1 text-sm opacity-75">
                {f.location} · PDF · {size(f.bytes)}
              </p>

              {/* Progress */}

              {row && row.page > 0 && row.total > 0 && (
                <div className="mt-3 text-sm">
                  <div className="mb-1 flex flex-wrap justify-between gap-2">
                    <span>
                      Page {row.page} of {row.total}
                    </span>

                    <span
                      className="
                          font-semibold
                          text-indigo-600
                          dark:text-indigo-300
                        "
                    >
                      {Math.min(
                        100,

                        Math.floor((row.page / row.total) * 100),
                      )}
                      %
                    </span>
                  </div>

                  <progress
                    aria-label="Reading progress"
                    className="block h-2 w-full accent-indigo-600"
                    max={row.total}
                    value={row.page}
                  />
                </div>
              )}
            </div>

            {/* PDF Actions */}

            <div className={folderView ? "flex flex-wrap items-center gap-2" : "flex items-center gap-2"}>
              <button
                type="button"
                className={
                  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl transition disabled:opacity-50 " +
                  (saved
                    ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                    : "bg-slate-100 text-slate-600 hover:bg-indigo-50 dark:bg-slate-800 dark:text-slate-300")
                }
                disabled={busy}
                aria-pressed={saved}
                title={saved ? "Remove bookmark" : "Add bookmark"}
                aria-label={
                  (saved ? "Remove bookmark " : "Bookmark ") + f.title
                }
                onClick={() => save(f, !saved)}
              >
                <Bookmark size={21} fill={saved ? "currentColor" : "none"} />
              </button>

              {folderView && <PdfQuickDownload file={f} />}

              <button
                type="button"
                className={btn}
                onClick={() => open(f)}
                aria-haspopup="dialog"
              >
                <Eye size={18} />

                {row?.page ? "Resume" : "Open"}
              </button>
            </div>
          </article>
        );
      })}
    </>
  );
}

// ==========================================
// Student Library
// ==========================================

function Library({
  terms,
  initial,
}: {
  terms: Term[];

  initial: Reading[];
}) {
  const nav = useContext(StudyNav)!;

  const tab = nav.view;

  // ==========================================
  // BATCH 08.3
  // COURSE AND FOLDER NAVIGATION
  // ==========================================

  const [prefix, courseId, folderId, searchPdfId] = nav.target.split(":");

  const direct = prefix === "course";

  const cid = direct ? courseId : "";

  const fid = direct ? folderId : "";

  // ==========================================
  // FIND SELECTED SEMESTER
  // ==========================================

  const selected = cid
    ? terms.find((term) => term.courses.some((item) => item._id === cid))
    : undefined;

  // ==========================================
  // FIND SELECTED COURSE
  // ==========================================

  const selectedCourse = selected?.courses.find((item) => item._id === cid);

  // ==========================================
  // FIND AVAILABLE FOLDER
  // ==========================================

  const selectedFolder = fid
    ? selectedCourse?.folders?.find(
        (item) => item.id === fid && item.archived === false,
      )
    : undefined;

  // ==========================================
  // SEMESTER STATE
  // ==========================================

  const [sid, pick] = useState(
    selected?._id ??
      terms.find((term) => term.status === "active")?._id ??
      terms[0]?._id,
  );

  // ==========================================
  // COURSE STATE
  // ==========================================

  const [course, open] = useState<Course | undefined>(selectedCourse);

  // ==========================================
  // FOLDER STATE
  // ==========================================

  const [dir, enter] = useState<Dir | undefined>(selectedFolder);

  const [history, set] = useState(
    () => new Map(initial.map((x) => [x._id, x])),
  );

  // ========================================
  // Resume From Dashboard Overview
  // ========================================

  const [pdf, show] = useState<Item | undefined>(() =>
    initial.find((x) => x._id === nav.target),
  );

  // Batch 22.3.1
  // Open PDF at matching search page

  const [searchPage, setSearchPage] = useState<number>();

  const [busy, lock] = useState(false);

  // ==========================================
  // NAVIGATION AND ERROR STATUS
  // ==========================================

  const [notice, msg] = useState(
    direct
      ? !selectedCourse
        ? "Course unavailable."
        : fid && !selectedFolder
          ? "Folder unavailable or archived."
          : ""
      : nav.target && !pdf
        ? "This PDF is no longer available."
        : "",
  );
  const queue = useRef(Promise.resolve());

  const term = terms.find((t) => t._id === sid) ?? terms[0];

  const path =
    course && dir
      ? "/study/materials/" +
        encodeURIComponent(course._id) +
        "/" +
        encodeURIComponent(dir.id)
      : "";

  // ==========================================
  // BATCH 16 — GLOBAL SEARCH PDF NAVIGATION
  // ==========================================

  const searchHandled = useRef("");

  useEffect(() => {
    if (!direct || !searchPdfId || !path || !course || !dir) {
      return;
    }

    const target = path + ":" + searchPdfId;

    if (searchHandled.current === target) {
      return;
    }

    let active = true;

    const location = course.code + " / " + dir.name;

    async function openSearchPdf() {
      try {
        msg("Opening PDF…");

        const files = await api<Pdf[]>(path, undefined, true);

        if (!active) return;

        const selected = files.find((file) => file._id === searchPdfId);

        if (!selected) {
          msg("This PDF is no longer available.");

          return;
        }

        searchHandled.current = target;

        show({
          ...selected,

          path,

          location,
        });

        msg("");
      } catch {
        if (active) {
          msg("Unable to open PDF. Please try again.");
        }
      }
    }

    void openSearchPdf();

    return () => {
      active = false;
    };
  }, [direct, searchPdfId, path, course, dir]);

  // ==========================================
  // UPDATE LOCAL READING STATE
  // ==========================================

  function update(
    f: Item,

    change: Partial<Reading>,
  ) {
    set((old) => {
      const next = new Map(old);

      const previous = old.get(f._id);

      const current: Reading = {
        saved: false,

        savedAt: 0,

        page: 0,

        total: 0,

        readAt: 0,

        ...f,

        ...previous,

        ...change,
      };

      next.set(
        f._id,

        current,
      );

      return next;
    });
  }

  // ========================================
  // Add / Remove Bookmark
  // ========================================

  async function save(
    f: Item,

    saved: boolean,
  ) {
    if (busy) return;

    lock(true);

    try {
      await api(
        "/study/reading/" + f._id,

        {
          saved,
        },

        true,

        "PATCH",
      );

      update(f, {
        saved,

        savedAt: Date.now(),
      });

      msg(saved ? "Bookmark saved." : "Bookmark removed.");
    } catch {
      msg("Bookmark could not be saved. Try again.");
    } finally {
      lock(false);
    }
  }

  // ========================================
  // Save Reading Progress
  // ========================================

  function progress(
    f: Item,

    page: number,

    total: number,
  ) {
    queue.current = queue.current.then(async () => {
      try {
        await api(
          "/study/reading/" + f._id,

          {
            page,

            total,
          },

          true,

          "PATCH",
        );

        update(f, {
          page,

          total,

          readAt: Date.now(),
        });

        msg("Reading progress saved.");
      } catch {
        msg("Progress could not be saved. Check your connection.");
      }
    });
  }

  // ========================================
  // Bookmarked Materials
  // ========================================

  const saved = [...history.values()]
    .filter((x) => x.saved)
    .sort((a, b) => b.savedAt - a.savedAt);

  // ========================================
  // Reading History
  // ========================================

  const recent = [...history.values()]
    .filter((x) => x.page > 0)
    .sort((a, b) => b.readAt - a.readAt);

  const props = {
    history,

    save,

    open: (file: Item, page?: number) => {
      setSearchPage(page);

      show(file);
    },

    busy,
  };

  const tabs: View[] = ["Browse", "Bookmarks", "Continue reading"];

  return (
    <>
      {/* Synchronized Navigation */}

      <nav
        aria-label="Study materials"
        className="
          flex flex-wrap
          items-center gap-2
        "
      >
        {tabs.map((t) => (
          <button
            type="button"
            key={t}
            className={tab === t ? btn : link}
            aria-pressed={tab === t}
            onClick={() => nav.choose(t)}
          >
            {t}

            {t === "Bookmarks" && " (" + saved.length + ")"}

            {t === "Continue reading" && " (" + recent.length + ")"}
          </button>
        ))}
      </nav>

      {/* Notification */}

      {notice && (
        <p
          role="status"
          className="
            rounded-xl
            bg-indigo-50
            px-4 py-3
            text-sm
            text-indigo-800
            dark:bg-indigo-950
            dark:text-indigo-200
          "
        >
          {notice}
        </p>
      )}

      {/* Bookmarks / Continue Reading */}

      {tab !== "Browse" ? (
        <List
          key={tab}
          continueReading={tab === "Continue reading"}
          {...props}
          items={tab === "Bookmarks" ? saved : recent}
          empty={
            tab === "Bookmarks"
              ? "No bookmarks yet."
              : "Open a PDF to start reading."
          }
        />
      ) : !term ? (
        <p className={box}>No semesters available.</p>
      ) : (
        <>
          {/* ======================================
    SEMESTER SELECTOR
====================================== */}

          <div className={box}>
            <Picker
              terms={terms}
              id={term._id}
              pick={(id) => {
                pick(id);

                open(undefined);

                enter(undefined);

                msg("");

                nav.clear();
              }}
            />
          </div>

          {/* ======================================
    COURSE SELECTION
====================================== */}

          {!course ? (
            <>
              <div>
                <h3 className="text-lg font-bold">
                  Courses ({term.courses.length})
                </h3>

                <p
                  className="
          mt-1 text-sm
          text-slate-600
          dark:text-slate-300
        "
                >
                  Select a course to browse its study resources.
                </p>
              </div>

              {term.courses.length ? (
                <div className={grid}>
                  {term.courses.map((item) => {
                    const available = (item.folders ?? []).filter(
                      (folder) => folder.archived === false,
                    );

                    return (
                      <button
                        key={item._id}
                        type="button"
                        className={card}
                        onClick={() => {
                          open(item);

                          enter(undefined);

                          msg("");

                          nav.clear();
                        }}
                      >
                        <span
                          className="
                  grid size-12 shrink-0
                  place-items-center
                  rounded-xl
                  bg-indigo-100
                  text-indigo-700
                  dark:bg-indigo-950
                  dark:text-indigo-300
                "
                        >
                          <BookOpen size={23} />
                        </span>

                        <span className="min-w-0 flex-1">
                          <strong className="block">{item.code}</strong>

                          <span className="mt-1 block">{item.name}</span>

                          <span
                            className="
                    mt-2 flex flex-wrap
                    items-center gap-2
                    text-sm opacity-75
                  "
                          >
                            {item.type === "Sessional" ? "Lab" : "Theory"}
                            <span>·</span>
                            <Folder size={16} className="text-amber-500" />
                            {available.length} folders
                          </span>
                        </span>

                        <ChevronRight
                          size={19}
                          className="
                  shrink-0
                  text-indigo-500
                "
                        />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className={box}>No courses available in this semester.</p>
              )}
            </>
          ) : (
            <>
              {/* ==================================
        FOLDER BROWSER
    ================================== */}

              <FolderBrowser
                key={course._id}
                course={course}
                folder={dir}
                backToCourses={() => {
                  open(undefined);

                  enter(undefined);

                  msg("");

                  nav.clear();
                }}
                backToFolders={() => {
                  enter(undefined);

                  msg("");

                  nav.clear();
                }}
                openFolder={(folder) => {
                  enter(folder);

                  msg("");

                  nav.clear();
                }}
              />

              {/* ==================================
        PUBLISHED PDF LIST
    ================================== */}

              {dir && path && (
                <Load<Pdf> key={path} path={path}>
                  {(files) => (
                    <List
                      {...props}
                      folderView
                      empty="No published PDFs in this folder."
                      items={files.map((file) => ({
                        ...file,

                        path,

                        location: course.code + " / " + dir.name,
                      }))}
                    />
                  )}
                </Load>
              )}
            </>
          )}
        </>
      )}
      {/* Secure PDF Viewer */}

      {pdf && (
        <StudentPdfViewer
          path={pdf.path + "?pdf=" + encodeURIComponent(pdf._id)}
          title={pdf.title}
          bytes={pdf.bytes}
          close={() => {
            show(undefined);

            setSearchPage(undefined);

            nav.clear();
          }}
          start={searchPage ?? (history.get(pdf._id)?.page || 1)}
          progress={(page, total) =>
            progress(
              pdf,

              page,

              total,
            )
          }
        />
      )}
    </>
  );
}

// ==========================================
// Main Student Materials Component
// ==========================================

export default function StudentMaterials() {
  return (
    <section
      className="
        min-w-0 space-y-4
        [overflow-wrap:anywhere]
        text-slate-900
        dark:text-slate-100
      "
    >
      <h2 className="text-2xl font-bold">Study materials</h2>

      <Load<Term> path="/study/semesters">
        {(terms) => (
          <Load<Reading> path="/study/reading">
            {(initial) => (
              <Library
                initial={initial}
                terms={terms.filter((t) =>
                  ["active", "archived"].includes(t.status),
                )}
              />
            )}
          </Load>
        )}
      </Load>
    </section>
  );
}
