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

  saved: (status: string) => void;
};

// ==========================================
// Confirmation Dialog
// ==========================================

export default function StatusDialog({
  item,
  course,
  folder,
  close,
  saved,
}: Props) {
  const modal =
    useRef<HTMLDialogElement>(null);

  const lock = useRef(false);

  const id = useId();

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");

  // ========================================
  // Current action
  // ========================================

  const publish =
    item.status === "draft";

  const action = publish
    ? "Publish"
    : "Unpublish";

  const status = publish
    ? "published"
    : "draft";

  // ========================================
  // Open dialog
  // ========================================

  useEffect(() => {
    const dialog = modal.current!;

    dialog.showModal();

    return () => {
      dialog.close();
    };
  }, []);

  // ========================================
  // Change material status
  // ========================================

  async function save() {
    if (lock.current) {
      return;
    }

    lock.current = true;

    setBusy(true);

    setError("");

    try {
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

      const response = await fetch(
        base +
          "/admin/materials/" +
          encodeURIComponent(
            item._id
          ) +
          "/status",

        {
          method: "PATCH",

          credentials: "include",

          cache: "no-store",

          signal:
            AbortSignal.timeout(
              60000
            ),

          headers: {
            Authorization:
              "Bearer " + token,

            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            title: item.title,

            status,

            previous: item.status,
          }),
        }
      );

      const data = await response
        .json()
        .catch(() => null);

      if (!response.ok) {
        throw Error(
          data?.error ||
            "Could not update status."
        );
      }

      if (
        data?.id !== item._id ||
        data.status !== status
      ) {
        throw Error(
          "Refresh the material list."
        );
      }

      saved(status);

      close();

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Check the connection and refresh."
      );

    } finally {
      lock.current = false;

      setBusy(false);
    }
  }

  // ========================================
  // UI
  // ========================================

  return (
    <dialog
      ref={modal}
      aria-labelledby={id}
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
      {/* Header */}

      <h2
        id={id}
        className="text-lg font-bold"
      >
        {action} material?
      </h2>

      {/* Material details */}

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
      </div>

      {/* Confirmation message */}

      <p className="text-sm">
        {publish
          ? "Mark this PDF as published in this folder?"
          : "Move this material back to draft in this folder?"}
      </p>

      {/* Error */}

      {error && (
        <p
          role="alert"
          className="
            wrap-anywhere text-sm
            text-rose-600
            dark:text-rose-300
          "
        >
          {error}
        </p>
      )}

      {/* Buttons */}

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
          onClick={save}
          className="
            min-h-11 rounded-xl
            bg-indigo-600 px-4
            text-sm font-semibold
            text-white
            hover:bg-indigo-700
            disabled:opacity-50
          "
        >
          {busy
            ? publish
              ? "Verifying PDF..."
              : "Saving..."
            : action}
        </button>
      </div>
    </dialog>
  );
}
