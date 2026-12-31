"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  CalendarDays,
  Clock3,
  Download,
  Eye,
  Trash2,
  Upload,
  RefreshCw,
  FileText,
  FileImage,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";

import {
  api,
} from "@/lib/auth-api";

import AcademicDocumentViewer, {
  downloadFile,
  type Preview,
} from "./AcademicDocumentViewer";

// ======================================================
// DOCUMENT TITLES
// ======================================================

const titles = {
  routine: "Class Routine",

  calendar: "Academic Calendar",
};

type Kind = keyof typeof titles;

// ======================================================
// TYPES
// ======================================================

type Row = {
  _id: Kind;

  name: string;

  version: string;

  size: number;

  mime: string;

  updatedAt: string;
};

type Action = {
  kind: Kind;

  version: string;

  file?: File;
};

type Props = {
  admin: boolean;
};

// ======================================================
// API CONFIGURATION
// ======================================================

const root = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000/api"
).replace(/\/+$/, "") +
  "/academic-documents";

// ======================================================
// SHARED STYLES
// ======================================================

const card =
  "rounded-2xl border border-slate-200 " +
  "bg-white p-5 text-slate-900 shadow-sm " +
  "dark:border-slate-700 " +
  "dark:bg-[#19223b] dark:text-white";

const btn =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "border border-slate-200 px-4 " +
  "py-2.5 text-sm font-semibold " +
  "transition hover:bg-slate-50 " +
  "disabled:cursor-not-allowed " +
  "disabled:opacity-50 " +
  "dark:border-slate-600 " +
  "dark:hover:bg-slate-800";

const primary =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "bg-indigo-600 px-4 py-2.5 " +
  "text-sm font-semibold text-white " +
  "shadow-sm transition hover:bg-indigo-700 " +
  "disabled:cursor-not-allowed " +
  "disabled:opacity-50";

const muted =
  "text-sm text-slate-500 " +
  "dark:text-slate-400";

// ======================================================
// DATE AND TIME
// ======================================================

const date = new Intl.DateTimeFormat(
  "en-GB",
  {
    timeZone: "Asia/Dhaka",

    dateStyle: "medium",

    timeStyle: "short",
  },
);

// ======================================================
// FILE SIZE FORMATTER
// ======================================================

function formatSize(
  bytes: number,
) {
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

// ======================================================
// AUTHENTICATED API REQUEST
// ======================================================

async function request(
  path: string,

  method = "GET",

  file?: File,
) {
  const { token } = await api<{
    token: string;
  }>("/auth/token");

  if (!token) {
    throw new Error(
      "Please sign in again.",
    );
  }

  const response = await fetch(
    root + path,

    {
      method,

      credentials: "include",

      cache: "no-store",

      headers: {
        Authorization:
          "Bearer " + token,

        ...(file
          ? {
              "Content-Type":
                "application/octet-stream",
            }
          : {}),
      },

      body: file,
    },
  );

  // ====================================================
  // API ERROR HANDLING
  // ====================================================

  if (!response.ok) {
    const info = await response
      .json()
      .catch(() => null);

    throw new Error(
      info?.error ||
        "Request failed. Please refresh.",
    );
  }

  return response;
}

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function RoutineCalendar({
  admin,
}: Props) {
  const [rows, setRows] =
    useState<Row[]>();

  const [tick, refresh] =
    useState(0);

  const [preview, view] =
    useState<Preview>();

  const [action, ask] =
    useState<Action>();

  const [busy, lock] =
    useState(false);

  const [error, fail] =
    useState("");

  const [message, say] =
    useState("");

  const modal =
    useRef<HTMLDialogElement>(null);

  // ====================================================
  // LOAD DOCUMENT LIST
  // ====================================================

  useEffect(() => {
    let active = true;

    fail("");

    setRows(undefined);

    request("")
      .then((response) =>
        response.json(),
      )

      .then((data) => {
        if (active) {
          setRows(data.rows);
        }
      })

      .catch((error) => {
        if (active) {
          fail(error.message);
        }
      });

    return () => {
      active = false;
    };
  }, [tick]);

  // ====================================================
  // CUSTOM CONFIRMATION MODAL
  // ====================================================

  useEffect(() => {
    if (action) {
      modal.current?.showModal();
    } else {
      modal.current?.close();
    }
  }, [action]);

  // ====================================================
  // SHARED REQUEST HANDLER
  // ====================================================

  async function run(
    work: () => Promise<void>,
  ) {
    if (busy) {
      return;
    }

    lock(true);

    fail("");

    say("");

    try {
      await work();
    } catch (error) {
      fail(
        error instanceof Error
          ? error.message
          : "Request failed.",
      );
    } finally {
      lock(false);
    }
  }

  // ====================================================
  // PREVIEW OR DOWNLOAD DOCUMENT
  // ====================================================

  function open(
    row: Row,

    download: boolean,
  ) {
    void run(async () => {
      const response = await request(
        "/" +
          row._id +
          "/file?version=" +
          row.version,
      );

      const blob =
        await response.blob();

      // ================================================
      // RESPONSE VALIDATION
      // ================================================

      if (
        blob.size !== row.size ||
        blob.type !== row.mime
      ) {
        throw new Error(
          "Invalid file response.",
        );
      }

      const file = {
        title: titles[row._id],

        name: row.name,

        blob,
      };

      if (download) {
        downloadFile(file);
      } else {
        view(file);
      }
    });
  }

  // ====================================================
  // SELECT FILE FOR UPLOAD OR REPLACEMENT
  // ====================================================

  function choose(
    kind: Kind,

    file: File,

    row?: Row,
  ) {
    fail("");

    say("");

    // ==================================================
    // FILE VALIDATION
    // ==================================================

    if (
      !/\.(pdf|jpe?g|png|webp)$/i.test(
        file.name,
      ) ||

      !file.size ||

      file.size > 10485760
    ) {
      fail(
        "Choose a PDF, JPG, PNG or WEBP up to 10 MB.",
      );

      return;
    }

    ask({
      kind,

      version:
        row?.version ?? "new",

      file,
    });
  }

  // ====================================================
  // CONFIRM UPLOAD, REPLACE OR DELETE
  // ====================================================

  function save() {
    if (
      !admin ||
      !action ||
      busy
    ) {
      return;
    }

    const {
      kind,
      version,
      file,
    } = action;

    void run(async () => {
      const response = await request(
        "/" +
          kind +
          "?version=" +
          version,

        file
          ? "POST"
          : "DELETE",

        file,
      );

      const result =
        await response.json();

      // ================================================
      // UPDATE CURRENT DOCUMENT LIST
      // ================================================

      setRows((old) => {
        const rest = (
          old ?? []
        ).filter(
          (row) => row._id !== kind,
        );

        return file
          ? [
              ...rest,
              result.row,
            ]
          : rest;
      });

      say(
        titles[kind] +
          (
            file
              ? " saved successfully."
              : " deleted successfully."
          ),
      );

      ask(undefined);
    });
  }

  // ====================================================
  // CANCEL ACTION
  // ====================================================

  function cancel() {
    if (!busy) {
      ask(undefined);

      fail("");
    }
  }

  // ====================================================
  // MODAL ACTION LABEL
  // ====================================================

  const label =
    !action?.file
      ? "Delete"
      : action.version === "new"
        ? "Upload"
        : "Replace";

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <section className="space-y-5 pb-24">
      {/* ============================================== */}
      {/* PAGE HEADER */}
      {/* ============================================== */}

      <div
        className={
          card +
          " flex flex-wrap items-center " +
          "justify-between gap-4"
        }
      >
        <div className="flex items-center gap-4">
          <div
            className={
              "flex h-14 w-14 shrink-0 " +
              "items-center justify-center " +
              "rounded-2xl bg-indigo-100 " +
              "text-indigo-600 " +
              "dark:bg-indigo-950 " +
              "dark:text-indigo-300"
            }
          >
            <CalendarDays size={27} />
          </div>

          <div>
            <h2 className="text-xl font-bold">
              Routine &amp; Calendar
            </h2>

            <p className={muted + " mt-1"}>
              {admin
                ? "Manage class routines and academic calendars."
                : "View and download your academic documents."}
            </p>
          </div>
        </div>

        <button
          type="button"
          className={btn}
          disabled={busy}
          onClick={() => {
            say("");

            refresh(
              (value) => value + 1,
            );
          }}
        >
          <RefreshCw size={17} />

          Refresh
        </button>
      </div>

      {/* ============================================== */}
      {/* SUCCESS MESSAGE */}
      {/* ============================================== */}

      {message && (
        <div
          role="status"
          className={
            "flex items-center gap-3 " +
            "rounded-xl border border-emerald-200 " +
            "bg-emerald-50 p-4 text-sm " +
            "font-medium text-emerald-700 " +
            "dark:border-emerald-900 " +
            "dark:bg-emerald-950/60 " +
            "dark:text-emerald-300"
          }
        >
          <CheckCircle2
            size={20}
            className="shrink-0"
          />

          {message}
        </div>
      )}

      {/* ============================================== */}
      {/* ERROR MESSAGE */}
      {/* ============================================== */}

      {error && !action && (
        <div
          role="alert"
          className={
            "flex items-center gap-3 " +
            "rounded-xl border border-red-200 " +
            "bg-red-50 p-4 text-sm " +
            "text-red-700 dark:border-red-900 " +
            "dark:bg-red-950/60 " +
            "dark:text-red-300"
          }
        >
          <AlertCircle
            size={20}
            className="shrink-0"
          />

          {error}
        </div>
      )}

      {/* ============================================== */}
      {/* LOADING STATE */}
      {/* ============================================== */}

      {!rows && !error && (
        <div className="grid gap-5 md:grid-cols-2">
          {[1, 2].map((item) => (
            <div
              key={item}
              className={card}
            >
              <div className="animate-pulse space-y-4">
                <div className="h-12 w-12 rounded-xl bg-slate-200 dark:bg-slate-700" />

                <div className="h-6 w-3/4 rounded-lg bg-slate-200 dark:bg-slate-700" />

                <div className="h-32 rounded-xl bg-slate-200 dark:bg-slate-700" />

                <div className="h-11 rounded-xl bg-slate-200 dark:bg-slate-700" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ============================================== */}
      {/* FILE REQUEST PROGRESS */}
      {/* ============================================== */}

      {busy && !action && (
        <div
          role="status"
          className={
            "flex items-center justify-center " +
            "gap-3 rounded-xl bg-indigo-50 " +
            "p-4 text-sm font-medium " +
            "text-indigo-700 dark:bg-indigo-950 " +
            "dark:text-indigo-300"
          }
        >
          <LoaderCircle
            size={20}
            className="animate-spin"
          />

          Loading document…
        </div>
      )}

      {/* ============================================== */}
      {/* DOCUMENT CARDS */}
      {/* ============================================== */}

      {rows && (
        <div className="grid gap-5 md:grid-cols-2">
          {(
            [
              "routine",
              "calendar",
            ] as const
          ).map((kind) => {
            const row = rows.find(
              (item) =>
                item._id === kind,
            );

            const routine =
              kind === "routine";

            const Icon = routine
              ? Clock3
              : CalendarDays;

            const pdf =
              row?.mime ===
              "application/pdf";

            return (
              <article
                key={kind}
                className={
                  card +
                  " flex min-w-0 flex-col " +
                  "gap-5 transition hover:shadow-md"
                }
              >
                {/* ==================================== */}
                {/* DOCUMENT HEADER */}
                {/* ==================================== */}

                <div className="flex items-center gap-3">
                  <div
                    className={
                      "flex h-12 w-12 shrink-0 " +
                      "items-center justify-center " +
                      "rounded-2xl " +
                      (
                        routine
                          ? "bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"
                          : "bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300"
                      )
                    }
                  >
                    <Icon size={25} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-bold">
                      {titles[kind]}
                    </h3>

                    <p className={muted}>
                      {routine
                        ? "Weekly class schedule"
                        : "University academic calendar"}
                    </p>
                  </div>
                </div>

                {/* ==================================== */}
                {/* AVAILABLE DOCUMENT */}
                {/* ==================================== */}

                {row ? (
                  <>
                    <div
                      className={
                        "flex min-h-52 flex-col " +
                        "items-center justify-center " +
                        "rounded-2xl border " +
                        "border-slate-200 " +
                        "bg-slate-50 p-5 " +
                        "text-center " +
                        "dark:border-slate-700 " +
                        "dark:bg-slate-800/60"
                      }
                    >
                      <div
                        className={
                          "mb-4 flex h-16 w-16 " +
                          "items-center justify-center " +
                          "rounded-2xl " +
                          (
                            pdf
                              ? "bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-300"
                              : "bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-300"
                          )
                        }
                      >
                        {pdf ? (
                          <FileText size={34} />
                        ) : (
                          <FileImage size={34} />
                        )}
                      </div>

                      <p className="break-all font-semibold">
                        {row.name}
                      </p>

                      <p className={muted + " mt-2"}>
                        {row.name
                          .split(".")
                          .pop()
                          ?.toUpperCase()}

                        {" · "}

                        {formatSize(row.size)}
                      </p>

                      <span
                        className={
                          "mt-3 inline-flex " +
                          "items-center gap-1.5 " +
                          "rounded-lg bg-emerald-100 " +
                          "px-3 py-1 text-xs " +
                          "font-semibold text-emerald-700 " +
                          "dark:bg-emerald-950 " +
                          "dark:text-emerald-300"
                        }
                      >
                        <CheckCircle2 size={14} />

                        Available
                      </span>
                    </div>

                    {/* UPDATED DATE */}

                    <div
                      className={
                        muted +
                        " flex items-center gap-2"
                      }
                    >
                      <Clock3
                        size={17}
                        className="shrink-0"
                      />

                      Updated{" "}

                      {date.format(
                        new Date(
                          row.updatedAt,
                        ),
                      )}

                      {" "}Dhaka
                    </div>

                    {/* VIEW AND DOWNLOAD */}

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        className={primary}
                        disabled={busy}
                        onClick={() =>
                          open(
                            row,
                            false,
                          )
                        }
                      >
                        <Eye size={18} />

                        View
                      </button>

                      <button
                        type="button"
                        className={btn}
                        disabled={busy}
                        onClick={() =>
                          open(
                            row,
                            true,
                          )
                        }
                      >
                        <Download size={18} />

                        Download
                      </button>
                    </div>
                  </>
                ) : (
                  // ====================================
                  // EMPTY DOCUMENT STATE
                  // ====================================

                  <div
                    className={
                      "flex min-h-52 flex-col " +
                      "items-center justify-center " +
                      "rounded-2xl border-2 " +
                      "border-dashed border-slate-200 " +
                      "bg-slate-50 p-6 " +
                      "text-center " +
                      "dark:border-slate-700 " +
                      "dark:bg-slate-800/50"
                    }
                  >
                    <FileText
                      size={44}
                      className="mb-4 text-slate-400"
                    />

                    <h4 className="font-semibold">
                      No file uploaded yet
                    </h4>

                    <p
                      className={
                        muted + " mt-2 leading-6"
                      }
                    >
                      {admin
                        ? "Upload a document to make it available to students."
                        : "This document will appear here once uploaded."}
                    </p>
                  </div>
                )}

                {/* ==================================== */}
                {/* ADMIN MANAGEMENT */}
                {/* ==================================== */}

                {admin && (
                  <div
                    className={
                      "mt-auto border-t " +
                      "border-slate-200 pt-5 " +
                      "dark:border-slate-700"
                    }
                  >
                    <p
                      className={
                        muted + " mb-4"
                      }
                    >
                      PDF, JPG, PNG or WEBP
                      {" · "}
                      Maximum 10 MB
                    </p>

                    <div className="flex flex-wrap gap-3">
                      {/* UPLOAD / REPLACE */}

                      <label
                        className={
                          (
                            row
                              ? btn
                              : primary
                          ) +
                          " cursor-pointer " +
                          "focus-within:ring-2 " +
                          "focus-within:ring-indigo-500"
                        }
                      >
                        <Upload size={18} />

                        {row
                          ? "Replace"
                          : "Upload File"}

                        <input
                          className="sr-only"
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,.webp"
                          disabled={busy}
                          onChange={(event) => {
                            const file =
                              event.target.files?.[0];

                            event.target.value =
                              "";

                            if (file) {
                              choose(
                                kind,
                                file,
                                row,
                              );
                            }
                          }}
                        />
                      </label>

                      {/* DELETE */}

                      {row && (
                        <button
                          type="button"
                          className={
                            btn +
                            " text-red-600 " +
                            "dark:text-red-400"
                          }
                          disabled={busy}
                          onClick={() => {
                            fail("");

                            ask({
                              kind,

                              version:
                                row.version,
                            });
                          }}
                        >
                          <Trash2 size={18} />

                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* ============================================== */}
      {/* FULL SCREEN DOCUMENT VIEWER */}
      {/* ============================================== */}

      {preview && (
        <AcademicDocumentViewer
          file={preview}
          close={() =>
            view(undefined)
          }
        />
      )}

      {/* ============================================== */}
      {/* CUSTOM CONFIRMATION MODAL */}
      {/* ============================================== */}

      <dialog
        ref={modal}
        aria-labelledby="doc-action"
        onCancel={(event) => {
          event.preventDefault();

          cancel();
        }}
        className={
          "m-auto w-11/12 max-w-md " +
          "rounded-3xl border-0 bg-white " +
          "p-6 text-slate-900 shadow-2xl " +
          "backdrop:bg-slate-950/50 " +
          "backdrop:backdrop-blur-sm " +
          "dark:bg-[#19223b] dark:text-white"
        }
      >
        {action && (
          <div className="space-y-5">
            {/* MODAL ICON */}

            <div className="flex items-start justify-between">
              <div
                className={
                  "flex h-14 w-14 items-center " +
                  "justify-center rounded-2xl " +
                  (
                    action.file
                      ? "bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"
                      : "bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-300"
                  )
                }
              >
                {action.file ? (
                  <Upload size={26} />
                ) : (
                  <Trash2 size={26} />
                )}
              </div>

              <button
                type="button"
                aria-label="Close"
                disabled={busy}
                onClick={cancel}
                className={
                  "rounded-lg p-2 " +
                  "text-slate-500 " +
                  "hover:bg-slate-100 " +
                  "dark:text-slate-300 " +
                  "dark:hover:bg-slate-800"
                }
              >
                <X size={22} />
              </button>
            </div>

            {/* MODAL TITLE */}

            <h3
              id="doc-action"
              className="text-xl font-bold"
            >
              {label} {titles[action.kind]}?
            </h3>

            {/* MODAL DESCRIPTION */}

            <p className={muted + " leading-6"}>
              {!action.file
                ? "The current file will be permanently deleted. Students will no longer have access to it."
                : action.version === "new"
                  ? "All approved students will be able to view and download this document."
                  : "The current document will be replaced for all approved students. No previous copy will be kept."}
            </p>

            {/* SELECTED FILE */}

            {action.file && (
              <div
                className={
                  "rounded-2xl border " +
                  "border-slate-200 bg-slate-50 " +
                  "p-4 dark:border-slate-700 " +
                  "dark:bg-slate-800"
                }
              >
                <p className="break-all font-semibold">
                  {action.file.name}
                </p>

                <p
                  className={
                    muted + " mt-2"
                  }
                >
                  {formatSize(
                    action.file.size,
                  )}
                </p>
              </div>
            )}

            {/* ERROR */}

            {error && (
              <p
                role="alert"
                className={
                  "rounded-xl bg-red-50 p-3 " +
                  "text-sm text-red-600 " +
                  "dark:bg-red-950 " +
                  "dark:text-red-300"
                }
              >
                {error}
              </p>
            )}

            {/* MODAL ACTIONS */}

            <div
              className={
                "flex flex-wrap justify-end " +
                "gap-3 border-t " +
                "border-slate-200 pt-5 " +
                "dark:border-slate-700"
              }
            >
              <button
                type="button"
                disabled={busy}
                className={btn}
                onClick={cancel}
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={busy}
                className={
                  action.file
                    ? primary
                    : (
                        "inline-flex min-h-11 " +
                        "items-center gap-2 " +
                        "rounded-xl bg-red-600 " +
                        "px-5 py-3 text-sm " +
                        "font-semibold text-white " +
                        "hover:bg-red-700 " +
                        "disabled:opacity-50"
                      )
                }
                onClick={save}
              >
                {busy ? (
                  <>
                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />

                    Saving…
                  </>
                ) : (
                  <>
                    {action.file ? (
                      <Upload size={18} />
                    ) : (
                      <Trash2 size={18} />
                    )}

                    {label}
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}