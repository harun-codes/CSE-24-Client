"use client";

import {
  useSyncExternalStore,
} from "react";

import {
  Clock3,
} from "lucide-react";

// ==========================================
// Shared Countdown Timer
// ==========================================

const listeners =
  new Set<() => void>();

let timer: number | undefined;

let now = 0;

const hour = 3600000;

// ==========================================
// Update Current Time
// ==========================================

function tick() {
  now = Date.now();

  listeners.forEach((fn) => {
    fn();
  });
}

// ==========================================
// Shared Timer Subscription
// ==========================================

function subscribe(
  fn: () => void,
) {
  listeners.add(fn);

  if (listeners.size === 1) {
    tick();

    timer = window.setInterval(
      tick,
      1000,
    );

    window.addEventListener(
      "focus",
      tick,
    );
  }

  return () => {
    listeners.delete(fn);

    if (!listeners.size) {
      window.clearInterval(timer);

      window.removeEventListener(
        "focus",
        tick,
      );
    }
  };
}

// ==========================================
// Countdown Calculation
// ==========================================

export function remaining(
  ms: number,
) {
  if (ms <= 0) {
    return "Deadline passed";
  }

  const seconds = Math.ceil(
    ms / 1000,
  );

  const days = Math.floor(
    seconds / 86400,
  );

  const pad = (value: number) =>
    String(value).padStart(2, "0");

  const clock = [
    Math.floor(seconds / 3600) % 24,

    Math.floor(seconds / 60) % 60,

    seconds % 60,
  ]
    .map(pad)
    .join(":");

  const status =
    ms <= 24 * hour
      ? "Due soon"
      : "Upcoming";

  return `${status} · ${days}d ${clock}`;
}

// ==========================================
// Assignment Countdown Component
// ==========================================

export default function AssignmentCountdown({
  due,
}: {
  due: string;
}) {
  const current =
    useSyncExternalStore(
      subscribe,

      () => now,

      () => 0,
    );

  const end = Date.parse(due);

  if (
    !current ||
    !Number.isFinite(end)
  ) {
    return null;
  }

  const ms = end - current;

  // ========================================
  // Automatic Status Colours
  // ========================================

  const color =
    ms <= 0
      ? (
          "bg-red-100 text-red-800 " +
          "dark:bg-red-950 dark:text-red-200"
        )
      : ms <= 24 * hour
        ? (
            "bg-amber-100 text-amber-800 " +
            "dark:bg-amber-950 dark:text-amber-200"
          )
        : (
            "bg-emerald-100 text-emerald-800 " +
            "dark:bg-emerald-950 dark:text-emerald-200"
          );

  // ========================================
  // Countdown UI
  // ========================================

  return (
    <span
      role="timer"
      className={
        "my-2 inline-flex " +
        "items-center gap-2 " +
        "rounded-lg px-3 py-1.5 " +
        "text-sm font-semibold " +
        "tabular-nums " +
        color
      }
    >
      <Clock3 size={16} />

      {remaining(ms)}
    </span>
  );
}