"use client";
import { confirmStudy } from "@/lib/confirm-study";
import BulkMaterials from "./BulkMaterials";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { api } from "@/lib/auth-api";

import { sendPdf } from "./queue09";

import MaterialActionMenu from "./MaterialActionMenu";

import ResourceLinks from "./ResourceLinks";

// ==========================================
// Types
// ==========================================

type Item = {
  _id: string;
  folderId: string;
  title: string;
  status: string;
  bytes?: number;
  createdAt?: string;
};

type Term = {
  _id: string;
  level: number;
  semester: number;
  status: string;

  courses: {
    _id: string;
    code: string;
    name: string;

    folders: {
      id: string;
      name: string;
    }[];

    items: Item[];
  }[];
};

type Entry = {
  id: string;
  file: File;
  offset: number;
};

type Stats = {
  saved: number;
  linked: number;
  skipped: string[];
  processed: number;
};

// ==========================================
// Default Statistics
// ==========================================

const empty: Stats = {
  saved: 0,
  linked: 0,
  skipped: [],
  processed: 0,
};

// ==========================================
// UI Styles
// ==========================================

const box =
  "min-w-0 space-y-4 rounded-2xl border " +
  "border-slate-200 bg-white p-4 shadow-sm " +
  "sm:p-5 dark:border-slate-700 " +
  "dark:bg-[#19223b]";

const field =
  "mt-2 block w-full min-w-0 rounded-xl " +
  "border border-slate-300 bg-white p-3 " +
  "text-base outline-none " +
  "focus:border-indigo-500 " +
  "focus:ring-2 focus:ring-indigo-200 " +
  "disabled:opacity-60 " +
  "dark:border-slate-600 " +
  "dark:bg-[#101629] dark:text-white";

const btn =
  "rounded-xl bg-indigo-600 px-4 py-3 " +
  "text-sm font-semibold text-white " +
  "transition hover:bg-indigo-700 " +
  "disabled:cursor-not-allowed " +
  "disabled:opacity-50";

const badge =
  "rounded-full bg-indigo-100 px-3 py-1 " +
  "text-xs font-semibold text-indigo-800 " +
  "dark:bg-indigo-950 dark:text-indigo-200";

const pdf =
  "shrink-0 rounded-xl bg-rose-100 p-3 " +
  "text-xs font-bold text-rose-700 " +
  "dark:bg-rose-950 dark:text-rose-200";

const muted =
  "text-sm text-slate-600 " +
  "dark:text-slate-300";

// ==========================================
// File Size Formatter
// ==========================================

function size(bytes: number) {
  if (bytes < 1024) {
    return Math.round(bytes) + " B";
  }

  if (bytes < 1024 * 1024) {
    return (
      (bytes / 1024).toFixed(1) +
      " KB"
    );
  }

  if (bytes < 1024 * 1024 * 1024) {
    return (
      (bytes / 1024 / 1024).toFixed(2) +
      " MB"
    );
  }

  return (
    (bytes / 1024 / 1024 / 1024)
      .toFixed(2) + " GB"
  );
}

// ==========================================
// Remaining Time Formatter
// ==========================================

function duration(seconds: number) {
  const value = Math.ceil(seconds);

  if (value >= 3600) {
    return (
      Math.floor(value / 3600) +
      "h " +
      Math.floor((value % 3600) / 60) +
      "m"
    );
  }

  if (value >= 60) {
    return (
      Math.floor(value / 60) +
      "m " +
      (value % 60) +
      "s"
    );
  }

  return value + "s";
}

// ==========================================
// Reusable Progress Bar
// ==========================================

function Bar({
  value,
  label,
}: {
  value: number;
  label: string;
}) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className="
        h-2.5 overflow-hidden
        rounded-full bg-slate-200
        dark:bg-slate-700
      "
    >
      <div
        className="
          h-full rounded-full
          bg-indigo-600
          transition-all duration-300
          dark:bg-indigo-400
        "
        style={{
          width: value + "%",
        }}
      />
    </div>
  );
}

// ==========================================
// Main Component
// ==========================================

export default function ManageMaterials() {
  // ========================================
  // Academic Data
  // ========================================

  const [rows, setRows] =
    useState<Term[]>([]);

  const [sid, setSid] = useState("");

  const [cid, setCid] = useState("");

  const [fid, setFid] = useState("");

  // ========================================
  // Upload Queue
  // ========================================

  const [queue, setQueue] =
    useState<Entry[]>([]);

  const [stats, setStats] =
    useState<Stats>(empty);

  const [busy, setBusy] =
    useState(false);

  const [drag, setDrag] =
    useState(false);

  // ========================================
  // Upload Status
  // ========================================

  const [phase, setPhase] =
    useState("");

  const [warning, setWarning] =
    useState("");

  const [speed, setSpeed] =
    useState(0);

  // ========================================
  // Loading State
  // ========================================

  const [loading, setLoading] =
    useState(true);

  const [revision, reload] =
    useState(0);

  // ========================================
  // References
  // ========================================

  const picker =
    useRef<HTMLInputElement>(null);

  const running = useRef(false);

  const live = useRef(true);

  // ========================================
  // Academic Selection
  // ========================================

  const term =
    rows.find(
      (item) => item._id === sid
    ) ?? rows[0];

  const course =
    term?.courses.find(
      (item) => item._id === cid
    );

  const folder =
    course?.folders.find(
      (item) => item.id === fid
    );

  const items = useMemo(
    () =>
      course?.items.filter(
        (item) => item.folderId === fid
      ) ?? [],
    [course, fid]
  );

  const locked =
    busy || queue.length > 0;

  // ========================================
  // Overall Upload Statistics
  // ========================================

  const done =
    stats.saved +
    stats.linked +
    stats.skipped.length;

  const count =
    done + queue.length;

  const total =
    stats.processed +
    queue.reduce(
      (sum, entry) =>
        sum + entry.file.size,
      0
    );

  const remaining =
    queue.reduce(
      (sum, entry) =>
        sum +
        entry.file.size -
        entry.offset,
      0
    );

  const processed =
    total - remaining;

  const percent = total
    ? Math.floor(
        (processed * 100) / total
      )
    : 0;

  // ========================================
  // Load Materials
  // ========================================

  useEffect(() => {
    live.current = true;

    let valid = true;

    api<Term[]>(
      "/admin/materials",
      undefined,
      true
    )
      .then((data) => {
        if (valid) {
          setRows(data);
        }
      })
      .catch(() => {
        if (valid) {
          setWarning(
            "Could not load materials. Refresh."
          );
        }
      })
      .finally(() => {
        if (valid) {
          setLoading(false);
        }
      });

    return () => {
      valid = false;

      live.current = false;
    };
  }, [revision]);

  // ========================================
  // Browser Closing Warning
  // ========================================

  useEffect(() => {
    if (!locked) return;

    const stop = (
      event: BeforeUnloadEvent
    ) => {
      event.preventDefault();

      event.returnValue = true;
    };

    window.addEventListener(
      "beforeunload",
      stop
    );

    return () => {
      window.removeEventListener(
        "beforeunload",
        stop
      );
    };
  }, [locked]);

  // ========================================
  // Reset Upload Information
  // ========================================

  function reset() {
    setPhase("");

    setWarning("");

    setStats(empty);

    setSpeed(0);

    setDrag(false);
  }

  // ========================================
  // Refresh Materials
  // ========================================

  async function refresh() {
    if (locked) return;

    reset();

    setLoading(true);

    reload((value) => value + 1);
  }

  // ========================================
  // Add Multiple PDF Files
  // ========================================

  function addFiles(
    files: FileList | null
  ) {
    if (
      !files?.length ||
      running.current ||
      !folder
    ) {
      return;
    }

    const list = [...queue];

    const invalid: string[] = [];

    for (const file of Array.from(files)) {
      if (
        !file.size ||

        file.size > 14e9 ||

        !/^[^/\\\x00-\x1f]{1,180}\.pdf$/iu.test(
          file.name
        )
      ) {
        invalid.push(file.name);

        continue;
      }

      list.push({
        file,

        id: crypto.randomUUID(),

        offset: 0,
      });
    }

    // Reset previous completed batch

    if (!queue.length && list.length) {
      reset();
    }

    setQueue(list);

    setWarning(
      invalid.length
        ? "Skipped invalid files: " +
            invalid.join(", ")
        : ""
    );
  }

  // ========================================
  // Remove Individual File
  // ========================================

  async function removeFile(entry: Entry) {
    if (running.current) return;

    if (entry.offset > 0) {
      const confirmed =
        await confirmStudy(
          "This upload has already started. " +
            "Removing it will lose its local " +
            "resume progress. The server session " +
            "may remain active for up to 30 minutes. " +
            "Continue?"
        );

      if (!confirmed) return;
    }

    setQueue((old) =>
      old.filter(
        (current) =>
          current.id !== entry.id
      )
    );

    setWarning("");

    setPhase("");

    setSpeed(0);

    if (queue.length === 1) {
      setStats(empty);
    }
  }

  // ========================================
  // Smart Upload System
  // ========================================

  async function upload() {
    if (
      !course ||
      !folder ||
      running.current ||
      !queue.length
    ) {
      return;
    }

    running.current = true;

    setBusy(true);

    setWarning("");

    setSpeed(0);

    // ======================================
    // Speed Calculation
    // ======================================

    let bytes = 0;

    let elapsed = 0;

    let start: number | null = null;

    function updateSpeed() {
      const milliseconds =
        elapsed +
        (
          start === null
            ? 0
            : performance.now() - start
        );

      if (live.current) {
        setSpeed(
          milliseconds > 0
            ? (bytes * 1000) /
              milliseconds
            : 0
        );
      }
    }

    // Update speed every second

    const timer = window.setInterval(
      updateSpeed,
      1000
    );

    try {
      // ====================================
      // Sequential Queue Processing
      // ====================================

      for (const entry of queue) {
        if (!live.current) return;

        // Highest confirmed offset

        let high = entry.offset;

        const result = await sendPdf(
          entry,

          course._id,

          folder.id,

          () => live.current,

          // ================================
          // Progress Callback
          // ================================

          (next) => {
            if (!live.current) return;

            // Count only newly confirmed bytes

            if (
              start !== null &&
              next > high
            ) {
              bytes += next - high;
            }

            high = Math.max(
              high,
              next
            );

            setQueue((old) =>
              old.map((current) =>
                current.id === entry.id
                  ? {
                      ...current,

                      offset: next,
                    }
                  : current
              )
            );

            updateSpeed();
          },

          // ================================
          // Upload Status Callback
          // ================================

          (text) => {
            if (!live.current) return;

            // Start timer after hashing
            // and duplicate checking.

            if (
              start === null &&
              (
                text.startsWith(
                  "Uploading"
                ) ||
                text.startsWith(
                  "Validating"
                )
              )
            ) {
              start = performance.now();
            }

            setPhase(text);
          }
        );

        if (!live.current) return;

        // ==================================
        // Final Chunk Confirmation
        // ==================================

        if (start !== null) {
          if (
            result.action === "saved"
          ) {
            bytes +=
              entry.file.size - high;
          }

          elapsed +=
            performance.now() - start;

          start = null;

          updateSpeed();
        }

        // ==================================
        // Duplicate and Reference Handling
        // ==================================

        const duplicate =
          result.action === "duplicate";

        const linked =
          result.action === "linked";

        // ==================================
        // Update Batch Statistics
        // ==================================

        setStats((previous) => ({
          processed:
            previous.processed +
            entry.file.size,

          saved:
            previous.saved +
            Number(!duplicate && !linked),

          linked:
            previous.linked +
            Number(linked),

          skipped: duplicate
            ? [
                ...previous.skipped,
                entry.file.name,
              ]
            : previous.skipped,
        }));

        // ==================================
        // Add New Draft to Materials
        // ==================================

        if (!duplicate) {
          const item: Item = {
            _id: result.id,

            folderId: folder.id,

            title: entry.file.name.slice(
              0,
              -4
            ),

            bytes: entry.file.size,

            status: "draft",
          };

          setRows((old) =>
            old.map((currentTerm) => {
              if (
                currentTerm._id !==
                term._id
              ) {
                return currentTerm;
              }

              return {
                ...currentTerm,

                courses:
                  currentTerm.courses.map(
                    (currentCourse) => {
                      if (
                        currentCourse._id !==
                        course._id
                      ) {
                        return currentCourse;
                      }

                      return {
                        ...currentCourse,

                        items: [
                          item,

                          ...currentCourse.items.filter(
                            (existing) =>
                              existing._id !==
                              item._id
                          ),
                        ],
                      };
                    }
                  ),
              };
            })
          );
        }

        // ==================================
        // Remove Completed Queue Entry
        // ==================================

        setQueue((old) =>
          old.filter(
            (current) =>
              current.id !== entry.id
          )
        );
      }

      setPhase("");

    } catch (error) {
      if (live.current) {
        setPhase("Paused");

        setWarning(
          (
            error instanceof Error
              ? error.message
              : "Upload interrupted."
          ) +
            " Queue stopped. Check the current file and retry."
        );
      }

    } finally {
      window.clearInterval(timer);

      running.current = false;

      if (live.current) {
        setBusy(false);
      }
    }
  }

  // ========================================
  // User Interface
  // ========================================

  return (
    <section
      className="
        grid min-w-0 grid-cols-1
        gap-5 pb-20 lg:pb-0
      "
    >
      {/* Header */}

      <header
        className="
          flex flex-wrap items-center
          justify-between gap-3
        "
      >
        <div>
          <h1
            className="
              font-display text-2xl
              font-bold
            "
          >
            Manage materials
          </h1>

          <p className={muted + " mt-1"}>
            HSTU · CSE 24 · Study resources
          </p>
        </div>

        <button
          type="button"
          disabled={locked || loading}
          onClick={refresh}
          className="
            rounded-xl bg-indigo-50
            px-4 py-3 text-sm
            font-semibold text-indigo-700
            transition hover:bg-indigo-100
            disabled:opacity-50
            dark:bg-indigo-950
            dark:text-indigo-200
          "
        >
          Refresh
        </button>
      </header>

      {/* Error Message */}

      {warning && (
        <div
          role="alert"
          className="
            wrap-anywhere rounded-xl
            bg-rose-100 p-4 text-sm
            font-medium text-rose-900
            dark:bg-rose-950
            dark:text-rose-200
          "
        >
          {warning}
        </div>
      )}

      {/* Loading */}

      {loading ? (
        <div className={box}>
          Loading materials…
        </div>
      ) : !term ? (
        <div className={box}>
          No semesters available.
        </div>
      ) : (
        <>
          {/* Academic Selection */}

          <fieldset
            disabled={locked}
            className={
              box +
              " grid grid-cols-1 gap-3 " +
              "text-sm font-semibold " +
              "lg:grid-cols-3 lg:space-y-0"
            }
          >
            {/* Semester */}

            <label className="min-w-0">
              Semester

              <select
                className={field}
                value={term._id}
                onChange={(event) => {
                  setSid(event.target.value);

                  setCid("");

                  setFid("");

                  reset();
                }}
              >
                {rows.map((t) => (
                  <option
                    key={t._id}
                    value={t._id}
                  >
                    CSE 24 · {t.level}-
                    {t.semester} · {t.status}
                  </option>
                ))}
              </select>
            </label>

            {/* Course */}

            <label className="min-w-0">
              Course

              <select
                className={field}
                value={cid}
                onChange={(event) => {
                  setCid(event.target.value);

                  setFid("");

                  reset();
                }}
              >
                <option value="">
                  Select course
                </option>

                {term.courses.map(
                  (current) => (
                    <option
                      key={current._id}
                      value={current._id}
                    >
                      {current.code} ·{" "}
                      {current.name}
                    </option>
                  )
                )}
              </select>
            </label>

            {/* Folder */}

            <label className="min-w-0">
              Folder

              <select
                className={field}
                value={fid}
                disabled={
                  !course?.folders.length
                }
                onChange={(event) => {
                  setFid(event.target.value);

                  reset();
                }}
              >
                <option value="">
                  Select folder
                </option>

                {course?.folders.map(
                  (current) => (
                    <option
                      key={current.id}
                      value={current.id}
                    >
                      {current.name}
                    </option>
                  )
                )}
              </select>
            </label>
          </fieldset>

          {/* Empty State */}

          {!folder ? (
            <div className={box}>
              {course &&
              !course.folders.length
                ? "Create a folder under Courses first."
                : "Select a course and folder."}
            </div>
          ) : (
            <>
              {/* Upload Section */}

              <div className={box}>
                <div>
                  <h2
                    className="
                      text-lg font-bold
                    "
                  >
                    Upload materials
                  </h2>

                  <p
                    className={muted + " mt-1"}
                  >
                    {course?.code} ·{" "}
                    {folder.name}
                  </p>
                </div>

                {/* Hidden File Input */}

                <input
                  ref={picker}
                  hidden
                  type="file"
                  multiple
                  accept=".pdf,application/pdf"
                  onChange={(event) => {
                    addFiles(
                      event.target.files
                    );

                    event.target.value = "";
                  }}
                />

                {/* Drag and Drop */}

                <div
                  onDragOver={(event) => {
                    event.preventDefault();

                    if (!busy) {
                      setDrag(true);
                    }
                  }}
                  onDragLeave={() => {
                    setDrag(false);
                  }}
                  onDrop={(event) => {
                    event.preventDefault();

                    setDrag(false);

                    addFiles(
                      event.dataTransfer.files
                    );
                  }}
                  className={
                    "rounded-2xl border-2 " +
                    "border-dashed p-5 " +
                    "text-center transition " +
                    (
                      drag
                        ? "border-indigo-600 " +
                          "bg-indigo-100 " +
                          "dark:bg-indigo-950"
                        : "border-indigo-300 " +
                          "bg-indigo-50/40 " +
                          "dark:border-indigo-700 " +
                          "dark:bg-indigo-950/20"
                    )
                  }
                >
                  {/* Upload Icon */}

                  <div
                    className="
                      pointer-events-none
                      mx-auto mb-4 flex
                      size-14 items-center
                      justify-center rounded-2xl
                      bg-indigo-100
                      text-indigo-600
                      dark:bg-indigo-900
                      dark:text-indigo-200
                    "
                  >
                    <svg
                      width="28"
                      height="28"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M12 16V3" />

                      <path d="m6 9 6-6 6 6" />

                      <path
                        d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"
                      />
                    </svg>
                  </div>

                  <p
                    className="
                      pointer-events-none
                      font-semibold
                    "
                  >
                    {drag
                      ? "Release to add PDFs"
                      : "Drag & drop PDF files here"}
                  </p>

                  <p
                    className={
                      muted + " mb-4 mt-1"
                    }
                  >
                    Or select files from your device
                  </p>

                  <button
                    type="button"
                    className={btn}
                    disabled={busy}
                    onClick={() =>
                      picker.current?.click()
                    }
                  >
                    {queue.length
                      ? "+ Add more PDFs"
                      : "Choose PDFs"}
                  </button>

                  <p
                    className="
                      mt-4 text-xs
                      text-slate-500
                      dark:text-slate-400
                    "
                  >
                    PDF only · Multiple files
                    supported · Large files
                    supported
                  </p>

                  <p
                    className="
                      mt-2 text-xs font-medium
                      text-indigo-600
                      dark:text-indigo-300
                    "
                  >
                    Duplicate files are checked
                    automatically.
                  </p>
                </div>

                {/* ========================= */}
                {/* Overall Upload Progress   */}
                {/* ========================= */}

                {count > 0 && (
                  <div
                    className="
                      min-w-0 space-y-4
                      rounded-2xl border
                      border-indigo-200
                      bg-indigo-50/50 p-4
                      dark:border-indigo-800
                      dark:bg-indigo-950/30
                    "
                  >
                    {/* Overall Header */}

                    <div
                      className="
                        flex flex-wrap
                        items-center
                        justify-between gap-2
                      "
                    >
                      <h3
                        className="
                          text-base font-bold
                        "
                      >
                        {queue.length
                          ? "Overall progress"
                          : "Queue complete"}
                      </h3>

                      <span
                        className="
                          text-xl font-bold
                          tabular-nums
                          text-indigo-600
                          dark:text-indigo-300
                        "
                      >
                        {percent}%
                      </span>
                    </div>

                    {/* Overall Progress Bar */}

                    <Bar
                      value={percent}
                      label="Overall progress"
                    />

                    {/* Overall File Details */}

                    <div
                      className={
                        muted +
                        " flex flex-wrap " +
                        "justify-between gap-2"
                      }
                    >
                      <span>
                        {done} / {count} files
                        processed
                      </span>

                      <span>
                        {size(processed)}
                        {" / "}
                        {size(total)}
                      </span>
                    </div>

                    {/* Speed ETA Remaining */}

                    <div
                      className="
                        grid min-w-0
                        grid-cols-1 gap-3
                        sm:grid-cols-3
                      "
                    >
                      {/* Upload Speed */}

                      <div
                        className="
                          min-w-0 rounded-xl
                          border border-slate-100
                          bg-white p-3 shadow-sm
                          dark:border-slate-700
                          dark:bg-slate-900
                        "
                      >
                        <p className={muted}>
                          Avg. upload speed
                        </p>

                        <p
                          className="
                            mt-2 wrap-anywhere
                            text-lg font-bold
                            tabular-nums
                            text-indigo-600
                            dark:text-indigo-300
                          "
                        >
                          {speed > 0 &&
                          (busy || !remaining)
                            ? size(speed) + "/s"
                            : "—"}
                        </p>
                      </div>

                      {/* Estimated Time */}

                      <div
                        className="
                          min-w-0 rounded-xl
                          border border-slate-100
                          bg-white p-3 shadow-sm
                          dark:border-slate-700
                          dark:bg-slate-900
                        "
                      >
                        <p className={muted}>
                          Estimated time left
                        </p>

                        <p
                          className="
                            mt-2 wrap-anywhere
                            text-lg font-bold
                            tabular-nums
                            text-emerald-700
                            dark:text-emerald-300
                          "
                        >
                          {!remaining
                            ? "Complete"
                            : busy && speed > 0
                              ? duration(
                                  remaining /
                                    speed
                                )
                              : "—"}
                        </p>
                      </div>

                      {/* Remaining Size */}

                      <div
                        className="
                          min-w-0 rounded-xl
                          border border-slate-100
                          bg-white p-3 shadow-sm
                          dark:border-slate-700
                          dark:bg-slate-900
                        "
                      >
                        <p className={muted}>
                          Remaining
                        </p>

                        <p
                          className="
                            mt-2 wrap-anywhere
                            text-lg font-bold
                            tabular-nums
                            text-slate-800
                            dark:text-slate-100
                          "
                        >
                          {size(remaining)}
                        </p>
                      </div>
                    </div>

                    {/* Current Status */}

                    {phase && (
                      <p
                        role="status"
                        className="
                          wrap-anywhere
                          text-sm font-semibold
                          text-indigo-700
                          dark:text-indigo-300
                        "
                      >
                        {busy
                          ? (done + 1) +
                            "/" +
                            count +
                            " · " +
                            phase
                          : phase}
                      </p>
                    )}

                    {/* Batch Summary */}

                    <div
                      className="
                        flex flex-wrap gap-2
                      "
                    >
                      <span
                        className="
                          rounded-full
                          bg-emerald-100
                          px-3 py-1 text-xs
                          font-semibold
                          text-emerald-800
                          dark:bg-emerald-950
                          dark:text-emerald-200
                        "
                      >
                        {stats.saved} uploaded
                      </span>

                      <span className={badge}>
                        {stats.linked} linked
                      </span>

                      <span
                        className="
                          rounded-full
                          bg-amber-100
                          px-3 py-1 text-xs
                          font-semibold
                          text-amber-800
                          dark:bg-amber-950
                          dark:text-amber-200
                        "
                      >
                        {stats.skipped.length}
                        {" "}duplicates skipped
                      </span>
                    </div>

                    {/* Duplicate File Names */}

                    {stats.skipped.length > 0 && (
                      <p
                        className={
                          muted +
                          " wrap-anywhere"
                        }
                      >
                        Already available:{" "}
                        {stats.skipped.join(", ")}
                      </p>
                    )}
                  </div>
                )}

                {/* ========================= */}
                {/* Individual Upload Queue   */}
                {/* ========================= */}

                {queue.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-bold">
                      Upload queue ({queue.length})
                    </h3>

                    {queue.map(
                      (entry, index) => {
                        const {
                          file,
                          id,
                          offset,
                        } = entry;

                        const individualPercent =
                          Math.floor(
                            (offset * 100) /
                              file.size
                          );

                        const active =
                          index === 0 && busy;

                        return (
                          <article
                            key={id}
                            className={
                              "min-w-0 space-y-3 " +
                              "rounded-xl border " +
                              "p-3 sm:p-4 " +
                              (
                                active
                                  ? "border-indigo-300 " +
                                    "bg-indigo-50/50 " +
                                    "dark:bg-indigo-950/30"
                                  : "border-slate-200 " +
                                    "bg-slate-50 " +
                                    "dark:border-slate-700 " +
                                    "dark:bg-slate-900/50"
                              )
                            }
                          >
                            {/* File Details */}

                            <div
                              className="
                                flex items-center
                                gap-3
                              "
                            >
                              <span className={pdf}>
                                PDF
                              </span>

                              <div
                                className="
                                  min-w-0 flex-1
                                "
                              >
                                <p
                                  className="
                                    wrap-anywhere
                                    text-sm
                                    font-semibold
                                  "
                                >
                                  {file.name}
                                </p>

                                <p
                                  className={
                                    muted + " mt-1"
                                  }
                                >
                                  {size(file.size)}
                                </p>
                              </div>

                              {!busy && (
                                <button
                                  type="button"
                                  aria-label={
                                    "Remove " +
                                    file.name
                                  }
                                  className="
                                    shrink-0
                                    rounded-lg
                                    px-3 py-2
                                    text-lg
                                    text-rose-600
                                    hover:bg-rose-100
                                    dark:text-rose-300
                                    dark:hover:bg-rose-950
                                  "
                                  onClick={() =>
                                    removeFile(entry)
                                  }
                                >
                                  ×
                                </button>
                              )}
                            </div>

                            {/* Individual Progress */}

                            <Bar
                              value={
                                individualPercent
                              }
                              label={file.name}
                            />

                            <div
                              className="
                                flex flex-wrap
                                items-center
                                justify-between
                                gap-2 text-xs
                              "
                            >
                              <span
                                className="
                                  text-slate-600
                                  dark:text-slate-300
                                "
                              >
                                {size(offset)}
                                {" / "}
                                {size(file.size)}
                              </span>

                              <span
                                className={
                                  "font-semibold " +
                                  (
                                    active
                                      ? "text-indigo-600 " +
                                        "dark:text-indigo-300"
                                      : "text-slate-500 " +
                                        "dark:text-slate-400"
                                  )
                                }
                              >
                                {index > 0
                                  ? "Waiting"
                                  : busy
                                    ? phase.startsWith(
                                        "Checking"
                                      )
                                      ? "Checking…"
                                      : individualPercent +
                                        "% confirmed"
                                    : offset > 0
                                      ? individualPercent +
                                        "% · Paused"
                                      : "Ready"}
                              </span>
                            </div>
                          </article>
                        );
                      }
                    )}

                    <p
                      className="
                        text-sm font-medium
                        text-amber-700
                        dark:text-amber-300
                      "
                    >
                      Keep this page open until
                      all uploads are complete.
                    </p>
                  </div>
                )}

                {/* Upload Button */}

                <button
                  type="button"
                  className={btn + " w-full"}
                  disabled={
                    !queue.length || busy
                  }
                  onClick={upload}
                >
                  {busy
                    ? "Processing…"
                    : phase === "Paused"
                      ? "Resume queue"
                      : queue.length > 1
                        ? "Upload " +
                          queue.length +
                          " PDFs as drafts"
                        : "Upload as draft"}
                </button>

                <p className={muted}>
                  Draft materials are hidden
                  from students.
                </p>
              </div>

              {/* ======================================
    BATCH 08.7
    EXTERNAL LINKS MANAGEMENT
====================================== */}

{course && folder && (
  <ResourceLinks
    key={
      course._id +
      ":" +
      folder.id
    }

    cid={course._id}

    fid={folder.id}

    admin={true}
  />
)}

              {/* ========================= */}
              {/* Materials List */}

              <MaterialList
                key={JSON.stringify([
                  term._id,
                  cid,
                  fid,
                ])}
                items={items}

                onRemoved={(id) =>
                  setRows((old) =>
                    old.map((termRow) =>
                      termRow._id !== term._id
                        ? termRow
                        : {
                            ...termRow,

                            courses:
                              termRow.courses.map(
                                (currentCourse) =>
                                  currentCourse._id !== cid
                                    ? currentCourse
                                    : {
                                        ...currentCourse,

                                        items:
                                          currentCourse.items.filter(
                                            (currentItem) =>
                                              currentItem._id !== id ||
                                              currentItem.folderId !== fid
                                          ),
                                      }
                              ),
                          }
                    )
                  )
                }

                onStatusChange={(id, status) => {
                  setRows((old) =>
                    old.map((termRow) =>
                      termRow._id !== term._id
                        ? termRow
                        : {
                            ...termRow,

                            courses:
                              termRow.courses.map(
                                (currentCourse) =>
                                  currentCourse._id !== cid
                                    ? currentCourse
                                    : {
                                        ...currentCourse,

                                        items:
                                          currentCourse.items.map(
                                            (currentItem) =>
                                              currentItem._id === id &&
                                              currentItem.folderId === fid
                                                ? {
                                                    ...currentItem,
                                                    status,
                                                  }
                                                : currentItem
                                          ),
                                      }
                              ),
                          }
                    )
                  );
                }}

                onRenamed={(id, title) =>
                  setRows((old) =>
                    old.map((t) =>
                      t._id !== term._id
                        ? t
                        : {
                            ...t,

                            courses:
                              t.courses.map(
                                (c) =>
                                  c._id !== cid
                                    ? c
                                    : {
                                        ...c,

                                        items:
                                          c.items.map(
                                            (i) =>
                                              i._id === id &&
                                              i.folderId === fid
                                                ? {
                                                    ...i,
                                                    title,
                                                  }
                                                : i
                                          ),
                                      }
                              ),
                          }
                    )
                  )
                }
                folder={folder.name}
                course={
                  course
                    ? course.code +
                      " · " +
                      course.name
                    : ""
                }
              />
            </>
          )}
        </>
      )}
    </section>
  );
}

// ==========================================
// Step 07.10.1
// Material Search, Filter and Sorting
// ==========================================

type MaterialFilter =
  | "all"
  | "draft"
  | "published";

type MaterialSort =
  | "new"
  | "old"
  | "az"
  | "za"
  | "big"
  | "small";

type MaterialListProps = {
  onRemoved: (id: string) => void;
  onStatusChange: (
    id: string,
    status: string
  ) => void;
  onRenamed: (
    id: string,
    title: string
  ) => void;
  items: Item[];
  folder: string;
  course: string;
};

// ==========================================
// Natural alphabetical sorting
// ==========================================

const materialCollator = new Intl.Collator(
  "en",
  {
    numeric: true,
    sensitivity: "base",
  }
);

// ==========================================
// Normalize search text
// ==========================================

function normalizeMaterialText(
  value: string
) {
  return value
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/\.pdf$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

// ==========================================
// Resolve creation timestamp
// ==========================================

function materialTimestamp(
  item: Item
) {
  const date = Date.parse(
    item.createdAt ?? ""
  );

  if (Number.isFinite(date)) {
    return date;
  }

  if (
    /^[a-f0-9]{24}$/i.test(
      item._id
    )
  ) {
    return (
      parseInt(
        item._id.slice(0, 8),
        16
      ) * 1000
    );
  }

  return Number.NaN;
}

// ==========================================
// Material List Component
// ==========================================

function MaterialList({
  onRemoved,
  onStatusChange,
  onRenamed,
  items,
  folder,
  course,
}: MaterialListProps) {
  // ========================================
  // Search state
  // ========================================

  const [query, setQuery] =
    useState("");

  // ========================================
  // Filter state
  // ========================================

  const [filter, setFilter] =
    useState<MaterialFilter>("all");

  // ========================================
  // Sorting state
  // ========================================

  const [sort, setSort] =
    useState<MaterialSort>("new");

  // ========================================
  // Active filters
  // ========================================

  const hasFilters =
    query.length > 0 ||
    filter !== "all" ||
    sort !== "new";

  // ========================================
  // Material statistics
  // ========================================

  const counts = useMemo(() => {
    let draft = 0;
    let published = 0;

    for (const item of items) {
      if (item.status === "draft") {
        draft++;
      }

      if (
        item.status === "published"
      ) {
        published++;
      }
    }

    return {
      all: items.length,
      draft,
      published,
    };
  }, [items]);

  // ========================================
  // Search, Filter and Sort
  // ========================================

  const visible = useMemo(() => {
    const search =
      normalizeMaterialText(query);

    const list = items.filter(
      (item) => {
        const matchesStatus =
          filter === "all" ||
          item.status === filter;

        const matchesSearch =
          normalizeMaterialText(
            item.title
          ).includes(search);

        return (
          matchesStatus &&
          matchesSearch
        );
      }
    );

    // Alphabetical sorting

    if (
      sort === "az" ||
      sort === "za"
    ) {
      return list.sort((a, b) => {
        const comparison =
          materialCollator.compare(
            a.title,
            b.title
          );

        return sort === "az"
          ? comparison
          : -comparison;
      });
    }

    // File size sorting

    if (
      sort === "big" ||
      sort === "small"
    ) {
      return list.sort((a, b) => {
        if (a.bytes == null) {
          return b.bytes == null
            ? 0
            : 1;
        }

        if (b.bytes == null) {
          return -1;
        }

        const difference =
          a.bytes - b.bytes;

        return sort === "big"
          ? -difference
          : difference;
      });
    }

    // Date sorting

    const validDates = list.every(
      (item) =>
        Number.isFinite(
          materialTimestamp(item)
        )
    );

    if (validDates) {
      list.sort(
        (a, b) =>
          materialTimestamp(b) -
          materialTimestamp(a)
      );
    }

    return sort === "old"
      ? list.reverse()
      : list;
  }, [
    items,
    query,
    filter,
    sort,
  ]);

  // ========================================
  // Reset all filters
  // ========================================

  function clearFilters() {
    setQuery("");
    setFilter("all");
    setSort("new");
  }

  // ========================================
  // Render
  // ========================================

  return (
    <div className={box}>
      {/* Header */}

      <div
        className="
          flex min-w-0 flex-wrap
          items-center justify-between
          gap-3
        "
      >
        <h2 className="text-lg font-bold">
          Materials ({items.length})
        </h2>

        <span
          className={
            badge +
            " max-w-full wrap-anywhere"
          }
        >
          {folder}
        </span>
      </div>

      <p
        className={
          muted + " wrap-anywhere"
        }
      >
        {course}
      </p>

      {/* Statistics */}

      <div
        className="
          flex flex-wrap
          items-center gap-2
        "
      >
        <span
          className="
            rounded-full bg-indigo-50
            px-3 py-1.5
            text-xs font-semibold
            text-indigo-700
            dark:bg-indigo-950
            dark:text-indigo-200
          "
        >
          All {counts.all}
        </span>

        <span
          className="
            rounded-full bg-amber-100
            px-3 py-1.5
            text-xs font-semibold
            text-amber-800
            dark:bg-amber-950
            dark:text-amber-200
          "
        >
          Draft {counts.draft}
        </span>

        <span
          className="
            rounded-full bg-emerald-100
            px-3 py-1.5
            text-xs font-semibold
            text-emerald-800
            dark:bg-emerald-950
            dark:text-emerald-200
          "
        >
          Published {counts.published}
        </span>
      </div>

      {/* Search and filters */}

      <div
        className="
          grid min-w-0
          grid-cols-1 gap-3
          rounded-2xl
          border border-slate-200
          bg-slate-50 p-3
          sm:grid-cols-2 sm:p-4
          lg:grid-cols-4
          dark:border-slate-700
          dark:bg-[#101629]
        "
      >
        {/* Search */}

        <label
          className="
            min-w-0 text-sm
            font-semibold
            sm:col-span-2
          "
        >
          Search materials

          <span
            className="
              relative mt-2 block
              min-w-0
            "
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="
                pointer-events-none
                absolute left-3
                top-1/2 size-5
                -translate-y-1/2
                text-slate-400
              "
            >
              <circle
                cx="11"
                cy="11"
                r="7"
              />

              <path d="m20 20-4-4" />
            </svg>

            <input
              type="search"
              autoComplete="off"
              placeholder="Search by PDF name"
              value={query}
              onChange={(event) =>
                setQuery(
                  event.target.value
                )
              }
              className="
                block w-full min-w-0
                rounded-xl border
                border-slate-300
                bg-white py-3
                pl-10 pr-3
                text-base font-normal
                text-slate-900
                outline-none
                placeholder:text-slate-400
                focus:border-indigo-500
                focus:ring-2
                focus:ring-indigo-200
                dark:border-slate-600
                dark:bg-[#19223b]
                dark:text-white
                dark:focus:ring-indigo-900
              "
            />
          </span>
        </label>

        {/* Status filter */}

        <label
          className="
            min-w-0 text-sm
            font-semibold
          "
        >
          Status

          <select
            className={field}
            value={filter}
            onChange={(event) =>
              setFilter(
                event.target
                  .value as MaterialFilter
              )
            }
          >
            <option value="all">
              All
            </option>

            <option value="draft">
              Draft
            </option>

            <option value="published">
              Published
            </option>
          </select>
        </label>

        {/* Sorting */}

        <label
          className="
            min-w-0 text-sm
            font-semibold
          "
        >
          Sort by

          <select
            className={field}
            value={sort}
            onChange={(event) =>
              setSort(
                event.target
                  .value as MaterialSort
              )
            }
          >
            <option value="new">
              Newest first
            </option>

            <option value="old">
              Oldest first
            </option>

            <option value="az">
              Name A–Z
            </option>

            <option value="za">
              Name Z–A
            </option>

            <option value="big">
              Largest first
            </option>

            <option value="small">
              Smallest first
            </option>
          </select>
        </label>
      </div>

      {/* Result count and reset */}

      <div
        className="
          flex min-w-0 flex-wrap
          items-center justify-between
          gap-2
        "
      >
        <p
          role="status"
          aria-live="polite"
          className={muted}
        >
          Showing{" "}
          <strong
            className="
              text-indigo-700
              dark:text-indigo-300
            "
          >
            {visible.length}
          </strong>
          {" "}of{" "}
          <strong>
            {items.length}
          </strong>
          {" "}materials
        </p>

        <button
          type="button"
          onClick={clearFilters}
          disabled={!hasFilters}
          className="
            inline-flex min-h-11
            items-center justify-center
            gap-2 rounded-xl
            px-3 py-2
            text-sm font-semibold
            text-indigo-700
            transition
            hover:bg-indigo-50
            disabled:cursor-not-allowed
            disabled:opacity-40
            dark:text-indigo-300
            dark:hover:bg-indigo-950
          "
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="size-4"
          >
            <path d="M3 12a9 9 0 1 1 3 6.7" />
            <path d="M3 5v7h7" />
          </svg>

          Clear filters
        </button>
      </div>

      {/* Empty folder */}

      {!items.length && (
        <div
          className="
            rounded-2xl border
            border-dashed
            border-slate-300
            px-4 py-10 text-center
            dark:border-slate-600
          "
        >
          <div
            className="
              mx-auto mb-3 flex
              size-14 items-center
              justify-center rounded-2xl
              bg-indigo-50
              text-indigo-600
              dark:bg-indigo-950
              dark:text-indigo-300
            "
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="size-7"
            >
              <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
            </svg>
          </div>

          <h3
            className="
              text-base font-semibold
            "
          >
            No materials yet.
          </h3>

          <p
            className={
              muted + " mt-2"
            }
          >
            Upload your first PDF to this folder.
          </p>
        </div>
      )}

      {/* No search results */}

      {items.length > 0 &&
        visible.length === 0 && (
          <div
            className="
              rounded-2xl border
              border-dashed
              border-slate-300
              px-4 py-10 text-center
              dark:border-slate-600
            "
          >
            <div
              className="
                mx-auto mb-4 flex
                size-14 items-center
                justify-center
                rounded-2xl
                bg-slate-100
                text-slate-500
                dark:bg-slate-800
                dark:text-slate-300
              "
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="size-7"
              >
                <circle
                  cx="11"
                  cy="11"
                  r="7"
                />

                <path d="m20 20-4-4" />

                <path d="m9 9 4 4" />

                <path d="m13 9-4 4" />
              </svg>
            </div>

            <h3
              className="
                text-base font-semibold
              "
            >
              No results found
            </h3>

            <p
              className={
                muted + " mt-2"
              }
            >
              Try another search or change
              your filters.
            </p>

            <button
              type="button"
              onClick={clearFilters}
              className={btn + " mt-4"}
            >
              Reset search
            </button>
          </div>
        )}

      {/* Material cards */}

      <BulkMaterials
        key={JSON.stringify([
          query,
          filter,
        ])}
        visible={visible}
        course={course}
        folder={folder}
        onRemoved={onRemoved}
        onStatusChange={onStatusChange}
      >
        {(item, checkbox) => (
        <article
          key={item._id}
          className="
            flex min-w-0 flex-wrap
            items-center gap-3
            rounded-xl border
            border-slate-200
            bg-white p-3
            transition-colors
            hover:border-indigo-300
            hover:bg-indigo-50/30
            sm:p-4
            dark:border-slate-700
            dark:bg-[#19223b]
            dark:hover:border-indigo-600
            dark:hover:bg-indigo-950/30
          "
        >

          {checkbox}
          <span className={pdf}>
            PDF
          </span>

          <div
            className="
              min-w-0 flex-1
              basis-32 wrap-anywhere
            "
          >
            <h3
              className="
                text-sm font-semibold
              "
            >
              {item.title}
            </h3>

            <p
              className={
                muted + " mt-1"
              }
            >
              {item.bytes == null
                ? "—"
                : size(item.bytes)}
            </p>
          </div>

          <span
            className={
              "shrink-0 rounded-full " +
              "px-3 py-1 text-xs " +
              "font-semibold capitalize " +
              (
                item.status === "draft"
                  ? "bg-amber-100 " +
                    "text-amber-800 " +
                    "dark:bg-amber-950 " +
                    "dark:text-amber-200"
                  : item.status === "published"
                    ? "bg-emerald-100 " +
                      "text-emerald-800 " +
                      "dark:bg-emerald-950 " +
                      "dark:text-emerald-200"
                    : "bg-slate-100 " +
                      "text-slate-700 " +
                      "dark:bg-slate-800 " +
                      "dark:text-slate-200"
              )
            }
          >
            {item.status}
          </span>

          {/* Material Action Menu */}

          <MaterialActionMenu

            onRemoved={() =>
              onRemoved(item._id)
            }
            
            onStatusChange={(status) =>
              onStatusChange(
                item._id,
                status
              )
            }
            
            onRenamed={(title) =>
              onRenamed(
                item._id,
                title
              )
            }
                        item={item}
            course={course}
            folder={folder}
            sizeLabel={
              item.bytes == null
                ? "—"
                : size(item.bytes)
            }
          />
        </article>
        )}
      </BulkMaterials>
    </div>
  );
}
