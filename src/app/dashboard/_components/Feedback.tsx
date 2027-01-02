
"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  AlertCircle,
  CheckCircle2,
  Inbox,
  LoaderCircle,
  X,
} from "lucide-react";

const panel =
  "rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-[#19223b]";

const btn =
  "inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold motion-safe:transition motion-safe:active:scale-95";

// ==========================================
// Skeleton Loading Component
// ==========================================

export function Loading({
  label,
}: {
  label: string;
}) {
  return (
    <div
      role="status"
      className={
        panel + " w-full space-y-4"
      }
    >
      <p className="flex items-center gap-2 text-sm font-semibold">
        <LoaderCircle
          className="motion-safe:animate-spin"
          size={18}
        />

        {label}
      </p>

      <div
        aria-hidden="true"
        className="grid grid-cols-2 gap-3 motion-safe:animate-pulse"
      >
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-14 rounded-xl bg-slate-100 dark:bg-slate-700"
          />
        ))}
      </div>
    </div>
  );
}

// ==========================================
// Error Component
// ==========================================

export function Failure({
  message,
  retry,
}: {
  message: string;
  retry: () => void;
}) {
  return (
    <div
      role="alert"
      className={
        panel +
        " flex flex-wrap items-center gap-3 text-left"
      }
    >
      <AlertCircle
        className="shrink-0 text-rose-500"
        size={22}
      />

      <p className="min-w-0 flex-1 text-sm wrap-anywhere">
        {message}
      </p>

      <button
        type="button"
        className={
          btn +
          " bg-indigo-600 text-white hover:bg-indigo-700"
        }
        onClick={retry}
      >
        Retry
      </button>
    </div>
  );
}

// ==========================================
// Empty State Component
// ==========================================

export function Empty({
  text,
  reset,
}: {
  text: string;
  reset?: () => void;
}) {
  return (
    <div
      className={
        panel +
        " text-center wrap-anywhere motion-safe:animate-intro"
      }
    >
      <Inbox className="mx-auto mb-3 text-indigo-500" />

      <p
        role="status"
        className="text-sm"
      >
        {text}
      </p>

      {reset && (
        <button
          type="button"
          className={
            btn +
            " mt-2 bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200"
          }
          onClick={reset}
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

// ==========================================
// Success and Error Notification
// ==========================================

export function Notice({
  text,
  success = false,
}: {
  text: string;
  success?: boolean;
}) {
  const [hidden, hide] =
    useState(false);

  useEffect(() => {
    hide(false);

    if (!text || !success) {
      return;
    }

    const timer = setTimeout(
      () => hide(true),
      6500
    );

    return () =>
      clearTimeout(timer);
  }, [text, success]);

  if (!text || hidden) {
    return null;
  }

  const Icon = success
    ? CheckCircle2
    : AlertCircle;

  return (
    <div
      role={
        success
          ? "status"
          : "alert"
      }
      className={
        "flex items-center gap-2 rounded-xl px-3 text-sm motion-safe:animate-intro " +
        (
          success
            ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
            : "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200"
        )
      }
    >
      <Icon
        size={18}
        className="shrink-0"
      />

      <span className="min-w-0 flex-1 wrap-anywhere">
        {text}
      </span>

      <button
        type="button"
        aria-label="Dismiss message"
        onClick={() => hide(true)}
        className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10"
      >
        <X size={16} />
      </button>
    </div>
  );
}

// ==========================================
// Loading Button
// ==========================================

export function Busy({
  busy,
  label,
}: {
  busy: boolean;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      {busy && (
        <LoaderCircle
          size={16}
          className="motion-safe:animate-spin"
        />
      )}

      {busy
        ? "Please wait…"
        : label}
    </span>
  );
}
