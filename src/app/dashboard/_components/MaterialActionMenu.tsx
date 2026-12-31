"use client";
import DeleteMaterial from "./DeleteMaterial";
import StatusDialog from "./StatusDialog";
import RenameMaterial from "./RenameMaterial";

import MaterialTagsDialog from "./MaterialTagsDialog";

import { Tags } from "lucide-react";
import PDFPreview from "./PDFPreview";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import {
  createPortal,
} from "react-dom";

// ==========================================
// Types
// ==========================================

type Props = {
  onRemoved: () => void;
  onStatusChange: (
    status: string
  ) => void;
  onRenamed: (title: string) => void;
  item: {
    _id: string;
    title: string;
    status: string;
    createdAt?: string;
  };

  course: string;

  folder: string;

  sizeLabel: string;
};

// ==========================================
// Material Action Menu
// ==========================================

export default function MaterialActionMenu({
  onRemoved,
  onStatusChange,
  onRenamed,
  item,
  course,
  folder,
  sizeLabel,
}: Props) {
  // ========================================
  // Unique IDs
  // ========================================

  const id = useId();

  const [deleting, setDeleting] =
    useState(false);

  const [confirming, setConfirming] =
    useState(false);

  const [renaming, setRenaming] =
    useState(false);

    const [tagging, setTagging] =
  useState(false);
  // ========================================
  // References
  // ========================================

  const button =
    useRef<HTMLButtonElement>(null);

  const panel =
    useRef<HTMLDivElement>(null);

  const dialog =
    useRef<HTMLDialogElement>(null);

  // ========================================
  // Menu state
  // ========================================

  const [previewing, setPreviewing] =
    useState(false);

  const [open, setOpen] =
    useState(false);

  // ========================================
  // Menu positioning and event handling
  // ========================================

  useLayoutEffect(() => {
    const anchor = button.current;

    const box = panel.current;

    if (
      !open ||
      !anchor ||
      !box
    ) {
      return;
    }

    // ======================================
    // Calculate menu position
    // ======================================

    function position() {
      const rect =
        anchor!.getBoundingClientRect();

      const screenWidth =
        document.documentElement
          .clientWidth ||
        window.innerWidth;

      const screenHeight =
        window.innerHeight;

      const spaceBelow =
        screenHeight -
        rect.bottom -
        16;

      const spaceAbove =
        rect.top - 16;

      const openUpwards =
        spaceBelow <
          box!.scrollHeight + 2 &&
        spaceAbove > spaceBelow;

      const left = Math.max(
        8,

        Math.min(
          rect.right -
            box!.offsetWidth,

          screenWidth -
            box!.offsetWidth -
            8
        )
      );

      Object.assign(
        box!.style,

        {
          left: left + "px",

          top: openUpwards
            ? "auto"
            : rect.bottom + 8 + "px",

          bottom: openUpwards
            ? screenHeight -
              rect.top +
              8 +
              "px"
            : "auto",

          maxHeight:
            Math.max(
              0,

              openUpwards
                ? spaceAbove
                : spaceBelow
            ) + "px",
        }
      );
    }

    // ======================================
    // Outside click
    // ======================================

    function outside(
      event: Event
    ) {
      const target =
        event.target as Node;

      if (
        !anchor!.contains(target) &&
        !box!.contains(target)
      ) {
        setOpen(false);
      }
    }

    // ======================================
    // Escape key
    // ======================================

    function escape(
      event: KeyboardEvent
    ) {
      if (event.key === "Escape") {
        event.preventDefault();

        setOpen(false);

        anchor!.focus({
          preventScroll: true,
        });
      }
    }

    // ======================================
    // Close on page scroll
    // ======================================

    function scroll(
      event: Event
    ) {
      if (
        !box!.contains(
          event.target as Node
        )
      ) {
        setOpen(false);
      }
    }

    // ======================================
    // Initial position
    // ======================================

    position();

    box
      .querySelector<HTMLButtonElement>(
        "button:enabled"
      )
      ?.focus({
        preventScroll: true,
      });

    // ======================================
    // Register listeners
    // ======================================

    document.addEventListener(
      "pointerdown",
      outside,
      true
    );

    document.addEventListener(
      "focusin",
      outside
    );

    document.addEventListener(
      "keydown",
      escape
    );

    document.addEventListener(
      "scroll",
      scroll,
      true
    );

    window.addEventListener(
      "resize",
      position
    );

    // ======================================
    // Cleanup
    // ======================================

    return () => {
      document.removeEventListener(
        "pointerdown",
        outside,
        true
      );

      document.removeEventListener(
        "focusin",
        outside
      );

      document.removeEventListener(
        "keydown",
        escape
      );

      document.removeEventListener(
        "scroll",
        scroll,
        true
      );

      window.removeEventListener(
        "resize",
        position
      );
    };
  }, [open]);

  // ========================================
  // Styles
  // ========================================

  const row =
    "flex min-h-11 w-full " +
    "items-center justify-between " +
    "gap-2 rounded-lg px-3 " +
    "text-left text-sm font-medium";

  // ========================================
  // Material information
  // ========================================

  const date = Date.parse(
    item.createdAt ?? ""
  );

  const details = [
    ["Title", item.title],

    ["Course", course],

    ["Folder", folder],

    ["Status", item.status],

    ["File size", sizeLabel],

    ["Material ID", item._id],
  ];

  if (Number.isFinite(date)) {
    details.push([
      "Created",
      new Date(date).toISOString(),
    ]);
  }

  // ========================================
  // Render
  // ========================================

  return (
    <>
      {/* Three-dot button */}

      <button
        ref={button}
        type="button"
        aria-label={
          "Actions for " + item.title
        }
        aria-expanded={open}
        aria-controls={
          open ? id : undefined
        }
        onClick={() =>
          setOpen(
            (previous) => !previous
          )
        }
        className="
          grid size-11 shrink-0
          place-items-center
          rounded-xl
          text-slate-600
          transition-colors
          hover:bg-indigo-50
          hover:text-indigo-700
          focus-visible:ring-2
          focus-visible:ring-indigo-500
          dark:text-slate-200
          dark:hover:bg-indigo-950
        "
      >
        <svg
          aria-hidden="true"
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <circle
            cx="12"
            cy="5"
            r="2"
          />

          <circle
            cx="12"
            cy="12"
            r="2"
          />

          <circle
            cx="12"
            cy="19"
            r="2"
          />
        </svg>
      </button>

      {/* ================================= */}
      {/* Dropdown Menu                     */}
      {/* ================================= */}

      {open &&
        createPortal(
          <div
            id={id}
            ref={panel}
            role="group"
            aria-label="Material actions"
            className="
              fixed z-[1000]
              w-56
              max-w-[calc(100vw-16px)]
              overflow-y-auto
              overscroll-contain
              rounded-2xl
              border border-slate-200
              bg-white p-2
              text-slate-900
              shadow-xl
              dark:border-slate-700
              dark:bg-[#19223b]
              dark:text-white
            "
          >
            {/* Secure PDF Preview */}

            <button
              type="button"
              className={
                row +
                " text-indigo-700 " +
                "hover:bg-indigo-50 " +
                "focus-visible:ring-2 " +
                "focus-visible:ring-indigo-500 " +
                "dark:text-indigo-300 " +
                "dark:hover:bg-indigo-950"
              }
              onClick={() => {
                setOpen(false);

                setPreviewing(true);
              }}
            >
              <span className="flex items-center gap-2">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="size-5"
                >
                  <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>

                Preview
              </span>
            </button>

            {/* TOPIC TAGS */}

{["draft", "published"].includes(
  item.status
) && (
  <button
    type="button"

    className={
      row +
      " text-indigo-700 " +
      "hover:bg-indigo-50 " +
      "dark:text-indigo-300 " +
      "dark:hover:bg-indigo-950"
    }

    onClick={() => {
      setOpen(false);

      setTagging(true);
    }}
  >
    <span className="flex items-center gap-2">
      <Tags size={19} />

      Topic Tags
    </span>
  </button>
)}

            {/* Rename and Publish */}

            <button
              type="button"
              className={
                row +
                " hover:bg-indigo-50 " +
                "dark:hover:bg-indigo-950"
              }
              onClick={() => {
                setOpen(false);

                setRenaming(true);
              }}
            >
              Rename
            </button>

            {["draft", "published"].includes(
              item.status
            ) && (
              <button
                type="button"
                className={
                  row +
                  " hover:bg-indigo-50 " +
                  "dark:hover:bg-indigo-950"
                }
                onClick={() => {
                  setOpen(false);

                  setConfirming(true);
                }}
              >
                {item.status === "draft"
                  ? "Publish"
                  : "Unpublish"}
              </button>
            )}

            {/* Details */}

            <button
              type="button"
              className={
                row +
                " hover:bg-indigo-50 " +
                "focus-visible:ring-2 " +
                "focus-visible:ring-indigo-500 " +
                "dark:hover:bg-indigo-950"
              }
              onClick={() => {
                setOpen(false);

                dialog.current?.showModal();
              }}
            >
              Details
            </button>

            {/* Divider */}

            <div
              className="
                my-1 border-t
                border-slate-200
                dark:border-slate-700
              "
            />

            <button
              type="button"
              className={
                row +
                " text-rose-700 " +
                "hover:bg-rose-50 " +
                "dark:text-rose-300 " +
                "dark:hover:bg-rose-950"
              }
              onClick={() => {
                setOpen(false);

                setDeleting(true);
              }}
            >
              Delete
            </button>
          </div>,

          document.body
        )}

      {/* ================================= */}
      {/* Material Details Modal            */}
      {/* ================================= */}

      <dialog
        ref={dialog}
        aria-labelledby={
          id + "-title"
        }
        onClose={() =>
          button.current?.focus({
            preventScroll: true,
          })
        }
        onClick={(event) => {
          if (
            event.target ===
            event.currentTarget
          ) {
            event.currentTarget.close();
          }
        }}
        className="
          fixed inset-0 m-auto
          max-h-[85dvh]
          w-[min(28rem,92vw)]
          overflow-y-auto
          rounded-2xl
          bg-white p-0
          text-slate-900
          shadow-xl
          backdrop:bg-slate-950/50
          dark:bg-[#19223b]
          dark:text-white
        "
      >
        <div className="space-y-4 p-5">
          {/* Modal title */}

          <h2
            id={id + "-title"}
            className="
              text-lg font-bold
            "
          >
            Material details
          </h2>

          {/* Material information */}

          <dl className="space-y-3">
            {details.map(
              ([label, value]) => (
                <div key={label}>
                  <dt
                    className="
                      text-xs
                      text-slate-600
                      dark:text-slate-300
                    "
                  >
                    {label}
                  </dt>

                  <dd
                    className="
                      wrap-anywhere
                      text-sm
                      font-semibold
                    "
                  >
                    {value}
                  </dd>
                </div>
              )
            )}
          </dl>

          {/* Close button */}

          <button
            type="button"
            onClick={() =>
              dialog.current?.close()
            }
            className="
              min-h-11 w-full
              rounded-xl
              bg-indigo-600
              px-4 font-semibold
              text-white
              hover:bg-indigo-700
            "
          >
            Close
          </button>
        </div>
      </dialog>

      {deleting && (
        <DeleteMaterial
          item={item}
          course={course}
          folder={folder}
          removed={onRemoved}

          close={() => {
            setDeleting(false);

            requestAnimationFrame(() => {
              button.current?.focus({
                preventScroll: true,
              });
            });
          }}
        />
      )}

      {confirming && (
        <StatusDialog
          item={item}
          course={course}
          folder={folder}
          saved={onStatusChange}

          close={() => {
            setConfirming(false);

            requestAnimationFrame(() => {
              button.current?.focus({
                preventScroll: true,
              });
            });
          }}
        />
      )}

      {renaming && (
        <RenameMaterial
          item={item}
          saved={onRenamed}

          close={() => {
            setRenaming(false);

            requestAnimationFrame(() => {
              button.current?.focus({
                preventScroll: true,
              });
            });
          }}
        />
      )}

{/* MATERIAL TOPIC TAGS */}

{tagging && (
  <MaterialTagsDialog
    item={item}

    close={() => {
      setTagging(false);

      requestAnimationFrame(() => {
        button.current?.focus({
          preventScroll: true,
        });
      });
    }}
  />
)}

      {/* Secure PDF Viewer */}

      {previewing && (
        <PDFPreview
          id={item._id}
          title={item.title}
          onClose={() => {
            setPreviewing(false);

            requestAnimationFrame(() => {
              button.current?.focus({
                preventScroll: true,
              });
            });
          }}
        />
      )}
    </>
  );
}