"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";

import { createPortal } from "react-dom";

import { api } from "@/lib/auth-api";

import {
  zoomLevels,
  type ZoomMode,
} from "./PdfReaderControls";

// ==========================================
// READER PREFERENCES
// ==========================================

export function useReaderSettings(
  zoom: ZoomMode,
  setZoom: (value: ZoomMode) => void
) {
  const [owner, setOwner] =
    useState("");

  const [warning, warn] =
    useState("");

  // GET CURRENT AUTHENTICATED USER

  useEffect(() => {
    let live = true;

    void api<{
      _id: string;
    }>("/me", undefined, true)
      .then((user) => {
        if (!live) return;

        if (!user?._id) {
          throw Error();
        }

        const id =
          "reader.v1:" + user._id;

        const saved =
          localStorage.getItem(
            id + ":zoom"
          );

        if (saved === "page") {
          setZoom("page");
        } else if (
          zoomLevels.includes(
            Number(saved)
          )
        ) {
          setZoom(Number(saved));
        }

        setOwner(id);
      })
      .catch(() => {
        if (live) {
          warn(
            "Account or browser storage unavailable. Changes are temporary."
          );
        }
      });

    return () => {
      live = false;
    };
  }, [setZoom]);

  // SAVE ZOOM PREFERENCE

  useEffect(() => {
    if (!owner) return;

    try {
      localStorage.setItem(
        owner + ":zoom",
        String(zoom)
      );
    } catch {
      warn(
        "Zoom could not be saved."
      );
    }
  }, [owner, zoom]);

  return {
    owner,
    warning,
  };
}

// ==========================================
// TYPES
// ==========================================

type Box = {
  x: number;
  y: number;
  w: number;
  h: number;
};

type Mark = Box & {
  color: string;
  note: string;
};

type Props = {
  host: HTMLDivElement;

  storageKey: string;

  disabled: boolean;
};

// ==========================================
// HIGHLIGHT COLORS
// ==========================================

const colors = [
  "#facc15",
  "#4ade80",
  "#60a5fa",
  "#f472b6",
];

const colorNames = [
  "Yellow",
  "Green",
  "Blue",
  "Pink",
];

// ==========================================
// COMMON STYLES
// ==========================================

const btn =
  "rounded-lg border " +
  "border-slate-200 " +
  "px-2 py-1.5 text-sm " +
  "font-medium transition " +
  "hover:bg-slate-100 " +
  "disabled:opacity-40 " +
  "dark:border-slate-600 " +
  "dark:hover:bg-slate-700";

// ==========================================
// PDF HIGHLIGHT COMPONENT
// ==========================================

export default function PdfMarks({
  host,
  storageKey,
  disabled,
}: Props) {
  // SAVED HIGHLIGHTS

  const [marks, setMarks] =
    useState<Mark[]>([]);

  // HIGHLIGHT MODE

  const [active, setActive] =
    useState(false);

  // SELECTED HIGHLIGHT

  const [index, select] =
    useState(-1);

  // SELECTED COLOR

  const [color, pick] =
    useState(colors[0]);

  // ANNOTATION TEXT

  const [note, edit] =
    useState("");

  // CURRENT DRAWING AREA

  const [draft, preview] =
    useState<Box | null>(null);

  // ERROR MESSAGE

  const [message, say] =
    useState("");

  // POINTER START POSITION

  const start = useRef<{
    x: number;
    y: number;
    id: number;
  } | null>(null);

  // ========================================
  // LOAD SAVED HIGHLIGHTS
  // ========================================

  useEffect(() => {
    if (!storageKey) return;

    try {
      const rows = JSON.parse(
        localStorage.getItem(
          storageKey
        ) ?? "[]"
      );

      if (
        !Array.isArray(rows) ||
        !rows.every(
          (mark) =>
            mark &&
            typeof mark.note ===
              "string" &&
            colors.includes(mark.color) &&
            [
              mark.x,
              mark.y,
              mark.w,
              mark.h,
            ].every(
              (value) =>
                Number.isFinite(value) &&
                value >= 0 &&
                value <= 1
            )
        )
      ) {
        throw Error();
      }

      setMarks(rows);
    } catch {
      say(
        "Saved highlights could not be read."
      );
    }
  }, [storageKey]);

  // ========================================
  // RESET CURRENT SELECTION
  // ========================================

  function reset() {
    start.current = null;

    preview(null);

    select(-1);

    edit("");
  }

  // ========================================
  // SAVE HIGHLIGHTS
  // ========================================

  function save(rows: Mark[]) {
    if (storageKey) {
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify(rows)
        );

        say("");
      } catch {
        say(
          "Storage full or blocked. Changes were not saved."
        );

        return;
      }
    }

    setMarks(rows);

    reset();
  }

  // ========================================
  // NORMALIZED POINTER POSITION
  // ========================================

  function point(
    event: PointerEvent<HTMLDivElement>
  ) {
    const rect =
      event.currentTarget
        .getBoundingClientRect();

    const clamp = (value: number) =>
      Math.min(
        1,
        Math.max(0, value)
      );

    return {
      x: clamp(
        (event.clientX - rect.left) /
          rect.width
      ),

      y: clamp(
        (event.clientY - rect.top) /
          rect.height
      ),
    };
  }

  // ========================================
  // DRAW HIGHLIGHT
  // ========================================

  function move(
    event: PointerEvent<HTMLDivElement>
  ) {
    const a = start.current;

    if (
      !a ||
      a.id !== event.pointerId
    ) {
      return;
    }

    const b = point(event);

    const w =
      Math.abs(a.x - b.x);

    const h =
      Math.abs(a.y - b.y);

    preview(
      w > 0.003 && h > 0.003
        ? {
            x: Math.min(a.x, b.x),

            y: Math.min(a.y, b.y),

            w,

            h,
          }
        : null
    );
  }

  // ========================================
  // RESPONSIVE HIGHLIGHT POSITION
  // ========================================

  function style(
    mark: Box,
    selectedColor: string
  ) {
    return {
      left: mark.x * 100 + "%",

      top: mark.y * 100 + "%",

      width: mark.w * 100 + "%",

      height: mark.h * 100 + "%",

      backgroundColor: selectedColor,

      opacity: 0.4,
    };
  }

  const box =
    draft ?? marks[index];

  // ========================================
  // USER INTERFACE
  // ========================================

  return (
    <>
      {/* HIGHLIGHT TOOLBAR */}

      <div
        className="
          absolute bottom-4 left-3
          z-10 flex max-w-[94%]
          flex-wrap items-center
          gap-2 rounded-xl
          border border-slate-200
          bg-white p-2 shadow-lg
          dark:border-slate-700
          dark:bg-slate-900
        "
      >
        {/* ENABLE / DISABLE HIGHLIGHT */}

        <button
          type="button"

          disabled={disabled}

          aria-pressed={active}

          className={
            btn +
            (
              active
                ? " bg-yellow-200 text-black"
                : ""
            )
          }

          onClick={() => {
            reset();

            setActive(!active);
          }}
        >
          {active
            ? "Done"
            : "Highlight"}

          {" "}({marks.length})
        </button>

        {active && (
          <>
            {/* COLOR SELECTOR */}

            <select
              aria-label="Highlight colour"

              className={
                btn +
                " dark:bg-slate-800"
              }

              value={color}

              onChange={(event) =>
                pick(event.target.value)
              }
            >
              {colors.map(
                (value, i) => (
                  <option
                    key={value}
                    value={value}
                  >
                    {colorNames[i]}
                  </option>
                )
              )}
            </select>

            {/* COLOR PREVIEW */}

            <span
              aria-hidden="true"

              className="
                size-5 rounded-full
                border border-black/10
              "

              style={{
                backgroundColor: color,
              }}
            />

            {box ? (
              <>
                {/* ANNOTATION INPUT */}

                <input
                  className={
                    btn +
                    " w-40 dark:bg-slate-800"
                  }

                  placeholder="Optional note"

                  aria-label="Annotation"

                  maxLength={500}

                  value={note}

                  onChange={(event) =>
                    edit(event.target.value)
                  }
                />

                {/* SAVE HIGHLIGHT */}

                <button
                  type="button"

                  className="
                    rounded-lg
                    bg-indigo-600
                    px-3 py-1.5
                    text-sm font-semibold
                    text-white
                    hover:bg-indigo-700
                    disabled:opacity-40
                  "

                  disabled={disabled}

                  onClick={() => {
                    const row: Mark = {
                      ...box,

                      color,

                      note: note.trim(),
                    };

                    save(
                      index < 0
                        ? [...marks, row]
                        : marks.map(
                            (mark, i) =>
                              i === index
                                ? row
                                : mark
                          )
                    );
                  }}
                >
                  Save
                </button>

                {/* DELETE HIGHLIGHT */}

                {index >= 0 && (
                  <button
                    type="button"

                    className="
                      rounded-lg
                      bg-red-100
                      px-3 py-1.5
                      text-sm font-semibold
                      text-red-700
                      hover:bg-red-200
                    "

                    disabled={disabled}

                    onClick={() =>
                      save(
                        marks.filter(
                          (_, i) =>
                            i !== index
                        )
                      )
                    }
                  >
                    Delete
                  </button>
                )}

                {/* CANCEL */}

                <button
                  type="button"

                  className={btn}

                  onClick={reset}
                >
                  Cancel
                </button>
              </>
            ) : (
              <small
                className="
                  text-slate-500
                  dark:text-slate-300
                "
              >
                Drag to highlight or tap a mark to edit
              </small>
            )}
          </>
        )}

        {/* STORAGE ERROR */}

        {message && (
          <small
            role="alert"

            className="
              text-red-600
              dark:text-red-300
            "
          >
            {message}
          </small>
        )}
      </div>

      {/* ====================================
          PDF HIGHLIGHT OVERLAY
      ==================================== */}

      {createPortal(
        <div
          className="absolute inset-0"

          style={{
            pointerEvents:
              active && !disabled
                ? "auto"
                : "none",

            touchAction:
              active
                ? "none"
                : "auto",
          }}

          onPointerDown={(event) => {
            if (
              event.target !==
                event.currentTarget ||
              !event.isPrimary ||
              event.button !== 0 ||
              box
            ) {
              return;
            }

            event.currentTarget
              .setPointerCapture(
                event.pointerId
              );

            start.current = {
              ...point(event),

              id: event.pointerId,
            };
          }}

          onPointerMove={move}

          onPointerUp={(event) => {
            if (
              start.current?.id ===
              event.pointerId
            ) {
              move(event);

              start.current = null;
            }
          }}

          onPointerCancel={reset}
        >
          {/* SAVED HIGHLIGHTS */}

          {marks.map((mark, i) => (
            <button
              key={i}

              type="button"

              className="
                absolute rounded-sm
                hover:ring-2
                hover:ring-indigo-500
              "

              style={style(
                mark,

                i === index
                  ? color
                  : mark.color
              )}

              title={mark.note}

              aria-label={
                mark.note ||
                "Highlight " + (i + 1)
              }

              disabled={
                !active || disabled
              }

              onClick={() => {
                preview(null);

                select(i);

                pick(mark.color);

                edit(mark.note);
              }}
            />
          ))}

          {/* CURRENT DRAWING PREVIEW */}

          {draft && (
            <div
              className="
                pointer-events-none
                absolute rounded-sm
              "

              style={style(
                draft,
                color
              )}
            />
          )}
        </div>,

        host
      )}
    </>
  );
}