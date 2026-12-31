"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  PDFDocumentProxy,
  PDFDocumentLoadingTask,
  RenderTask,
} from "pdfjs-dist";

import {
  Download,
  Minus,
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  FileText,
} from "lucide-react";

// ======================================================
// TYPES
// ======================================================

export type Preview = {
  title: string;

  name: string;

  blob: Blob;
};

type Props = {
  file: Preview;

  close: () => void;

  navigation?: React.ReactNode;
};

// ======================================================
// ORIGINAL FILE DOWNLOAD
// ======================================================

export function downloadFile({
  blob,
  name,
}: Preview) {
  const url =
    URL.createObjectURL(blob);

  const anchor =
    document.createElement("a");

  anchor.href = url;

  anchor.download = name;

  document.body.appendChild(anchor);

  anchor.click();

  anchor.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60000);
}

// ======================================================
// SHARED STYLES
// ======================================================

const btn =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "border border-slate-200 px-3 " +
  "text-sm font-semibold transition " +
  "hover:bg-slate-100 " +
  "disabled:cursor-not-allowed " +
  "disabled:opacity-40 " +
  "dark:border-slate-600 " +
  "dark:hover:bg-slate-800";

const primary =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "bg-indigo-600 px-4 text-sm " +
  "font-semibold text-white shadow-sm " +
  "transition hover:bg-indigo-700";

// ======================================================
// MAIN DOCUMENT VIEWER
// ======================================================

export default function AcademicDocumentViewer({
  file,
  close,
    navigation,
}: Props) {
  const modal =
    useRef<HTMLDialogElement>(null);

  const image =
    useRef<HTMLImageElement>(null);

  const canvas =
    useRef<HTMLCanvasElement>(null);

  const area =
    useRef<HTMLDivElement>(null);

  const [pdf, setPdf] =
    useState<PDFDocumentProxy>();

  const [page, setPage] =
    useState(1);

  const [zoom, setZoom] =
    useState(100);

  const [error, fail] =
    useState(false);

  const [loading, wait] =
    useState(true);

  const isPdf =
    file.blob.type ===
    "application/pdf";

  // ====================================================
  // OPEN DOCUMENT
  // ====================================================

  useEffect(() => {
    const node = modal.current!;

    node.showModal();

    // ==================================================
    // DISABLE BACKGROUND SCROLL
    // ==================================================

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    let active = true;

    let url = "";

    let task:
      | PDFDocumentLoadingTask
      | undefined;

    // ==================================================
    // LOAD IMAGE OR PDF
    // ==================================================

    async function open() {
      // ================================================
      // IMAGE PREVIEW
      // ================================================

      if (!isPdf) {
        url = URL.createObjectURL(
          file.blob,
        );

        if (image.current) {
          image.current.src = url;
        }

        return;
      }

      // ================================================
      // PDF PREVIEW
      // ================================================

      const lib = await import(
        "pdfjs-dist/legacy/build/pdf.mjs"
      );

      const data =
        await file.blob.arrayBuffer();

      if (!active) {
        return;
      }

      // ================================================
      // PDF WORKER
      // ================================================

      lib.GlobalWorkerOptions.workerSrc =
        "/pdfjs/academic.worker.min.mjs";

      task = lib.getDocument({
        data,
      });

      const document =
        await task.promise;

      if (active) {
        setPdf(document);
      }
    }

    void open().catch(() => {
      if (active) {
        fail(true);
      }
    });

    // ==================================================
    // CLEANUP
    // ==================================================

    return () => {
      active = false;

      node.close();

      document.body.style.overflow =
        previousOverflow;

      if (url) {
        URL.revokeObjectURL(url);
      }

      if (task) {
        void task
          .destroy()
          .catch(() => {});
      }
    };
  }, [file, isPdf]);

  // ====================================================
  // PDF PAGE RENDERING
  // ====================================================

  useEffect(() => {
    if (!pdf) {
      return;
    }

    let active = true;

    let render:
      | RenderTask
      | undefined;

    wait(true);

    async function draw(
      document: PDFDocumentProxy,
    ) {
      const currentPage =
        await document.getPage(page);

      if (!active) {
        return;
      }

      const element =
        canvas.current!;

      const base =
        currentPage.getViewport({
          scale: 1,
        });

      // ================================================
      // HIGH QUALITY RENDERING
      // ================================================

      const scale = Math.min(
        2400 / base.width,

        3200 / base.height,
      );

      const viewport =
        currentPage.getViewport({
          scale,
        });

      element.width =
        Math.ceil(viewport.width);

      element.height =
        Math.ceil(viewport.height);

      const context =
        element.getContext("2d");

      if (!context) {
        throw new Error(
          "Canvas unavailable.",
        );
      }

      // ================================================
      // RENDER PDF PAGE
      // ================================================

      const renderOptions = {
        canvas: element,

        canvasContext: context,

        viewport,
      };

      render =
        currentPage.render(
          renderOptions,
        );

      await render.promise;

      if (active) {
        area.current?.scrollTo(
          0,
          0,
        );

        wait(false);
      }
    }

    void draw(pdf).catch(() => {
      if (active) {
        fail(true);
      }
    });

    return () => {
      active = false;

      render?.cancel();
    };
  }, [pdf, page]);

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <dialog
      ref={modal}
      aria-label={file.title}
      onCancel={(event) => {
        event.preventDefault();

        close();
      }}
      className={
        "m-0 h-dvh max-h-none " +
        "w-screen max-w-none " +
        "border-0 bg-white p-0 " +
        "text-slate-900 " +
        "dark:bg-[#19223b] dark:text-white"
      }
    >
      <div className="flex h-full flex-col">
        {/* ============================================ */}
        {/* VIEWER HEADER */}
        {/* ============================================ */}

        <header
          className={
            "flex items-center gap-3 " +
            "border-b border-slate-200 " +
            "p-3 sm:px-5 sm:py-4 " +
            "dark:border-slate-700"
          }
        >
          <div
            className={
              "hidden h-12 w-12 shrink-0 " +
              "items-center justify-center " +
              "rounded-2xl bg-indigo-100 " +
              "text-indigo-600 sm:flex " +
              "dark:bg-indigo-950 " +
              "dark:text-indigo-300"
            }
          >
            <FileText size={24} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-base font-bold sm:text-lg">
              {file.title}
            </h2>

            <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
              {file.name}

              {pdf && (
                <>
                  {" "}· {pdf.numPages} pages
                </>
              )}
            </p>
          </div>

          {/* DOWNLOAD */}

          <button
            type="button"
            aria-label="Download"
            className={primary}
            onClick={() =>
              downloadFile(file)
            }
          >
            <Download size={18} />

            <span className="hidden sm:inline">
              Download
            </span>
          </button>

          {/* CLOSE */}

          <button
            type="button"
            aria-label="Close"
            className={btn}
            onClick={close}
          >
            <X size={21} />

            <span className="hidden sm:inline">
              Close
            </span>
          </button>
        </header>

        {/* ============================================ */}
{/* QUESTION IMAGE NAVIGATION */}
{/* ============================================ */}

{navigation}

        {/* ============================================ */}
        {/* DOCUMENT TOOLBAR */}
        {/* ============================================ */}

        <div
          className={
            "flex flex-wrap items-center " +
            "justify-center gap-2 " +
            "border-b border-slate-200 " +
            "p-3 dark:border-slate-700"
          }
        >
          {/* PDF PAGE NAVIGATION */}

          {pdf && (
            <>
              <button
                type="button"
                aria-label="Previous page"
                className={btn}
                disabled={
                  page === 1 ||
                  loading
                }
                onClick={() =>
                  setPage(page - 1)
                }
              >
                <ChevronLeft size={19} />
              </button>

              <span className="px-2 text-sm font-semibold">
                {page} / {pdf.numPages}
              </span>

              <button
                type="button"
                aria-label="Next page"
                className={btn}
                disabled={
                  page === pdf.numPages ||
                  loading
                }
                onClick={() =>
                  setPage(page + 1)
                }
              >
                <ChevronRight size={19} />
              </button>

              <div className="mx-1 hidden h-7 w-px bg-slate-200 sm:block dark:bg-slate-700" />
            </>
          )}

          {/* ZOOM OUT */}

          <button
            type="button"
            className={btn}
            aria-label="Zoom out"
            disabled={zoom <= 50}
            onClick={() =>
              setZoom(zoom - 25)
            }
          >
            <Minus size={18} />
          </button>

          {/* FIT WIDTH */}

          <button
            type="button"
            className={btn}
            onClick={() =>
              setZoom(100)
            }
          >
            {zoom}% · Fit width
          </button>

          {/* ZOOM IN */}

          <button
            type="button"
            className={btn}
            aria-label="Zoom in"
            disabled={zoom >= 300}
            onClick={() =>
              setZoom(zoom + 25)
            }
          >
            <Plus size={18} />
          </button>
        </div>

        {/* ============================================ */}
        {/* DOCUMENT VIEWING AREA */}
        {/* ============================================ */}

        <div
          ref={area}
          className={
            "min-h-0 flex-1 overflow-auto " +
            "bg-slate-100 p-2 sm:p-4 " +
            "dark:bg-slate-950"
          }
        >
          {/* ERROR STATE */}

          {error ? (
            <div
              role="alert"
              className={
                "mx-auto mt-10 max-w-md " +
                "rounded-2xl border " +
                "border-slate-200 bg-white " +
                "p-6 text-center " +
                "dark:border-slate-700 " +
                "dark:bg-slate-900"
              }
            >
              <FileText
                size={44}
                className="mx-auto mb-4 text-slate-400"
              />

              <h3 className="text-lg font-bold">
                Preview unavailable
              </h3>

              <p className="mt-2 text-sm text-slate-500 dark:text-slate-300">
                Download the original file
                to view it on your device.
              </p>

              <button
                type="button"
                className={primary + " mt-5"}
                onClick={() =>
                  downloadFile(file)
                }
              >
                <Download size={18} />

                Download File
              </button>
            </div>
          ) : (
            loading && (
              <div
                role="status"
                className={
                  "flex items-center " +
                  "justify-center gap-3 py-16"
                }
              >
                <LoaderCircle
                  size={26}
                  className="animate-spin text-indigo-600"
                />

                Loading preview…
              </div>
            )
          )}

          {/* DOCUMENT CONTENT */}

          <div
            className="mx-auto shadow-lg"
            style={{
              width: zoom + "%",

              visibility:
                loading || error
                  ? "hidden"
                  : "visible",
            }}
          >
            {isPdf ? (
              <canvas
                ref={canvas}
                className="block h-auto w-full bg-white"
              />
            ) : (
              <img
                ref={image}
                alt={file.title}
                className="block h-auto w-full"
                onLoad={() =>
                  wait(false)
                }
                onError={() =>
                  fail(true)
                }
              />
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}