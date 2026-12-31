"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import {
  api,
} from "@/lib/auth-api";

// ==========================================
// Types
// ==========================================

type Props = {
  item: {
    _id: string;

    title: string;

    status: string;
  };

  course: string;

  folder: string;

  close: () => void;

  removed: () => void;
};

// ==========================================
// Delete Confirmation Modal
// ==========================================

export default function DeleteMaterial({
  item,
  course,
  folder,
  close,
  removed,
}: Props) {
  const modal =
    useRef<HTMLDialogElement>(null);

  const lock = useRef(false);

  const label = useId();

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");

  // ========================================
  // Open modal
  // ========================================

  useEffect(() => {
    const dialog = modal.current!;

    dialog.showModal();

    return () => {
      dialog.close();
    };
  }, []);

  // ========================================
  // Remove material
  // ========================================

  async function remove() {
    if (lock.current) {
      return;
    }

    lock.current = true;

    setBusy(true);

    setError("");

    try {
      // Authentication

      const { token } =
        await api<{
          token: string;
        }>("/auth/token");

      if (!token) {
        throw Error(
          "Sign in again."
        );
      }

      const base = (
        process.env.NEXT_PUBLIC_API_URL ||
        "http://localhost:5000/api"
      ).replace(/\/+$/, "");

      // ====================================
      // Send remove request
      // ====================================

      const response = await fetch(
        base +
          "/admin/materials/" +
          encodeURIComponent(
            item._id
          ) +
          "/remove",

        {
          method: "PATCH",

          credentials: "include",

          cache: "no-store",

          signal:
            AbortSignal.timeout(
              45000
            ),

          headers: {
            Authorization:
              "Bearer " + token,

            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            title: item.title,

            status: item.status,
          }),
        }
      );

      const data = await response
        .json()
        .catch(() => null);

      if (
        !response.ok ||

        data?.removed !== true ||

        data.id !== item._id
      ) {
        throw Error(
          data?.error ||
            "Refresh the list to confirm the result."
        );
      }

      // Update materials list

      removed();

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Refresh the list and try again."
      );

    } finally {
      lock.current = false;

      setBusy(false);
    }
  }

  // ========================================
  // Render
  // ========================================

  return (
    <dialog
      ref={modal}
      aria-labelledby={label}
      onCancel={(event) => {
        event.preventDefault();

        if (!lock.current) {
          close();
        }
      }}
      className="
        fixed inset-0 m-auto
        max-h-[90dvh]
        w-[min(28rem,92vw)]
        space-y-4 overflow-auto
        rounded-2xl
        bg-white p-5
        text-slate-900
        shadow-xl
        backdrop:bg-black/50
        dark:bg-[#19223b]
        dark:text-white
      "
    >
      {/* Delete icon */}

      <div
        className="
          flex size-12
          items-center justify-center
          rounded-2xl
          bg-rose-100 text-rose-600
          dark:bg-rose-950
          dark:text-rose-300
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
          className="size-6"
        >
          <path d="M3 6h18" />

          <path d="M9 6V4h6v2" />

          <path d="M5 6l1 14h12l1-14" />

          <path d="M10 10v6" />

          <path d="M14 10v6" />
        </svg>
      </div>

      {/* Title */}

      <h2
        id={label}
        className="
          text-lg font-bold
        "
      >
        Remove from this folder?
      </h2>

      {/* Material information */}

      <div
        className="
          wrap-anywhere rounded-xl
          bg-slate-100 p-3
          dark:bg-slate-800
        "
      >
        <p className="font-semibold">
          {item.title}
        </p>

        <p className="mt-1 text-sm">
          {course} / {folder}
        </p>

        <p
          className="
            mt-1 text-sm capitalize
          "
        >
          {item.status}
        </p>
      </div>

      {/* Safety information */}

      <p
        className="
          text-sm text-slate-600
          dark:text-slate-300
        "
      >
        The Drive PDF will be kept.
        If other folders depend on this
        original, removal will be blocked.
      </p>

      {/* Published material warning */}

      {item.status === "published" && (
        <p
          className="
            rounded-xl
            bg-amber-50 p-3
            text-sm text-amber-800
            dark:bg-amber-950
            dark:text-amber-200
          "
        >
          This material is currently
          published. Removing it will
          also change its status to draft.
        </p>
      )}

      {/* Error message */}

      {error && (
        <p
          role="alert"
          className="
            wrap-anywhere rounded-xl
            bg-rose-50 p-3
            text-sm text-rose-700
            dark:bg-rose-950
            dark:text-rose-200
          "
        >
          {error}
        </p>
      )}

      {/* Actions */}

      <div
        className="
          flex flex-wrap
          justify-end gap-2
        "
      >
        <button
          type="button"
          disabled={busy}
          onClick={close}
          className="
            min-h-11 rounded-xl
            border px-4
            text-sm font-semibold
            disabled:opacity-50
          "
        >
          Cancel
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={remove}
          className="
            min-h-11 rounded-xl
            bg-rose-700 px-4
            text-sm font-semibold
            text-white
            hover:bg-rose-800
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          {busy
            ? "Removing..."
            : "Remove"}
        </button>
      </div>
    </dialog>
  );
}
