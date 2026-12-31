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
  api,
} from "@/lib/auth-api";

// ==========================================
// Configuration
// ==========================================

const chunk = 1024 * 1024;

const base = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000/api"
).replace(/\/+$/, "");

const btn =
  "min-h-11 rounded-xl " +
  "bg-indigo-600 px-3 " +
  "text-sm font-semibold " +
  "text-white transition " +
  "hover:bg-indigo-700 " +
  "disabled:cursor-not-allowed " +
  "disabled:opacity-40";

// ==========================================
// Secure PDF range reader
// ==========================================

async function read(
  id: string,

  start: number,

  end: number,

  signal: AbortSignal
) {
  const { token } =
    await api<{
      token: string;
    }>("/auth/token");

  if (!token) {
    throw Error(
      "Please sign in again."
    );
  }

  const response = await fetch(
    base +
      "/admin/materials/preview/" +
      encodeURIComponent(id),

    {
      credentials: "include",

      cache: "no-store",

      signal: AbortSignal.any([
        signal,

        AbortSignal.timeout(75000),
      ]),

      headers: {
        Authorization:
          "Bearer " + token,

        Range:
          "bytes=" +
          start +
          "-" +
          (end - 1),
      },
    }
  );

  // ========================================
  // Handle API errors
  // ========================================

  if (response.status === 404) {
    throw Error(
      "PDF missing or unavailable in Drive."
    );
  }

  if (response.status === 409) {
    throw Error(
      "PDF changed. Check the original file."
    );
  }

  if (
    response.status === 401 ||
    response.status === 403
  ) {
    throw Error(
      "Admin access required. Sign in again."
    );
  }

  // ========================================
  // Validate partial response
  // ========================================

  const match =
    /^bytes (\d+)-(\d+)\/(\d+)$/.exec(
      response.headers.get(
        "content-range"
      ) || ""
    );

  if (
    response.status !== 206 ||
    !match
  ) {
    throw Error(
      "Preview request failed (" +
        response.status +
        ")."
    );
  }

  const total = Number(match[3]);

  const data = new Uint8Array(
    await response.arrayBuffer()
  );

  if (
    !Number.isSafeInteger(total) ||

    total <= start ||

    Number(match[1]) !== start ||

    Number(match[2]) !==
      Math.min(end, total) - 1 ||

    data.length !==
      Math.min(end, total) - start
  ) {
    throw Error(
      "Incomplete PDF response."
    );
  }

  return {
    data,
    total,
  };
}

// ==========================================
// Component Types
// ==========================================

type Props = {
  id: string;

  title: string;

  onClose: () => void;
};

// ==========================================
// Preview retry wrapper
// ==========================================

export default function PDFPreview({
  id,
  title,
  onClose,
}: Props) {
  const [retry, setRetry] =
    useState(0);

  return (
    <Viewer
      key={retry}
      id={id}
      title={title}
      onClose={onClose}
      retry={() =>
        setRetry((value) => value + 1)
      }
    />
  );
}

// ==========================================
// PDF Viewer
// ==========================================

function Viewer({
  id,
  title,
  onClose,
  retry,
}: Props & {
  retry: () => void;
}) {
  // ========================================
  // References
  // ========================================

  const modal =
    useRef<HTMLDialogElement>(null);

  const area =
    useRef<HTMLDivElement>(null);

  const canvas =
    useRef<HTMLCanvasElement>(null);

  // ========================================
  // Viewer state
  // ========================================

  const [doc, setDoc] =
    useState<PDFDocumentProxy | null>(
      null
    );

  const [page, setPage] =
    useState(1);

  const [zoom, setZoom] =
    useState(100);

  const [width, setWidth] =
    useState(0);

  const [busy, setBusy] =
    useState(true);

  const [error, setError] =
    useState("");

  const [wide, setWide] =
    useState(false);

  // ========================================
  // Open and load PDF
  // ========================================

  useEffect(() => {
    const dialog = modal.current!;

    dialog.showModal();

    const observer =
      new ResizeObserver(
        ([entry]) => {
          setWidth(
            Math.floor(
              entry.contentRect.width
            )
          );
        }
      );

    observer.observe(area.current!);

    const control =
      new AbortController();

    const signal = control.signal;

    let task:
      | PDFDocumentLoadingTask
      | undefined;

    function failed(
      error: unknown
    ) {
      if (signal.aborted) {
        return;
      }

      setError(
        error instanceof Error
          ? error.message
          : "Cannot open PDF."
      );

      control.abort();
    }

    async function load() {
      // Dynamic import for browser only

      const pdf = await import(
        "pdfjs-dist"
      );

      if (signal.aborted) return;

      const root = "/pdfjs/";

      pdf.GlobalWorkerOptions.workerSrc =
        root + "pdf.worker.min.mjs";

      // ====================================
      // Load first PDF chunk
      // ====================================

      const {
        data,
        total,
      } = await read(
        id,
        0,
        chunk,
        signal
      );

      if (signal.aborted) return;

      // ====================================
      // Custom range transport
      // ====================================

      const transport =
        new pdf.PDFDataRangeTransport(
          total,
          data,
          true
        );

      transport.requestDataRange = (
        begin,
        end
      ) => {
        async function supply() {
          const result =
            new Uint8Array(
              end - begin
            );

          for (
            let i = begin;
            i < end;
            i += chunk
          ) {
            if (signal.aborted) {
              return;
            }

            const part = await read(
              id,

              i,

              Math.min(
                i + chunk,
                end
              ),

              signal
            );

            if (part.total !== total) {
              throw Error(
                "PDF changed. Reopen preview."
              );
            }

            result.set(
              part.data,
              i - begin
            );
          }

          if (!signal.aborted) {
            transport.onDataRange(
              begin,
              result
            );
          }
        }

        void supply().catch(failed);
      };

      // ====================================
      // Create PDF document
      // ====================================

      task = pdf.getDocument({
        range: transport,

        rangeChunkSize: chunk,

        disableStream: true,

        disableAutoFetch: true,

        cMapUrl:
          root + "cmaps/",

        cMapPacked: true,

        standardFontDataUrl:
          root + "standard_fonts/",

        wasmUrl:
          root + "wasm/",
      });

      const loaded =
        await task.promise;

      if (!signal.aborted) {
        setDoc(loaded);
      }
    }

    void load().catch(failed);

    // ======================================
    // Cleanup
    // ======================================

    return () => {
      control.abort();

      observer.disconnect();

      dialog.close();

      void task
        ?.destroy()
        .catch(() => {});
    };
  }, [id]);

  // ========================================
  // Smooth PDF Rendering Engine
  // ========================================

  const shown = useRef(0);

  // ========================================
  // Supported Zoom Levels
  // ========================================

  const levels = [
    50,
    60,
    70,
    75,
    100,
    125,
    150,
    175,
    200,
    225,
    250,
    275,
    300,
  ];

  function changeZoom(
    step: number
  ) {
    setZoom((current) => {
      const index =
        levels.indexOf(current);

      const next = Math.max(
        0,

        Math.min(
          levels.length - 1,
          index + step
        )
      );

      return levels[next];
    });
  }

  // ========================================
  // Stable PDF Rendering
  // ========================================

  useEffect(() => {
    if (
      !doc ||
      !width ||
      error
    ) {
      return;
    }

    let cancelled = false;

    let task:
      | RenderTask
      | undefined;

    async function draw(
      pdf: PDFDocumentProxy
    ) {
      setBusy(true);

      const current =
        await pdf.getPage(page);

      if (cancelled) return;

      // ====================================
      // Calculate responsive scale
      // ====================================

      const original =
        current.getViewport({
          scale: 1,
        });

      const scale =
        (
          Math.max(
            1,
            width - 24
          ) /
          original.width
        ) *
        (zoom / 100);

      const viewport =
        current.getViewport({
          scale,
        });

      // ====================================
      // Canvas quality and memory limit
      // ====================================

      const ratio = Math.min(
        window.devicePixelRatio || 1,

        2,

        Math.sqrt(
          8000000 /
            (
              viewport.width *
              viewport.height
            )
        ),

        8192 /
          Math.max(
            viewport.width,
            viewport.height
          )
      );

      // ====================================
      // Double Buffer Rendering
      // ====================================

      const buffer =
        document.createElement(
          "canvas"
        );

      buffer.width = Math.ceil(
        viewport.width * ratio
      );

      buffer.height = Math.ceil(
        viewport.height * ratio
      );

      try {
        task = current.render({
          canvas: buffer,

          viewport,

          transform: [
            ratio,
            0,
            0,
            ratio,
            0,
            0,
          ],
        });

        await task.promise;

        if (cancelled) return;

        // ==================================
        // Preserve current reading position
        // ==================================

        const box = area.current!;

        const element =
          canvas.current!;

        const samePage =
          shown.current === page;

        const frame =
          box.getBoundingClientRect();

        const old =
          element.getBoundingClientRect();

        const centerX =
          frame.left +
          box.clientWidth / 2;

        const centerY =
          frame.top +
          box.clientHeight / 2;

        const relativeX =
          samePage && old.width
            ? (
                centerX -
                old.left
              ) / old.width
            : 0.5;

        const relativeY =
          samePage && old.height
            ? (
                centerY -
                old.top
              ) / old.height
            : 0.5;

        const atTop =
          box.scrollTop <= 1;

        // ==================================
        // Update visible canvas
        // ==================================

        element.width =
          buffer.width;

        element.height =
          buffer.height;

        element.style.width =
          viewport.width + "px";

        element.style.height =
          viewport.height + "px";

        const context =
          element.getContext("2d");

        if (!context) {
          throw Error(
            "Canvas unavailable"
          );
        }

        context.drawImage(
          buffer,
          0,
          0
        );

        // ==================================
        // Restore scroll position
        // ==================================

        const next =
          element.getBoundingClientRect();

        box.scrollLeft +=
          next.left +
          relativeX * next.width -
          centerX;

        if (
          !samePage ||
          atTop
        ) {
          box.scrollTop = 0;

        } else {
          box.scrollTop +=
            next.top +
            relativeY * next.height -
            centerY;
        }

        shown.current = page;

        setBusy(false);

        current.cleanup();

      } finally {
        // Release temporary canvas memory

        buffer.width = 0;
        buffer.height = 0;
      }
    }

    // ======================================
    // Debounce rapid zoom changes
    // ======================================

    const timer = window.setTimeout(
      () => {
        void draw(doc).catch(() => {
          if (!cancelled) {
            setError(
              "Could not render this page."
            );
          }
        });
      },

      60
    );

    // ======================================
    // Cancel outdated rendering
    // ======================================

    return () => {
      cancelled = true;

      window.clearTimeout(timer);

      task?.cancel();
    };
  }, [
    doc,
    page,
    width,
    zoom,
    error,
  ]);

  // ========================================
  // Viewer UI
  // ========================================

  return (
    <dialog
      ref={modal}
      aria-label="PDF preview"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={
        "fixed inset-0 m-auto " +
        "max-h-none max-w-none " +
        "bg-white p-0 text-slate-900 " +
        "backdrop:bg-black/60 " +
        "dark:bg-[#19223b] dark:text-white " +
        (
          wide
            ? "h-dvh w-screen"
            : "h-[92dvh] w-[96vw] " +
              "rounded-2xl lg:w-[85vw]"
        )
      }
    >
      <div className="flex h-full flex-col">
        {/* Header */}

        <div
          className="
            flex items-center
            gap-2 p-3
          "
        >
          <h2
            className="
              min-w-0 flex-1
              truncate font-bold
            "
            title={title}
          >
            {title}
          </h2>

          <button
            type="button"
            className={btn}
            onClick={() =>
              setWide(!wide)
            }
          >
            {wide
              ? "Restore"
              : "Fullscreen"}
          </button>

          <button
            type="button"
            className={btn}
            onClick={onClose}
          >
            Close
          </button>
        </div>

        {/* Navigation toolbar */}

        {doc && !error && (
          <div
            className="
              flex flex-wrap
              items-center
              justify-center
              gap-2 px-2 pb-2
            "
          >
            {/* Previous page */}

            <button
              type="button"
              className={btn}
              disabled={page === 1}
              onClick={() =>
                setPage(page - 1)
              }
            >
              Prev
            </button>

            {/* Page number */}

            <label className="text-sm">
              <input
                key={page}
                aria-label="Page number"
                type="number"
                min={1}
                max={doc.numPages}
                defaultValue={page}
                className="
                  w-16 rounded-lg
                  border bg-transparent
                  p-2
                "
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter"
                  ) {
                    event.currentTarget.blur();
                  }
                }}
                onBlur={(event) => {
                  const value =
                    event.currentTarget
                      .valueAsNumber;

                  if (
                    Number.isInteger(value) &&
                    value >= 1 &&
                    value <= doc.numPages
                  ) {
                    setPage(value);
                  } else {
                    event.currentTarget.value =
                      String(page);
                  }
                }}
              />

              {" / "}

              {doc.numPages}
            </label>

            {/* Next page */}

            <button
              type="button"
              className={btn}
              disabled={
                page === doc.numPages
              }
              onClick={() =>
                setPage(page + 1)
              }
            >
              Next
            </button>

            {/* Zoom out */}

            <button
              type="button"
              className={btn}
              aria-label="Zoom out"
              disabled={zoom <= 50}
              onClick={() =>
                changeZoom(-1)
              }
            >
              −
            </button>

            {/* Fit width */}

            <button
              type="button"
              className={btn + " w-20 tabular-nums"}
              aria-label="Fit width"
              onClick={() =>
                setZoom(100)
              }
            >
              {zoom}%
            </button>

            {/* Zoom in */}

            <button
              type="button"
              className={btn}
              aria-label="Zoom in"
              disabled={zoom >= 300}
              onClick={() =>
                changeZoom(1)
              }
            >
              +
            </button>
          </div>
        )}

        {/* Error State */}

        {error && (
          <div
            role="alert"
            className="
              space-y-3
              p-4 text-center
            "
          >
            <p
              className="
                wrap-anywhere
                text-rose-600
                dark:text-rose-300
              "
            >
              {error}
            </p>

            <button
              type="button"
              className={btn}
              onClick={retry}
            >
              Retry
            </button>
          </div>
        )}

        {/* =============================== */}
        {/* Stable PDF Viewport             */}
        {/* =============================== */}

        <div
          className="
            relative min-h-0 flex-1
          "
        >
          <div
            ref={area}
            style={{
              scrollbarGutter:
                "stable both-edges",

              overflowAnchor:
                "none",

              scrollBehavior:
                "auto",
            }}
            className="
              absolute inset-0
              overflow-auto
              overscroll-contain
              bg-slate-200
              dark:bg-slate-950
            "
          >
            <canvas
              ref={canvas}
              width={0}
              height={0}
              className={
                "mx-auto my-3 block " +
                "max-w-none bg-white " +
                "shadow " +
                (
                  error
                    ? "invisible"
                    : ""
                )
              }
            />
          </div>

          {/* ============================= */}
          {/* Non-blocking Loading Overlay  */}
          {/* ============================= */}

          {busy && !error && (
            <p
              role="status"
              className="
                pointer-events-none
                absolute inset-x-0
                top-3 mx-auto
                w-fit rounded-full
                bg-slate-900/85
                px-4 py-2
                text-sm text-white
              "
            >
              Loading PDF…
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
}
