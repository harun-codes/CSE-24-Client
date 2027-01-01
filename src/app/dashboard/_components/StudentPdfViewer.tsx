"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import { LoaderCircle } from "lucide-react";

import PdfReaderControls, {
  zoomLevels,
  type ZoomMode,
} from "./PdfReaderControls";

import PdfMarks, {
  useReaderSettings,
} from "./PdfMarks";

import type {
  PDFDocumentProxy,
  PDFDocumentLoadingTask,
  RenderTask,
} from "pdfjs-dist";

import { api } from "@/lib/auth-api";

import MaterialDownload from "./MaterialDownload";

// ==========================================
// CONFIGURATION
// ==========================================

const base = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000/api"
).replace(/\/+$/, "");

const chunk = 1024 * 1024;

// ==========================================
// TYPES
// ==========================================

type Props = {
  path: string;

  title: string;

  bytes: number;

  close: () => void;

  start: number;

  progress: (
    page: number,
    total: number
  ) => void;
};

type ReaderSize = {
  width: number;
  height: number;
};

// ==========================================
// STUDENT PDF VIEWER
// ==========================================

export default function StudentPdfViewer(
  props: Props
) {
  return (
    <Reader
      key={props.path}
      {...props}
    />
  );
}

// ==========================================
// READER
// ==========================================

function Reader({
  path,
  title,
  bytes,
  close,
  start,
  progress,
}: Props) {
  // REFERENCES

  const modal =
    useRef<HTMLDialogElement>(null);

  const area =
    useRef<HTMLDivElement>(null);

  const paper =
    useRef<HTMLDivElement>(null);

  const last = useRef(0);

  const renderedPage = useRef(0);

  const effectiveZoom = useRef(100);

  const notify = useRef(progress);

  // DOCUMENT STATES

  const [doc, setDoc] =
    useState<PDFDocumentProxy>();

  const [error, fail] =
    useState("");

  const [attempt, retry] =
    useState(0);

  const [rendering, setRendering] =
    useState(false);

  // PAGE STATES

  const [page, go] = useState(
    Number.isSafeInteger(start) &&
    start > 0
      ? start
      : 1
  );

  const [shown, display] =
    useState(0);

  // READER STATES

  const [tools, toggle] =
    useState(false);

  const [zoom, setZoom] =
    useState<ZoomMode>(100);

  const [size, resize] =
    useState<ReaderSize>({
      width: 0,
      height: 0,
    });

  // ========================================
  // READER PREFERENCES
  // ========================================

  const { owner, warning } =
    useReaderSettings(
      zoom,
      setZoom
    );

  // ========================================
  // HIGHLIGHT LAYER
  // ========================================

  const [layer, setLayer] =
    useState<HTMLDivElement | null>(
      null
    );

  const storageKey =
    owner &&
    [
      owner,
      path,
      bytes,
      shown,
    ].join(":");

  // ========================================
  // PROGRESS CALLBACK
  // ========================================

  useEffect(() => {
    notify.current = progress;
  }, [progress]);

  // ========================================
  // INITIALIZE MODAL
  // ========================================

  useEffect(() => {
    const dialog = modal.current;

    const box = area.current;

    if (!dialog || !box) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    function measure() {
      if (!box) return;

      const width = box.clientWidth;

      const height = box.clientHeight;

      resize((previous) => {
        if (
          previous.width === width &&
          previous.height === height
        ) {
          return previous;
        }

        return { width, height };
      });
    }

    measure();

    const observer =
      new ResizeObserver(measure);

    observer.observe(box);

    return () => {
      observer.disconnect();

      document.body.style.overflow =
        previousOverflow;

      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  // ========================================
  // AUTHENTICATED PDF LOADING
  // ========================================

  useEffect(() => {
    const ctrl =
      new AbortController();

    const signal = ctrl.signal;

    let task:
      | PDFDocumentLoadingTask
      | undefined;

    function stop(error: unknown) {
      if (signal.aborted) return;

      setRendering(false);

      fail(
        error instanceof Error
          ? error.message
          : "Cannot open PDF."
      );

      ctrl.abort();
    }

    // ======================================
    // READ PDF RANGE
    // ======================================

    // Share simultaneous requests only within this viewer session.
    const pending = new Map<string, Promise<Uint8Array>>();
    function read(start: number, end: number) {
      const key = start + ":" + end;
      const current = pending.get(key);
      if (current) return current;
      const task = fetchRange(start, end).finally(() => pending.delete(key));
      pending.set(key, task);
      return task;
    }

    async function fetchRange(
      start: number,
      end: number
    ) {
      if (
        !Number.isSafeInteger(start) ||
        !Number.isSafeInteger(end) ||
        start < 0 ||
        end <= start ||
        end > bytes ||
        end - start > chunk
      ) {
        throw Error(
          "Invalid PDF range."
        );
      }

      if (signal.aborted) {
        throw Error(
          "PDF request cancelled."
        );
      }

      const { token } = await api<{
        token: string;
      }>("/auth/token");

      if (!token) {
        throw Error(
          "Please sign in again."
        );
      }

      if (signal.aborted) {
        throw Error(
          "PDF request cancelled."
        );
      }

      const part =
        start + "-" + (end - 1);

      const response = await fetch(
        base + path,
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

            Range: "bytes=" + part,
          },
        }
      );

      if (response.status === 401) {
        throw Error(
          "Your session has expired. Sign in again."
        );
      }

      if (response.status === 403) {
        throw Error(
          "You do not have permission to open this PDF."
        );
      }

      if (response.status === 404) {
        throw Error(
          "PDF unavailable. Refresh the materials list."
        );
      }

      if (response.status === 409) {
        throw Error(
          "The PDF has changed. Refresh the materials list."
        );
      }

      if (
        response.status === 503 ||
        response.status === 504
      ) {
        throw Error(
          "PDF service temporarily unavailable. Please retry."
        );
      }

      const expected =
        "bytes " + part + "/" + bytes;

      if (
        response.status !== 206 ||
        response.headers.get(
          "content-range"
        ) !== expected
      ) {
        throw Error(
          "PDF request failed (" +
            response.status +
            ")."
        );
      }

      const data = new Uint8Array(
        await response.arrayBuffer()
      );

      if (data.length !== end - start) {
        throw Error(
          "Incomplete PDF data."
        );
      }

      return data;
    }

    // ======================================
    // LOAD PDF.JS
    // ======================================

    async function load() {
      if (
        !Number.isSafeInteger(bytes) ||
        bytes < 1
      ) {
        throw Error(
          "Invalid PDF file size."
        );
      }
      const [pdf, first] = await Promise.all([
        import("pdfjs-dist/legacy/build/pdf.mjs"),
        read(0, Math.min(chunk, bytes)),
      ]);
      if (signal.aborted) return;
      pdf.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";

      const range =
        new pdf.PDFDataRangeTransport(
          bytes,
          first,
          true
        );

      // ON-DEMAND RANGE REQUESTS

      range.requestDataRange = (a, b) => {
        async function send() {
          if (signal.aborted) return;

          if (
            !Number.isSafeInteger(a) ||
            !Number.isSafeInteger(b) ||
            a < 0 ||
            b <= a ||
            b > bytes
          ) {
            throw Error(
              "Invalid PDF data request."
            );
          }

          const data =
            new Uint8Array(b - a);

          for (
            let i = a;
            i < b && !signal.aborted;
            i += chunk
          ) {
            const part = await read(
              i,
              Math.min(i + chunk, b)
            );

            data.set(part, i - a);
          }

          if (!signal.aborted) {
            range.onDataRange(a, data);
          }
        }

        void send().catch(stop);
      };

      // OPEN PDF

      task = pdf.getDocument({
        range,

        rangeChunkSize: chunk,

        disableStream: true,

        disableAutoFetch: true,

        cMapUrl: "/pdfjs/cmaps/",

        cMapPacked: true,

        standardFontDataUrl:
          "/pdfjs/standard_fonts/",

        wasmUrl: "/pdfjs/wasm/",
      });

      const loaded =
        await task.promise;

      if (signal.aborted) return;

      go((current) =>
        Math.max(
          1,
          Math.min(
            current,
            loaded.numPages
          )
        )
      );

      setDoc(loaded);
    }

    void load().catch(stop);

    // CLEANUP DOCUMENT

    return () => {
      ctrl.abort();

      void task?.destroy().catch(() => {});
    };
  }, [path, bytes, attempt]);

  // ========================================
  // PAGE NAVIGATION
  // ========================================

  function jump(value: number) {
    if (
      !doc ||
      !Number.isSafeInteger(value) ||
      value < 1 ||
      value > doc.numPages
    ) {
      return;
    }

    go(value);
  }

  function previousPage() {
    if (!doc) return;

    go((current) =>
      Math.max(1, current - 1)
    );
  }

  function nextPage() {
    if (!doc) return;

    go((current) =>
      Math.min(
        doc.numPages,
        current + 1
      )
    );
  }

  // ========================================
  // ZOOM CONTROLS
  // ========================================

  function changeZoom(
    direction: 1 | -1
  ) {
    setZoom((current) => {
      const value =
        current === "page"
          ? effectiveZoom.current
          : current;

      if (direction === 1) {
        return (
          zoomLevels.find(
            (level) =>
              level > value + 0.01
          ) ?? 400
        );
      }

      return (
        [...zoomLevels]
          .reverse()
          .find(
            (level) =>
              level < value - 0.01
          ) ??
        (current === "page"
          ? "page"
          : 25)
      );
    });
  }

  function fitWidth() {
    setZoom(100);
  }

  function fitPage() {
    setZoom("page");
  }

  // ========================================
  // PDF PAGE RENDERING
  // ========================================

  useEffect(() => {
    const box = area.current;

    if (
      !doc ||
      !box ||
      !size.width ||
      !size.height ||
      error
    ) {
      return;
    }

    let live = true;

    let job: RenderTask | undefined;

    setRendering(true);

    async function draw(
      pdf: PDFDocumentProxy,
      host: HTMLDivElement
    ) {
      const current =
        await pdf.getPage(page);

      if (!live) return;

      const original =
        current.getViewport({
          scale: 1,
        });

      const availableWidth =
        Math.max(1, size.width - 16);

      const availableHeight =
        Math.max(1, size.height - 16);

      const widthScale =
        availableWidth /
        original.width;

      const heightScale =
        availableHeight /
        original.height;

      const scale =
        zoom === "page"
          ? Math.min(
              widthScale,
              heightScale
            )
          : (widthScale * zoom) / 100;

      const w = original.width * scale;

      const h = original.height * scale;

      if (
        !Number.isFinite(w) ||
        !Number.isFinite(h) ||
        w <= 0 ||
        h <= 0
      ) {
        throw Error(
          "Invalid PDF page dimensions."
        );
      }

      // ====================================
      // LARGE PDF MEMORY OPTIMIZATION
      // ====================================

      const maxPixels =
        pdf.numPages > 100
          ? 6000000
          : 12000000;

      const ratio = Math.min(
        window.devicePixelRatio || 1,

        2,

        8192 / w,

        8192 / h,

        Math.sqrt(
          maxPixels / (w * h)
        )
      );

      const viewport =
        current.getViewport({
          scale: scale * ratio,
        });

      // CREATE CANVAS

      const canvas =
        document.createElement("canvas");

      canvas.width = Math.max(
        1,
        Math.ceil(viewport.width)
      );

      canvas.height = Math.max(
        1,
        Math.ceil(viewport.height)
      );

      canvas.style.cssText =
        "display:block;" +
        "margin:0;" +
        "max-width:none;" +
        "background:white;" +
        "box-shadow:0 2px 12px rgba(15,23,42,0.12);" +
        "width:" + w + "px;" +
        "height:" + h + "px;";

      canvas.setAttribute(
        "aria-label",

        "PDF page " +
          page +
          " of " +
          pdf.numPages
      );

      let committed = false;

      try {
        job = current.render({
          canvas,
          viewport,
        });

        await job.promise;

        if (!live) return;

        // ==================================
        // PDF PAPER CONTAINER
        // ==================================

        const frameHost =
          paper.current;

        if (!frameHost) return;

        const old =
          frameHost.querySelector(
            "canvas"
          );

        const samePage =
          renderedPage.current === page;

        const frame =
          host.getBoundingClientRect();

        const oldRect =
          old?.getBoundingClientRect();

        const centerX =
          frame.left +
          host.clientWidth / 2;

        const centerY =
          frame.top +
          host.clientHeight / 2;

        const relativeX =
          samePage &&
          oldRect &&
          oldRect.width
            ? (centerX - oldRect.left) /
              oldRect.width
            : 0.5;

        const relativeY =
          samePage &&
          oldRect &&
          oldRect.height
            ? (centerY - oldRect.top) /
              oldRect.height
            : 0;

        const atTop =
          host.scrollTop <= 1;

        // ==================================
        // RESIZE PAPER AND HIGHLIGHT LAYER
        // ==================================

        frameHost.style.width =
          w + "px";

        frameHost.style.height =
          h + "px";

        if (old) {
          old.replaceWith(canvas);
        } else {
          frameHost.prepend(canvas);
        }

        committed = true;

        // PRESERVE READING POSITION

        const next =
          canvas.getBoundingClientRect();

        host.scrollLeft +=
          next.left +
          relativeX * next.width -
          centerX;

        if (
          !samePage ||
          atTop ||
          zoom === "page"
        ) {
          host.scrollTop = 0;
        } else {
          host.scrollTop +=
            next.top +
            relativeY * next.height -
            centerY;
        }

        // RELEASE PREVIOUS CANVAS

        if (old) {
          old.width = 0;

          old.height = 0;
        }

        renderedPage.current = page;

        effectiveZoom.current =
          (scale / widthScale) * 100;

        display(page);

        setRendering(false);

        // SAVE READING PROGRESS

        if (last.current !== page) {
          last.current = page;

          notify.current(
            page,
            pdf.numPages
          );
        }
      } finally {
        if (!committed) {
          canvas.width = 0;

          canvas.height = 0;
        }
      }
    }

    // ======================================
    // RENDER DEBOUNCE
    // ======================================

    const timer = setTimeout(
      () => {
        void draw(doc, box).catch(() => {
          if (!live) return;

          setRendering(false);

          fail(
            (previous) =>
              previous ||
              "Could not render this PDF page."
          );
        });
      },

      doc.numPages > 100
        ? 140
        : 80
    );

    return () => {
      live = false;

      clearTimeout(timer);

      job?.cancel();
    };
  }, [
    doc,
    size.width,
    size.height,
    page,
    zoom,
    error,
  ]);

  // ========================================
  // RETRY DOCUMENT
  // ========================================

  function reload() {
    const canvas =
      paper.current?.querySelector(
        "canvas"
      );

    if (canvas) {
      canvas.width = 0;

      canvas.height = 0;

      canvas.remove();
    }

    renderedPage.current = 0;

    effectiveZoom.current = 100;

    setDoc(undefined);

    display(0);

    toggle(false);

    setRendering(false);

    fail("");

    retry((value) => value + 1);
  }

  // ========================================
  // USER INTERFACE
  // ========================================

  return (
    <PdfReaderControls
      modal={modal}

      area={area}

      path={path}

      title={title}

      bytes={bytes}

      close={close}

      doc={doc}

      error={error}

      reload={reload}

      page={page}

      shown={shown}

      rendering={rendering}

      tools={tools}

      toggle={toggle}

      jump={jump}

      previousPage={previousPage}

      nextPage={nextPage}

      zoom={zoom}

      setZoom={setZoom}

      changeZoom={changeZoom}

      fitWidth={fitWidth}

      fitPage={fitPage}
    >
      {/* PDF READING AREA */}

        <div
  className="
    relative min-h-0
    min-w-0 flex-1
    overflow-hidden
  "
>
  <MaterialDownload
    doc={doc}
    path={path}
    title={title}
    bytes={bytes}
  />

  <div
    ref={area}
        
          tabIndex={0}

          aria-label="PDF reading area"

          aria-busy={
            rendering ||
            (!doc && !error)
          }

          className="
            h-full w-full
            overflow-auto
            overscroll-contain
            bg-slate-200
            outline-none
            [overflow-anchor:none]
            [scrollbar-gutter:stable]
            dark:bg-slate-800
          "
        >
          {/* PDF PAPER */}

          <div
            ref={paper}

            className="
              relative mx-auto my-2
            "
          >
            {/* HIGHLIGHT LAYER */}

            <div
              ref={setLayer}

              className="
                absolute inset-0
              "
            />
          </div>
        </div>

        {/* PREFERENCE WARNING */}

        {warning && (
          <small
            role="status"

            className="
              absolute left-2 top-2
              z-10 rounded-lg
              bg-amber-100 p-2
              text-amber-900
            "
          >
            {warning}
          </small>
        )}

        {/* ==================================
            HIGHLIGHT AND ANNOTATION
        ================================== */}

        {doc &&
          shown > 0 &&
          !error &&
          layer &&
          (owner || warning) && (
            <PdfMarks
              key={storageKey || shown}

              storageKey={storageKey}

              host={layer}

              disabled={
                rendering ||
                shown !== page
              }
            />
          )}

        {/* PAGE RENDERING INDICATOR */}

        {rendering && doc && !error && (
          <div
            role="status"

            className="
              pointer-events-none
              absolute left-1/2 top-4
              z-10 flex
              -translate-x-1/2
              items-center gap-2
              whitespace-nowrap
              rounded-full
              bg-slate-900/85
              px-4 py-2
              text-xs font-semibold
              text-white shadow-lg
            "
          >
            <LoaderCircle
              size={16}

              className="
                motion-safe:animate-spin
              "
            />

            Loading page {page}…
          </div>
        )}
      </div>
    </PdfReaderControls>
  );
}
