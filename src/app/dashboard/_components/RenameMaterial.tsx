"use client";

import {
  useEffect,
  useRef,
  useState,
  useId,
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
  };

  close: () => void;

  saved: (title: string) => void;
};

// ==========================================
// Rename Material Modal
// ==========================================

export default function RenameMaterial({
  item,
  close,
  saved,
}: Props) {
  // ========================================
  // References
  // ========================================

  const dialog =
    useRef<HTMLDialogElement>(null);

  const input =
    useRef<HTMLInputElement>(null);

  const saving = useRef(false);

  const id = useId();

  // ========================================
  // State
  // ========================================

  const [value, setValue] =
    useState(item.title);

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");

  // ========================================
  // Normalize title
  // ========================================

  const title = value
    .trim()
    .replace(/\.pdf$/i, "")
    .trim();

  const count = [...title].length;

  // ========================================
  // Validation
  // ========================================

  const invalid =
    !title ||

    count > 180 ||

    /[\/\\\x00-\x1f\x7f]/u.test(
      title
    );

  // ========================================
  // Open modal
  // ========================================

  useEffect(() => {
    const current = dialog.current!;

    current.showModal();

    input.current?.select();

    return () => {
      current.close();
    };
  }, []);

  // ========================================
  // Rename request
  // ========================================

  async function save() {
    if (
      saving.current ||
      invalid ||
      title === item.title
    ) {
      return;
    }

    saving.current = true;

    setBusy(true);

    setError("");

    try {
      const result = await api<{
        id: string;
        title: string;
      }>(
        "/admin/materials/" +
          encodeURIComponent(
            item._id
          ) +
          "/title",

        {
          title: value,

          previous: item.title,
        },

        true,

        "PATCH"
      );

      if (
        result.id !== item._id ||
        result.title !== title
      ) {
        throw Error(
          "Refresh materials."
        );
      }

      saved(result.title);

      close();

    } catch (error) {
      setError(
        error instanceof Error &&
        !error.message.startsWith(
          "Request failed"
        )
          ? error.message
          : "Could not rename. Refresh the list and check the current title."
      );

    } finally {
      saving.current = false;

      setBusy(false);
    }
  }

  // ========================================
  // Render
  // ========================================

  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();

        if (!saving.current) {
          close();
        }
      }}
      className="
        fixed inset-0 m-auto
        max-h-[90dvh]
        w-[min(28rem,92vw)]
        overflow-auto
        rounded-2xl
        bg-white p-5
        text-slate-900
        shadow-xl
        backdrop:bg-black/50
        dark:bg-[#19223b]
        dark:text-white
      "
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();

          void save();
        }}
      >
        {/* Header */}

        <h2
          id={id}
          className="
            text-lg font-bold
          "
        >
          Rename material
        </h2>

        <p
          className="
            text-sm text-slate-600
            dark:text-slate-300
          "
        >
          Only the title in this folder
          will change.
        </p>

        {/* Title input */}

        <label
          className="
            block text-sm font-semibold
          "
        >
          Material title

          <input
            ref={input}
            value={value}
            disabled={busy}
            autoComplete="off"

            onChange={(event) => {
              setValue(
                event.target.value
              );

              setError("");
            }}

            className="
              mt-2 block w-full
              rounded-xl border
              border-slate-300
              bg-transparent p-3
              text-base font-normal
              focus:ring-2
              focus:ring-indigo-500
              dark:border-slate-600
            "
          />
        </label>

        {/* Character count */}

        <p
          className="
            text-right text-xs
          "
        >
          {count} / 180
        </p>

        {/* Validation error */}

        {invalid && (
          <p
            role="alert"
            className="
              text-sm text-rose-600
              dark:text-rose-300
            "
          >
            Use 1 to 180 characters without
            slashes or control characters.
          </p>
        )}

        {/* API error */}

        {error && (
          <p
            role="alert"
            className="
              text-sm text-rose-600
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
            type="submit"
            disabled={
              busy ||
              invalid ||
              title === item.title
            }

            className="
              min-h-11 rounded-xl
              bg-indigo-600 px-4
              text-sm font-semibold
              text-white
              hover:bg-indigo-700
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            {busy
              ? "Saving..."
              : "Save changes"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
