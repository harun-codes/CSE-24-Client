"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  NotebookPen,
  X,
  LoaderCircle,
  RotateCcw,
  BookOpen,
  Keyboard,
  Search,
  PanelsTopLeft,
  Eye,
  Fullscreen,
  Shrink,
  type LucideIcon,
} from "lucide-react";

import type {
  PDFDocumentProxy,
  RenderTask,
} from "pdfjs-dist";

import PageTools from "./PageTools";
import AskPage from "./AskPage";

// ==========================================
// ZOOM CONFIGURATION
// ==========================================

export const zoomLevels = [
  25,
  40,
  50,
  60,
  70,
  75,
  80,
  90,
  100,
  110,
  125,
  150,
  175,
  200,
  250,
  300,
  350,
  400,
];

export type ZoomMode =
  | number
  | "page";

// ==========================================
// COMMON STYLES
// ==========================================

const btn =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "bg-indigo-600 px-3 text-sm " +
  "font-semibold text-white " +
  "motion-safe:transition hover:bg-indigo-700 " +
  "disabled:cursor-not-allowed disabled:opacity-40";

const iconBtn =
  "inline-flex size-11 shrink-0 " +
  "items-center justify-center " +
  "rounded-xl border border-slate-200 " +
  "bg-white text-slate-700 " +
  "motion-safe:transition " +
  "hover:border-indigo-300 hover:bg-indigo-50 " +
  "hover:text-indigo-700 " +
  "disabled:cursor-not-allowed " +
  "disabled:opacity-35 " +
  "dark:border-slate-700 " +
  "dark:bg-slate-800 dark:text-slate-200 " +
  "dark:hover:bg-indigo-950";

const field =
  "h-11 min-w-0 rounded-xl border " +
  "border-slate-300 bg-white px-2 " +
  "text-center text-sm font-semibold " +
  "outline-none focus:ring-2 " +
  "focus:ring-indigo-500 " +
  "dark:border-slate-600 " +
  "dark:bg-slate-800 dark:text-white";

const notesBtn =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "bg-amber-100 px-3 text-sm " +
  "font-semibold text-amber-900 " +
  "motion-safe:transition " +
  "hover:bg-amber-200 " +
  "disabled:cursor-not-allowed " +
  "disabled:opacity-40 " +
  "dark:bg-amber-950 dark:text-amber-300";

// ==========================================
// KEYBOARD SHORTCUTS
// ==========================================

const shortcuts = [
  ["← / Page Up", "Previous page"],
  ["→ / Page Down", "Next page"],
  ["Home", "First page"],
  ["End", "Last page"],
  ["+", "Zoom in"],
  ["−", "Zoom out"],
  ["0 / W", "Fit width"],
  ["P", "Fit page"],
  ["G", "Go to page"],
  ["N", "Pages & Notes"],
  ["F", "Expand or restore"],
  ["Ctrl / ⌘ + F", "Find text"],
  ["T", "Thumbnails"],
  ["R", "Reading mode"],
  ["Shift + F", "Browser fullscreen"],
  ["Esc", "Dismiss panel or reader"],
];

// ==========================================
// COMPONENT PROPS
// ==========================================

type NavigationProps = {
  modal: RefObject<
    HTMLDialogElement | null
  >;

  area: RefObject<
    HTMLDivElement | null
  >;

  path: string;

  title: string;

  bytes: number;

  close: () => void;

  doc: PDFDocumentProxy | undefined;

  error: string;

  reload: () => void;

  page: number;

  shown: number;

  rendering: boolean;

  tools: boolean;

  toggle: (value: boolean) => void;

  jump: (value: number) => void;

  previousPage: () => void;

  nextPage: () => void;

  zoom: ZoomMode;

  setZoom: (value: ZoomMode) => void;

  changeZoom: (
    direction: 1 | -1
  ) => void;

  fitWidth: () => void;

  fitPage: () => void;

  children: ReactNode;
};

// ==========================================
// READER NAVIGATION
// ==========================================
export default function PdfReaderControls({
  modal,
  area,
  path,
  title,
  bytes,
  close,
  doc,
  error,
  reload,
  page,
  shown,
  rendering,
  tools,
  toggle,
  jump,
  previousPage,
  nextPage,
  zoom,
  setZoom,
  changeZoom,
  fitWidth,
  fitPage,
  children,
}: NavigationProps) {
  // REFERENCES

  const pageInput =
    useRef<HTMLInputElement>(null);

  const shortcutDialog =
    useRef<HTMLDialogElement>(null);

  const shell =
    useRef<HTMLDivElement>(null);

  const find =
    useRef<HTMLInputElement>(null);

  // READER STATES

  const [wide, expand] =
    useState(false);

  const [full, setFull] =
    useState(false);

  const [reading, setReading] =
    useState(false);

  const [panel, setPanel] =
    useState<
      "find" | "pages" | null
    >(null);

  const [notice, setNotice] =
    useState("");

  // ========================================
  // BROWSER FULLSCREEN
  // ========================================

  useEffect(() => {
    const sync = () => {
      setFull(
        !!shell.current &&
        document.fullscreenElement ===
          shell.current
      );
    };

    document.addEventListener(
      "fullscreenchange",
      sync
    );

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        sync
      );
    };
  }, []);

  async function fullscreen() {
    setNotice("");

    try {
      if (
        shell.current &&
        document.fullscreenElement ===
          shell.current
      ) {
        await document.exitFullscreen();
      } else if (
        shell.current &&
        document.fullscreenEnabled
      ) {
        await shell.current.requestFullscreen();
      } else {
        throw Error();
      }
    } catch {
      expand(true);

      setNotice(
        "Fullscreen unavailable. Reader expanded instead."
      );
    }
  }

  // ========================================
  // SIDEBAR CONTROLS
  // ========================================

  function dismiss() {
    setPanel(null);

    area.current?.focus();
  }

  function openFind() {
    setReading(false);

    setPanel("find");

    find.current?.select();
  }

  function pages() {
    setReading(false);

    setPanel(
      panel === "pages"
        ? null
        : "pages"
    );
  }

  function mode() {
    dismiss();

    setReading((value) => !value);
  }

  function openNotes() {
    dismiss();

    toggle(true);
  }

  const minimal =
    reading && !!doc && !error;

  // ========================================
  // KEYBOARD SHORTCUTS
  // ========================================

  function handleKeyboard(
    event: KeyboardEvent<HTMLDialogElement>
  ) {
    if (
      !event.defaultPrevented &&
      doc &&
      !error &&
      !tools &&
      !shortcutDialog.current?.open &&
      (event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === "f"
    ) {
      event.preventDefault();

      openFind();

      return;
    }

    if (
      !doc ||
      error ||
      tools ||
      shortcutDialog.current?.open ||
      event.defaultPrevented ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.nativeEvent.isComposing
    ) {
      return;
    }

    const element = event.target;

    if (
      element instanceof HTMLElement &&
      (
        element.isContentEditable ||
        element.closest(
          "input, textarea, select, [contenteditable]"
        )
      )
    ) {
      return;
    }

    const key =
      event.key.toLowerCase();

    switch (key) {
      case "arrowleft":
      case "pageup":
        event.preventDefault();

        previousPage();

        break;

      case "arrowright":
      case "pagedown":
        event.preventDefault();

        nextPage();

        break;

      case "home":
        event.preventDefault();

        jump(1);

        break;

      case "end":
        event.preventDefault();

        jump(doc.numPages);

        break;

      case "+":
      case "=":
        event.preventDefault();

        changeZoom(1);

        break;

      case "-":
        event.preventDefault();

        changeZoom(-1);

        break;

      case "0":
      case "w":
        event.preventDefault();

        fitWidth();

        break;

      case "p":
        event.preventDefault();

        fitPage();

        break;

      case "g":
        event.preventDefault();

        if (minimal) {
          setReading(false);

          requestAnimationFrame(() => {
            pageInput.current?.focus();

            pageInput.current?.select();
          });

          break;
        }

        pageInput.current?.focus();

        pageInput.current?.select();

        break;

      case "n":
        event.preventDefault();

        if (
          !event.repeat &&
          shown === page &&
          !rendering
        ) {
          openNotes();
        }

        break;

      case "t":
        event.preventDefault();

        if (!event.repeat) {
          pages();
        }

        break;

      case "r":
        event.preventDefault();

        if (!event.repeat) {
          mode();
        }

        break;

      case "f":
        event.preventDefault();

        if (!event.repeat) {
          if (event.shiftKey) {
            void fullscreen();
          } else {
            expand(
              (current) => !current
            );
          }
        }

        break;
    }
  }

  // ========================================
  // READING PROGRESS
  // ========================================

  const percent =
    doc && shown > 0
      ? Math.min(
          100,
          Math.floor(
            (shown * 100) /
              doc.numPages
          )
        )
      : 0;

  // ========================================
  // USER INTERFACE
  // ========================================

  return (
    <dialog
      ref={modal}

      aria-label="Student PDF reader"

      onKeyDown={handleKeyboard}

      onCancel={(event) => {
        event.preventDefault();

        if (
          tools ||
          shortcutDialog.current?.open
        ) {
          return;
        }

        if (full) {
          void fullscreen();
        } else if (panel) {
          dismiss();
        } else if (minimal) {
          mode();
        } else {
          close();
        }
      }}

      className={
        "fixed inset-0 m-auto " +
        "max-h-none max-w-none " +
        "overflow-hidden border-0 " +
        "bg-white p-0 text-slate-900 " +
        "backdrop:bg-black/60 " +
        "dark:bg-slate-900 dark:text-white " +
        (
          wide || minimal
            ? "h-dvh w-screen"
            : "h-[96dvh] w-[98vw] rounded-xl " +
              "sm:h-[94dvh] sm:w-[96vw] " +
              "lg:w-[90vw]"
        )
      }
    >
      <div
        ref={shell}
        className="
          flex h-full min-w-0
          flex-col overflow-hidden
          bg-white dark:bg-slate-900
        "
      >
        {/* FULLSCREEN NOTICE */}

        {notice && (
          <button
            type="button"
            className="
              bg-amber-100 p-1
              text-sm text-amber-900
            "
            onClick={() => setNotice("")}
          >
            {notice} ×
          </button>
        )}

        {/* READING MODE */}

        {minimal && doc ? (
          <div
            className="
              flex shrink-0 items-center
              justify-center gap-2 py-1
            "
          >
            <Action
              label="Previous page"
              icon={ChevronLeft}
              run={previousPage}
              disabled={page <= 1}
            />

            <span>
              {page} / {doc.numPages}
            </span>

            <Action
              label="Next page"
              icon={ChevronRight}
              run={nextPage}
              disabled={
                page >= doc.numPages
              }
            />

            <button
              type="button"
              className={btn}
              onClick={mode}
            >
              Exit reading
            </button>
          </div>
        ) : (
          <>
            {/* READER HEADER */}

            <header
              className="
                flex shrink-0 items-center
                gap-2 border-b
                border-slate-200
                px-3 py-2
                dark:border-slate-700
              "
            >
              <span
                className="
                  hidden size-10 shrink-0
                  place-items-center
                  rounded-xl bg-indigo-50
                  text-indigo-600
                  sm:grid
                  dark:bg-indigo-950
                  dark:text-indigo-300
                "
              >
                <BookOpen size={21} />
              </span>

              <div className="min-w-0 flex-1">
                <strong
                  title={title}
                  className="
                    block truncate
                    text-sm font-bold
                    sm:text-base
                  "
                >
                  {title}
                </strong>

                {doc && (
                  <p
                    className="
                      mt-0.5 text-xs
                      text-slate-500
                      dark:text-slate-400
                    "
                  >
                    {doc.numPages} pages
                    {" · "}
                    {(bytes / 1048576).toFixed(2)}
                    {" MB"}
                  </p>
                )}
              </div>

              {/* KEYBOARD HELP */}

              {doc && !error && (
                <Action
                  label="Keyboard shortcuts"
                  icon={Keyboard}
                  run={() =>
                    shortcutDialog.current?.showModal()
                  }
                />
              )}

              {/* EXPAND READER */}

              <Action
                label={
                  wide
                    ? "Restore reader"
                    : "Expand reader"
                }
                icon={
                  wide
                    ? Minimize2
                    : Maximize2
                }
                active={wide}
                run={() =>
                  expand(
                    (current) => !current
                  )
                }
              />

              {/* CLOSE READER */}

              <button
                type="button"
                className={btn}
                onClick={close}
                aria-label="Close reader"
              >
                <X size={19} />

                <span className="hidden sm:inline">
                  Close
                </span>
              </button>
            </header>

            {/* ERROR MESSAGE */}

            {error ? (
              <div
                role="alert"
                className="
                  flex shrink-0 flex-col
                  items-center justify-center
                  gap-3 bg-red-50
                  px-4 py-5 text-center
                  text-sm text-red-700
                  dark:bg-red-950
                  dark:text-red-200
                "
              >
                <p>{error}</p>

                <button
                  type="button"
                  className={btn}
                  onClick={reload}
                >
                  <RotateCcw size={18} />

                  Retry
                </button>
              </div>
            ) : !doc ? (
              <div
                role="status"
                className="
                  flex shrink-0 items-center
                  justify-center gap-2
                  p-5 text-sm
                  text-slate-500
                  dark:text-slate-300
                "
              >
                <LoaderCircle
                  size={22}
                  className="motion-safe:animate-spin"
                />

                Loading PDF…
              </div>
            ) : (
              <>
                {/* READER TOOLBAR */}

                <div
                  role="group"
                  aria-label="PDF reader controls"
                  className="
                    flex max-h-[35dvh]
                    shrink-0 flex-wrap
                    items-center justify-center
                    gap-2 overflow-auto
                    px-2 py-2
                    sm:gap-3
                  "
                >
                  {/* PDF SEARCH */}

                  <Action
                    label="Search PDF (Ctrl/⌘ + F)"
                    icon={Search}
                    active={panel === "find"}
                    run={() =>
                      panel === "find"
                        ? dismiss()
                        : openFind()
                    }
                  />

                  {/* THUMBNAIL SIDEBAR */}

                  <Action
                    label="Page thumbnails (T)"
                    icon={PanelsTopLeft}
                    active={panel === "pages"}
                    run={pages}
                  />

                  {/* READING MODE */}

                  <Action
                    label="Reading mode (R)"
                    icon={Eye}
                    run={mode}
                  />

                  {/* BROWSER FULLSCREEN */}

                  <Action
                    label={
                      full
                        ? "Exit fullscreen"
                        : "Browser fullscreen (Shift + F)"
                    }
                    icon={
                      full
                        ? Shrink
                        : Fullscreen
                    }
                    active={full}
                    run={fullscreen}
                  />

                  {/* PAGE NAVIGATION */}

                  <div
                    className="
                      flex items-center
                      gap-1 sm:gap-2
                    "
                  >
                    <Action
                      label="First page"
                      icon={ChevronsLeft}
                      disabled={page <= 1}
                      run={() => jump(1)}
                    />

                    <Action
                      label="Previous page"
                      icon={ChevronLeft}
                      disabled={page <= 1}
                      run={previousPage}
                    />

                    {/* PAGE NUMBER */}

                    <input
                      key={page}

                      ref={pageInput}

                      aria-label="Go to page"

                      title="Go to page (G)"

                      type="number"

                      inputMode="numeric"

                      min={1}

                      max={doc.numPages}

                      defaultValue={page}

                      className={
                        field +
                        " w-14 sm:w-20"
                      }

                      onFocus={(event) =>
                        event.currentTarget.select()
                      }

                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter"
                        ) {
                          event.preventDefault();

                          event.currentTarget.blur();

                          area.current?.focus();
                        }

                        if (
                          event.key === "Escape"
                        ) {
                          event.preventDefault();

                          event.stopPropagation();

                          event.currentTarget.value =
                            String(page);

                          event.currentTarget.blur();

                          area.current?.focus();
                        }
                      }}

                      onBlur={(event) => {
                        const value =
                          event.currentTarget
                            .valueAsNumber;

                        if (
                          Number.isSafeInteger(value) &&
                          value >= 1 &&
                          value <= doc.numPages
                        ) {
                          jump(value);
                        } else {
                          event.currentTarget.value =
                            String(page);
                        }
                      }}
                    />

                    <span
                      className="
                        whitespace-nowrap
                        px-1 text-sm
                        font-semibold
                        tabular-nums
                        text-slate-600
                        dark:text-slate-300
                      "
                    >
                      / {doc.numPages}
                    </span>

                    <Action
                      label="Next page"
                      icon={ChevronRight}
                      disabled={
                        page >= doc.numPages
                      }
                      run={nextPage}
                    />

                    <Action
                      label="Last page"
                      icon={ChevronsRight}
                      disabled={
                        page >= doc.numPages
                      }
                      run={() =>
                        jump(doc.numPages)
                      }
                    />
                  </div>

                  {/* TOOLBAR DIVIDER */}

                  <span
                    aria-hidden="true"
                    className="
                      hidden h-8 w-px
                      bg-slate-200
                      lg:block
                      dark:bg-slate-700
                    "
                  />

                  {/* ZOOM CONTROLS */}

                  <div
                    className="
                      flex items-center
                      gap-1 sm:gap-2
                    "
                  >
                    <Action
                      label="Zoom out"
                      icon={Minus}
                      disabled={
                        typeof zoom === "number" &&
                        zoom <= 25
                      }
                      run={() => changeZoom(-1)}
                    />

                    <select
                      aria-label="Zoom level"

                      value={zoom}

                      className={
                        field +
                        " w-32 sm:w-40"
                      }

                      onChange={(event) => {
                        const value =
                          event.target.value;

                        if (value === "page") {
                          fitPage();
                        } else {
                          setZoom(Number(value));
                        }

                        area.current?.focus();
                      }}
                    >
                      <option value="page">
                        Fit page
                      </option>

                      {zoomLevels.map(
                        (level) => (
                          <option
                            key={level}
                            value={level}
                          >
                            {level === 100
                              ? "Fit width"
                              : level + "%"}
                          </option>
                        )
                      )}
                    </select>

                    <Action
                      label="Zoom in"
                      icon={Plus}
                      disabled={
                        typeof zoom === "number" &&
                        zoom >= 400
                      }
                      run={() => changeZoom(1)}
                    />
                  </div>

                  {/* BOOKMARKS AND NOTES */}

                  <button
                    type="button"

                    className={notesBtn}

                    disabled={
                      shown !== page ||
                      rendering
                    }

                    title="Pages & Notes (N)"

                    onClick={openNotes}
                  >
                    <NotebookPen size={18} />

                    Pages & Notes
                  </button>
                </div>

                {/* READING PROGRESS */}

                <div
                  className="
                    flex shrink-0
                    items-center gap-3
                    px-4 pb-2
                  "
                >
                  <progress
                    aria-label="Reading progress"

                    className="
                      h-2 min-w-0
                      flex-1 overflow-hidden
                      rounded-full
                      accent-indigo-600
                    "

                    max={doc.numPages}

                    value={shown}
                  />

                  <span
                    className="
                      min-w-10 text-right
                      text-xs font-bold
                      tabular-nums
                      text-indigo-700
                      dark:text-indigo-300
                    "
                  >
                    {percent}%
                  </span>

                  <span
                    className="
                      hidden whitespace-nowrap
                      text-xs text-slate-500
                      sm:inline
                      dark:text-slate-400
                    "
                  >
                    Page {shown || "—"} of{" "}
                    {doc.numPages}
                  </span>
                </div>
              </>
            )}
          </>
        )}

        {doc && !error && !minimal && !tools && shown > 0 && (
          <AskPage key={path} doc={doc} page={shown} path={path} jump={jump} />
        )}

        {/* ==================================
            PDF SIDEBAR AND READING AREA
        ================================== */}

        <div
          className="
            relative flex min-h-0 flex-1
          "
        >
          {doc && !error && panel && (
            <aside
              aria-label={
                panel === "find"
                  ? "Search PDF"
                  : "Page thumbnails"
              }

              className="
                absolute inset-y-0 left-0
                z-20 flex w-72
                max-w-[88%] shrink-0
                flex-col border-r
                bg-white p-2 shadow-lg
                md:static md:shadow-none
                dark:border-slate-700
                dark:bg-slate-900
              "
            >
              <div
                className="
                  flex items-center
                  justify-between
                "
              >
                <strong>
                  {panel === "find"
                    ? "Find in PDF"
                    : "Pages"}
                </strong>

                <Action
                  label="Close panel"
                  icon={X}
                  run={dismiss}
                />
              </div>

              {panel === "find" ? (
                <FindPages
                  doc={doc}

                  input={find}

                  page={page}

                  jump={(n) => {
                    jump(n);

                    if (
                      window.innerWidth < 768
                    ) {
                      dismiss();
                    }
                  }}
                />
              ) : (
                <Thumbnails
                  doc={doc}

                  page={page}

                  jump={(n) => {
                    jump(n);

                    if (
                      window.innerWidth < 768
                    ) {
                      dismiss();
                    }
                  }}
                />
              )}
            </aside>
          )}

          {/* MAIN PDF CANVAS */}

          {children}
        </div>

        {/* ==================================
            KEYBOARD SHORTCUT HELP
        ================================== */}

        <dialog
          ref={shortcutDialog}

          aria-label="Keyboard shortcuts"

          onCancel={(event) => {
            event.stopPropagation();
          }}

          className="
            fixed inset-0 m-auto
            max-h-[85dvh]
            w-[92vw] max-w-md
            overflow-auto rounded-2xl
            border-0 bg-white
            p-5 text-slate-900
            shadow-2xl
            backdrop:bg-black/50
            dark:bg-slate-900
            dark:text-white
          "
        >
          <div
            className="
              mb-4 flex items-center
              justify-between gap-3
            "
          >
            <h2
              className="
                flex items-center gap-2
                text-lg font-bold
              "
            >
              <Keyboard size={22} />

              Keyboard shortcuts
            </h2>

            <Action
              label="Close shortcuts"
              icon={X}
              run={() =>
                shortcutDialog.current?.close()
              }
            />
          </div>

          <div className="space-y-2">
            {shortcuts.map(
              ([key, description]) => (
                <div
                  key={key}

                  className="
                    flex items-center
                    justify-between
                    gap-3 rounded-xl
                    bg-slate-50
                    px-3 py-2
                    text-sm
                    dark:bg-slate-800
                  "
                >
                  <span>{description}</span>

                  <kbd
                    className="
                      rounded-lg border
                      border-slate-200
                      bg-white px-2 py-1
                      text-xs font-semibold
                      dark:border-slate-600
                      dark:bg-slate-700
                    "
                  >
                    {key}
                  </kbd>
                </div>
              )
            )}
          </div>
        </dialog>

        {/* ==================================
            EXISTING PAGE TOOLS
        ================================== */}

        {tools && doc && (
          <PageTools
            path={path}

            page={shown}

            total={doc.numPages}

            jump={jump}

            close={() => toggle(false)}
          />
        )}
      </div>
    </dialog>
  );
}

// ==========================================
// REUSABLE ACTION BUTTON
// ==========================================

type ActionProps = {
  label: string;
  icon: LucideIcon;
  run: () => void;
  active?: boolean;
  disabled?: boolean;
};

function Action({
  label,
  icon: Icon,
  run,
  active,
  disabled,
}: ActionProps) {
  return (
    <button
      type="button"

      className={
        iconBtn +
        " aria-pressed:ring-2" +
        " aria-pressed:ring-indigo-500"
      }

      disabled={disabled}

      aria-label={label}

      title={label}

      aria-pressed={active}

      onClick={run}
    >
      <Icon size={18} />
    </button>
  );
}

// ==========================================
// SEARCH AND THUMBNAIL TYPES
// ==========================================

type PanelProps = {
  doc: PDFDocumentProxy;

  page: number;

  jump: (n: number) => void;
};

type Result = {
  n: number;

  before: string;

  match: string;

  after: string;
};

// ==========================================
// NORMALIZE SEARCH TEXT
// ==========================================

function normalize(text: string) {
  return text
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim();
}

// ==========================================
// PDF TEXT SEARCH
// ==========================================

function FindPages({
  doc,
  input,
  jump,
  page,
}: PanelProps & {
  input: RefObject<
    HTMLInputElement | null
  >;
}) {
  const [query, setQuery] =
    useState("");

  const [hits, setHits] =
    useState<Result[]>([]);

  const [status, setStatus] =
    useState("");

  const [limit, setLimit] =
    useState(30);

  const list =
    useRef<HTMLDivElement>(null);

  // AUTO FOCUS SEARCH INPUT

  useEffect(() => {
    input.current?.focus();
  }, [input]);

  // ========================================
  // SEARCH ALL PDF PAGES
  // ========================================

  useEffect(() => {
    let stopped = false;

    const needle = normalize(query);

    setHits([]);

    setLimit(30);

    setStatus(
      needle ? "Searching…" : ""
    );

    if (!needle) return;

    async function scan() {
      const found: Result[] = [];

      let failed = 0;

      let hasText = false;

      for (
        let n = 1;
        n <= doc.numPages && !stopped;
        n++
      ) {
        try {
          const pdfPage =
            await doc.getPage(n);

          if (stopped) return;

          const content =
            await pdfPage.getTextContent();

          if (stopped) return;

          const text = normalize(
            content.items
              .map((item) =>
                "str" in item
                  ? item.str +
                    (item.hasEOL ? " " : "")
                  : ""
              )
              .join("")
          );

          if (text) {
            hasText = true;
          }

          const pos = text
            .toLowerCase()
            .indexOf(
              needle.toLowerCase()
            );

          if (pos >= 0) {
            found.push({
              n,

              before: text.slice(
                Math.max(0, pos - 30),
                pos
              ),

              match: text.slice(
                pos,
                pos + needle.length
              ),

              after: text.slice(
                pos + needle.length,
                pos + needle.length + 55
              ),
            });
          }
        } catch {
          failed++;
        }

        if (stopped) return;

        // UPDATE SEARCH PROGRESS

        if (
          n === 1 ||
          n % 10 === 0 ||
          n === doc.numPages
        ) {
          setHits([...found]);

          if (n < doc.numPages) {
            setStatus(
              "Searching " +
                n +
                " / " +
                doc.numPages
            );
          } else {
            const message = found.length
              ? found.length +
                " matching pages"
              : hasText
                ? "No matches"
                : "No searchable text found";

            setStatus(
              message +
                (failed
                  ? " · Skipped " +
                    failed +
                    " unreadable pages"
                  : "")
            );
          }

          await new Promise<void>(
            (resolve) => {
              setTimeout(resolve, 0);
            }
          );
        }
      }
    }

    // SEARCH DEBOUNCE

    const timer = setTimeout(() => {
      void scan();
    }, 300);

    return () => {
      stopped = true;

      clearTimeout(timer);
    };
  }, [query, doc]);

  // ========================================
  // NEXT / PREVIOUS SEARCH RESULT
  // ========================================

  function move(direction: number) {
    if (!hits.length) return;

    const next =
      direction > 0
        ? hits.find(
            (hit) => hit.n > page
          ) ?? hits[0]
        : [...hits]
            .reverse()
            .find(
              (hit) => hit.n < page
            ) ?? hits[hits.length - 1];

    if (!next) return;

    setLimit((value) =>
      Math.max(
        value,
        hits.indexOf(next) + 1
      )
    );

    jump(next.n);

    requestAnimationFrame(() => {
      list.current
        ?.querySelector(
          '[data-page="' + next.n + '"]'
        )
        ?.scrollIntoView({
          block: "nearest",
        });
    });
  }

  // ========================================
  // SEARCH USER INTERFACE
  // ========================================

  return (
    <>
      <input
        ref={input}

        type="search"

        aria-label="Find text"

        placeholder="Search text…"

        value={query}

        onChange={(event) =>
          setQuery(event.target.value)
        }

        className={
          field + " w-full shrink-0"
        }

        onKeyDown={(event) => {
          if (
            event.key === "Enter" &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();

            move(
              event.shiftKey ? -1 : 1
            );
          }
        }}
      />

      {/* SEARCH STATUS */}

      <div
        className="
          flex items-center gap-1 py-1
        "
      >
        <span
          role="status"
          className="flex-1 text-xs"
        >
          {status}
        </span>

        <Action
          disabled={!hits.length}

          label="Previous matching page"

          icon={ChevronLeft}

          run={() => move(-1)}
        />

        <Action
          disabled={!hits.length}

          label="Next matching page"

          icon={ChevronRight}

          run={() => move(1)}
        />
      </div>

      {/* SEARCH RESULTS */}

      <div
        ref={list}
        className="
          min-h-0 overflow-auto
        "
      >
        {hits
          .slice(0, limit)
          .map((hit) => (
            <button
              key={hit.n}

              type="button"

              data-page={hit.n}

              aria-current={
                page === hit.n
                  ? "page"
                  : undefined
              }

              className="
                block w-full break-words
                border-b border-slate-200
                p-3 text-left text-sm
                hover:bg-indigo-500/10
                aria-current:bg-indigo-500/20
                dark:border-slate-700
              "

              onClick={() => jump(hit.n)}
            >
              <strong
                className="
                  text-indigo-600
                  dark:text-indigo-300
                "
              >
                Page {hit.n}
              </strong>

              <br />

              {hit.before}

              <mark className="bg-yellow-200 text-black">
                {hit.match}
              </mark>

              {hit.after}
            </button>
          ))}

        {limit < hits.length && (
          <button
            type="button"

            className={btn}

            onClick={() =>
              setLimit(
                (value) => value + 30
              )
            }
          >
            More results
          </button>
        )}
      </div>
    </>
  );
}

// ==========================================
// PDF THUMBNAIL SIDEBAR
// ==========================================

const rowHeight = 192;

function Thumbnails({
  doc,
  page,
  jump,
}: PanelProps) {
  const list =
    useRef<HTMLDivElement>(null);

  const [first, setFirst] =
    useState(
      Math.max(0, page - 3)
    );

  const [count, setCount] =
    useState(8);

  // ========================================
  // VIRTUAL THUMBNAIL LIST
  // ========================================

  useEffect(() => {
    const element = list.current;

    if (!element) return;

    const update = () => {
      setFirst(
        Math.max(
          0,
          Math.floor(
            element.scrollTop / rowHeight
          ) - 2
        )
      );

      setCount(
        Math.ceil(
          element.clientHeight /
            rowHeight
        ) + 5
      );
    };

    const observer =
      new ResizeObserver(update);

    observer.observe(element);

    element.addEventListener(
      "scroll",
      update
    );

    update();

    return () => {
      observer.disconnect();

      element.removeEventListener(
        "scroll",
        update
      );
    };
  }, []);

  // ========================================
  // AUTO SCROLL TO CURRENT PAGE
  // ========================================

  useEffect(() => {
    const element = list.current;

    if (!element) return;

    const top =
      (page - 1) * rowHeight;

    if (
      top < element.scrollTop ||
      top + rowHeight >
        element.scrollTop +
          element.clientHeight
    ) {
      element.scrollTop = Math.max(
        0,
        top -
          (
            element.clientHeight -
            rowHeight
          ) / 2
      );
    }
  }, [page]);

  // ========================================
  // THUMBNAIL USER INTERFACE
  // ========================================

  return (
    <div
      ref={list}

      className="
        min-h-0 flex-1
        overflow-auto
      "
    >
      <div
        className="relative"

        style={{
          height:
            doc.numPages * rowHeight,
        }}
      >
        {Array.from(
          {
            length: Math.max(
              0,
              Math.min(
                count,
                doc.numPages - first
              )
            ),
          },

          (_, index) => {
            const n =
              first + index + 1;

            return (
              <button
                type="button"

                key={n}

                aria-label={"Page " + n}

                aria-current={
                  page === n
                    ? "page"
                    : undefined
                }

                className="
                  absolute left-0
                  flex w-full
                  flex-col items-center
                  justify-center gap-1
                  rounded-lg text-sm
                  hover:bg-indigo-500/10
                  aria-current:bg-indigo-500/20
                "

                style={{
                  top:
                    (n - 1) * rowHeight,

                  height: rowHeight,
                }}

                onClick={() => jump(n)}
              >
                <Preview
                  doc={doc}
                  n={n}
                />

                <span
                  className={
                    page === n
                      ? "font-bold text-indigo-600 dark:text-indigo-300"
                      : "text-slate-500 dark:text-slate-400"
                  }
                >
                  {n}
                </span>
              </button>
            );
          }
        )}
      </div>
    </div>
  );
}

// ==========================================
// SINGLE PAGE THUMBNAIL PREVIEW
// ==========================================

function Preview({
  doc,
  n,
}: {
  doc: PDFDocumentProxy;
  n: number;
}) {
  const holder =
    useRef<HTMLDivElement>(null);

  const [failed, setFailed] =
    useState(false);

  useEffect(() => {
    let stopped = false;

    let task: RenderTask | undefined;

    const canvas =
      document.createElement("canvas");

    async function draw() {
      const page =
        await doc.getPage(n);

      if (stopped) return;

      const original =
        page.getViewport({
          scale: 1,
        });

      const viewport =
        page.getViewport({
          scale: Math.min(
            232 / original.width,
            300 / original.height
          ),
        });

      canvas.width =
        Math.ceil(viewport.width);

      canvas.height =
        Math.ceil(viewport.height);

      canvas.style.width =
        viewport.width / 2 + "px";

      canvas.style.height =
        viewport.height / 2 + "px";

      task = page.render({
        canvas,
        viewport,
      });

      await task.promise;

      if (!stopped) {
        holder.current?.replaceChildren(
          canvas
        );
      }
    }

    void draw().catch(() => {
      if (!stopped) {
        setFailed(true);
      }
    });

    return () => {
      stopped = true;

      task?.cancel();

      canvas.remove();
    };
  }, [doc, n]);

  if (failed) {
    return (
      <span className="text-xs text-slate-500">
        Preview unavailable
      </span>
    );
  }

  return (
    <div
      ref={holder}
      className="bg-white shadow"
      aria-hidden="true"
    />
  );
}