"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Download,
  FileText,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  FileImage,
} from "lucide-react";

import { api } from "@/lib/auth-api";

import AcademicDocumentViewer, {
  downloadFile,
  type Preview,
} from "./AcademicDocumentViewer";

import BookmarkButton from "./BookmarkButton";

// ==========================================
// TYPES
// ==========================================

export type Paper = {
  id: string;
  name: string;
  mime: string;
  size: number;
  createdAt: string;
};

type Props = {
  folder: string;

  rows: Paper[];

  edit?: (
    file: Paper,
    remove: boolean,
  ) => void;

  disabled?: boolean;
};

// ==========================================
// SHARED STYLES
// ==========================================

export const btn =
  "inline-flex min-h-10 items-center justify-center " +
  "gap-2 rounded-xl border border-slate-200 " +
  "px-3 py-2 text-sm font-semibold transition " +
  "hover:bg-indigo-50 disabled:cursor-not-allowed " +
  "disabled:opacity-40 dark:border-slate-600 " +
  "dark:hover:bg-slate-800";

export const primary =
  "inline-flex min-h-11 items-center justify-center " +
  "gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 " +
  "text-sm font-semibold text-white shadow-sm " +
  "transition hover:bg-indigo-700 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

export const card =
  "min-w-0 rounded-2xl border border-slate-200 " +
  "bg-white p-4 text-slate-900 shadow-sm " +
  "dark:border-slate-700 dark:bg-[#19223b] dark:text-white";

// ==========================================
// API CONFIGURATION
// ==========================================

const base =
  (
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:5000/api"
  ).replace(/\/+$/, "") +
  "/question-bank";

// ==========================================
// ERROR HELPER
// ==========================================

export function reason(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Request failed.";
}

// ==========================================
// AUTHENTICATED QUESTION BANK API
// ==========================================

export async function bank(
  path: string,
  method = "GET",
  body?: object,
  signal?: AbortSignal,
) {
  const { token } = await api<{
    token: string;
  }>("/auth/token");

  if (!token) {
    throw new Error(
      "Please sign in again.",
    );
  }

  const binary = body instanceof File;

  const response = await fetch(
    base + path,
    {
      method,

      signal,

      credentials: "include",

      cache: "no-store",

      headers: {
        Authorization: "Bearer " + token,

        ...(body
          ? {
              "Content-Type": binary
                ? "application/octet-stream"
                : "application/json",
            }
          : {}),
      },

      body: binary
        ? body
        : body
          ? JSON.stringify(body)
          : undefined,
    },
  );

  if (!response.ok) {
    const data = await response
      .json()
      .catch(() => null);

    throw new Error(
      data?.error ||
        "Request failed (" +
          response.status +
          ").",
    );
  }

  return response;
}

// ==========================================
// FILE SIZE FORMATTER
// ==========================================

function formatSize(bytes: number) {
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

// ==========================================
// QUESTION GALLERY
// ==========================================

export default function QuestionGallery({
  folder,
  rows,
  edit,
  disabled,
}: Props) {
  const [page, go] =
    useState(0);

  const [preview, view] =
    useState<
      Preview & {
        id: string;
      }
    >();

  const pending =
    useRef<AbortController | null>(
      null,
    );

  const [error, fail] =
    useState("");

  const [busy, lock] =
    useState(false);

  // ========================================
  // IMAGE NAVIGATION
  // ========================================

  const images = rows.filter(
    (file) =>
      file.mime.startsWith("image/"),
  );

  const position = images.findIndex(
    (file) =>
      file.id === preview?.id,
  );

  // ========================================
  // CLEANUP
  // ========================================

  useEffect(() => {
    return () => {
      pending.current?.abort();
    };
  }, []);

  // ========================================
  // CLOSE PREVIEW
  // ========================================

  function closePreview() {
    pending.current?.abort();

    view(undefined);

    lock(false);

    fail("");
  }

  // ========================================
  // PAGINATION
  // ========================================

  const pages = Math.max(
    1,
    Math.ceil(rows.length / 8),
  );

  const current = Math.min(
    page,
    pages - 1,
  );

  const items = rows.slice(
    current * 8,
    current * 8 + 8,
  );

  const path =
    "/" + folder + "/files/";

  // ========================================
  // OPEN AND DOWNLOAD
  // ========================================

  async function open(
    file: Paper,
    download: boolean,
  ) {
    if (busy) return;

    const controller =
      new AbortController();

    pending.current = controller;

    lock(true);

    fail("");

    try {
      const response = await bank(
        path + file.id,
        "GET",
        undefined,
        controller.signal,
      );

      const blob =
        await response.blob();

      if (controller.signal.aborted) {
        return;
      }

      if (
        blob.size !== file.size ||
        blob.type !== file.mime
      ) {
        throw new Error(
          "Invalid file response.",
        );
      }

      const document = {
        id: file.id,
        title: file.name,
        name: file.name,
        blob,
      };

      if (download) {
        downloadFile(document);
      } else {
        const index =
          rows.indexOf(file);

        if (index >= 0) {
          go(
            Math.floor(index / 8),
          );
        }

        view(document);
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        fail(reason(error));
      }
    } finally {
      if (!controller.signal.aborted) {
        lock(false);
      }
    }
  }

  // ========================================
  // GALLERY UI
  // ========================================

  return (
    <>
      {/* ERROR STATE */}

      {error && (
        <div
          role="alert"
          className="
            rounded-xl border
            border-red-200 bg-red-50
            p-4 text-sm text-red-700
            dark:border-red-900
            dark:bg-red-950/50
            dark:text-red-300
          "
        >
          {error}
        </div>
      )}

      {/* LOADING STATE */}

      {busy && (
        <div
          role="status"
          className="
            flex items-center justify-center
            gap-3 rounded-xl bg-indigo-50
            p-4 text-sm font-semibold
            text-indigo-700
            dark:bg-indigo-950
            dark:text-indigo-300
          "
        >
          <LoaderCircle
            size={20}
            className="animate-spin"
          />

          Loading question…
        </div>
      )}

      {/* EMPTY STATE */}

      {!rows.length && (
        <div
          className={
            card + " py-14 text-center"
          }
        >
          <div
            className="
              mx-auto mb-4 flex h-16 w-16
              items-center justify-center
              rounded-2xl bg-indigo-100
              text-indigo-600
              dark:bg-indigo-950
              dark:text-indigo-300
            "
          >
            <FileImage size={32} />
          </div>

          <h3 className="text-lg font-bold">
            No questions uploaded yet
          </h3>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {edit
              ? "Upload question images or PDF files to this folder."
              : "Questions will appear here once uploaded."}
          </p>
        </div>
      )}

      {/* QUESTION GRID */}

      <div
        className="
          grid grid-cols-2 gap-3
          md:grid-cols-3 md:gap-4
          lg:grid-cols-4
        "
      >
        {items.map((file) => (
          <article
            key={file.id}
            className={
              card +
              " flex flex-col gap-3 transition" +
              " hover:border-indigo-300 hover:shadow-md"
            }
          >
            {/* FILE PREVIEW */}

            <button
              type="button"
              className="
                group flex-1 rounded-xl
                text-center outline-none
                focus-visible:ring-2
                focus-visible:ring-indigo-500
              "
              disabled={busy}
              onClick={() =>
                open(file, false)
              }
            >
              <Thumbnail
                src={path + file.id}
                mime={file.mime}
              />

              <span
                className="
                  mt-3 block break-all
                  text-sm font-semibold
                  leading-5
                  group-hover:text-indigo-600
                  dark:group-hover:text-indigo-300
                "
              >
                {file.name}
              </span>

              <span
                className="
                  mt-2 block text-xs
                  text-slate-500
                  dark:text-slate-400
                "
              >
                {file.name
                  .split(".")
                  .pop()
                  ?.toUpperCase()}

                {" · "}

                {formatSize(file.size)}
              </span>
            </button>

            {/* FILE ACTIONS */}

            <div
              className="
                flex flex-wrap justify-center
                gap-2 border-t border-slate-200
                pt-3 dark:border-slate-700
              "
            >
              {/* DOWNLOAD */}

              <button
                type="button"
                className={btn}
                title="Download"
                aria-label={
                  "Download " + file.name
                }
                disabled={busy}
                onClick={() =>
                  open(file, true)
                }
              >
                <Download
                  size={17}
                  className="text-indigo-500"
                />
              </button>

              {/* STUDENT BOOKMARK */}

              {!edit && (
                <BookmarkButton
                  kind="question"
                  id={file.id}
                  title={file.name}
                />
              )}

              {/* ADMIN ONLY */}

              {edit && (
                <>
                  {/* RENAME */}

                  <button
                    type="button"
                    className={btn}
                    title="Rename"
                    aria-label={
                      "Rename " + file.name
                    }
                    disabled={
                      disabled || busy
                    }
                    onClick={() =>
                      edit(file, false)
                    }
                  >
                    <Pencil size={16} />
                  </button>

                  {/* DELETE */}

                  <button
                    type="button"
                    className={btn}
                    title="Delete"
                    aria-label={
                      "Delete " + file.name
                    }
                    disabled={
                      disabled || busy
                    }
                    onClick={() =>
                      edit(file, true)
                    }
                  >
                    <Trash2
                      size={16}
                      className="text-red-500"
                    />
                  </button>
                </>
              )}
            </div>
          </article>
        ))}
      </div>

      {/* PAGINATION */}

      {pages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            className={btn}
            disabled={!current}
            onClick={() =>
              go(current - 1)
            }
          >
            <ChevronLeft size={17} />

            Back
          </button>

          <span className="text-sm font-semibold">
            {current + 1} / {pages}
          </span>

          <button
            type="button"
            className={btn}
            disabled={
              current + 1 === pages
            }
            onClick={() =>
              go(current + 1)
            }
          >
            Next

            <ChevronRight size={17} />
          </button>
        </div>
      )}

      {/* FULLSCREEN DOCUMENT VIEWER */}

      {preview && (
        <AcademicDocumentViewer
          key={preview.id}
          file={preview}
          close={closePreview}
          navigation={
            position >= 0 &&
            images.length > 1 ? (
              <div
                className="
                  border-b border-slate-200
                  bg-slate-50 px-3 py-3
                  text-center dark:border-slate-700
                  dark:bg-slate-800/60
                "
              >
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {/* PREVIOUS IMAGE */}

                  <button
                    type="button"
                    className={btn}
                    disabled={
                      busy ||
                      position === 0
                    }
                    onClick={() =>
                      open(
                        images[position - 1],
                        false,
                      )
                    }
                  >
                    <ChevronLeft size={18} />

                    Previous
                  </button>

                  {/* IMAGE COUNTER */}

                  <span
                    aria-live="polite"
                    className="
                      inline-flex min-w-20
                      items-center justify-center
                      gap-2 rounded-xl
                      bg-indigo-100 px-4 py-2
                      text-sm font-bold
                      text-indigo-700
                      dark:bg-indigo-950
                      dark:text-indigo-300
                    "
                  >
                    {busy ? (
                      <LoaderCircle
                        size={18}
                        className="animate-spin"
                      />
                    ) : (
                      <>
                        {position + 1}

                        {" / "}

                        {images.length}
                      </>
                    )}
                  </span>

                  {/* NEXT IMAGE */}

                  <button
                    type="button"
                    className={btn}
                    disabled={
                      busy ||
                      position + 1 >=
                        images.length
                    }
                    onClick={() =>
                      open(
                        images[position + 1],
                        false,
                      )
                    }
                  >
                    Next

                    <ChevronRight size={18} />
                  </button>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="
                      mt-3 text-sm
                      text-red-600
                      dark:text-red-400
                    "
                  >
                    {error}
                  </p>
                )}
              </div>
            ) : undefined
          }
        />
      )}
    </>
  );
}

// ==========================================
// AUTHENTICATED THUMBNAIL
// ==========================================

function Thumbnail({
  src,
  mime,
}: {
  src: string;
  mime: string;
}) {
  const [url, setUrl] =
    useState("");

  const pdf =
    mime === "application/pdf";

  useEffect(() => {
    if (pdf) return;

    const controller =
      new AbortController();

    let local = "";

    setUrl("");

    bank(
      src,
      "GET",
      undefined,
      controller.signal,
    )
      .then((response) =>
        response.blob(),
      )
      .then((blob) => {
        if (controller.signal.aborted) {
          return;
        }

        local =
          URL.createObjectURL(blob);

        setUrl(local);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setUrl("failed");
        }
      });

    return () => {
      controller.abort();

      if (local) {
        URL.revokeObjectURL(local);
      }
    };
  }, [src, pdf]);

  return (
    <span
      className="
        flex h-40 items-center
        justify-center overflow-hidden
        rounded-xl bg-slate-100
        text-sm text-slate-600
        sm:h-48 dark:bg-slate-800
        dark:text-slate-300
      "
    >
      {pdf ? (
        <span className="space-y-2 text-center">
          <FileText
            className="mx-auto text-red-500"
            size={48}
          />

          <span className="block text-xs font-bold">
            PDF DOCUMENT
          </span>
        </span>
      ) : !url ? (
        <LoaderCircle
          size={24}
          className="animate-spin text-indigo-500"
        />
      ) : url === "failed" ? (
        <span className="text-center">
          <FileImage
            size={36}
            className="mx-auto mb-2"
          />

          View File
        </span>
      ) : (
        <img
          alt=""
          src={url}
          onError={() =>
            setUrl("failed")
          }
          className="
            h-full w-full rounded-xl
            object-contain
            transition-transform
            duration-200 group-hover:scale-105
          "
        />
      )}
    </span>
  );
}