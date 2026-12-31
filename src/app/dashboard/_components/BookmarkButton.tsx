"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  Bookmark,
  LoaderCircle,
} from "lucide-react";

import { api } from "@/lib/auth-api";

import type { Hit } from "./GlobalSearch";

// ==========================================
// TYPES
// ==========================================

type Kind = Exclude<
  Hit["kind"],
  "course"
>;

type Store = {
  keys?: Set<string>;

  failed: boolean;

  retry: () => void;

  busy: string;

  save: (
    kind: Kind,
    id: string,
    value: boolean,
  ) => Promise<boolean>;
};

const Context =
  createContext<Store | null>(null);

const root = "/study/discovery/";

// ==========================================
// BOOKMARK PROVIDER
// ==========================================

// ==========================================
// BATCH 20.2 — DASHBOARD BOOKMARK COUNT
// ==========================================

export function useBookmarkCount() {
  const store = useContext(Context);

  return store?.failed
    ? undefined
    : store?.keys?.size;
}

export function BookmarkProvider({
  admin,
  children,
}: {
  admin: boolean;
  children: ReactNode;
}) {
  const [keys, setKeys] =
    useState<Set<string>>();

  const [failed, fail] =
    useState(false);

  const [attempt, reload] =
    useState(0);

  const [busy, setBusy] =
    useState("");

  const lock = useRef(false);

  const revision = useRef(0);

  // ========================================
  // LOAD BOOKMARK STATUS
  // ========================================

  useEffect(() => {
    if (admin) return;

    let live = true;

    async function load() {
      if (lock.current) return;

      const current =
        ++revision.current;

      try {
        const result = await api<{
          keys: string[];
        }>(
          root + "bookmark-keys",
          undefined,
          true,
        );

        if (
          live &&
          current === revision.current
        ) {
          setKeys(
            new Set(result.keys),
          );

          fail(false);
        }
      } catch {
        if (
          live &&
          current === revision.current
        ) {
          fail(true);
        }
      }
    }

    void load();

    window.addEventListener(
      "focus",
      load,
    );

    return () => {
      live = false;

      window.removeEventListener(
        "focus",
        load,
      );
    };
  }, [admin, attempt]);

  // ========================================
  // ADD OR REMOVE BOOKMARK
  // ========================================

  async function save(
    kind: Kind,
    id: string,
    saved: boolean,
  ) {
    if (
      lock.current ||
      admin
    ) {
      return false;
    }

    lock.current = true;

    revision.current++;

    const key = kind + ":" + id;

    setBusy(key);

    try {
      await api(
        root + "bookmarks",

        {
          kind,
          id,
          saved,
        },

        true,

        "PATCH",
      );

      setKeys((old) => {
        if (!old) return old;

        const next = new Set(old);

        if (saved) {
          next.add(key);
        } else {
          next.delete(key);
        }

        return next;
      });

      return true;
    } finally {
      lock.current = false;

      setBusy("");

      reload((n) => n + 1);
    }
  }

  return (
    <Context.Provider
      value={
        admin
          ? null
          : {
              keys,
              failed,
              busy,
              save,

              retry: () =>
                reload((n) => n + 1),
            }
      }
    >
      {children}
    </Context.Provider>
  );
}

// ==========================================
// BOOKMARK BUTTON
// ==========================================

export default function BookmarkButton({
  kind,
  id,
  title,
  removed,
}: {
  kind: Kind;

  id: string;

  title: string;

  removed?: () => void;
}) {
  const store =
    useContext(Context);

  const [error, fail] =
    useState(false);

  if (!store) return null;

  const key = kind + ":" + id;

  const saved =
    !!removed ||
    !!store.keys?.has(key);

  const label = saved
    ? "Remove bookmark"
    : "Bookmark";

  const retry =
    !removed &&
    !store.keys &&
    store.failed;

  const waiting =
    store.busy === key ||
    (
      !removed &&
      !store.keys &&
      !retry
    );

  return (
    <span
      className="
        inline-flex flex-wrap
        items-center gap-2
      "
    >
      <button
        type="button"
        aria-pressed={saved}
        aria-label={
          (
            retry
              ? "Retry bookmarks"
              : label
          ) +
          " · " +
          title
        }
        title={
          retry
            ? "Retry bookmarks"
            : label
        }
        disabled={
          !!store.busy ||
          waiting
        }
        className="
          inline-flex min-h-10
          items-center justify-center
          gap-2 rounded-xl
          border border-slate-200
          px-3 text-sm font-semibold
          text-slate-600
          transition-colors
          hover:bg-indigo-50
          disabled:opacity-60
          aria-pressed:border-indigo-300
          aria-pressed:text-indigo-600
          dark:border-slate-600
          dark:text-slate-200
          dark:hover:bg-slate-800
          dark:aria-pressed:text-indigo-300
        "
        onClick={async () => {
          if (retry) {
            return store.retry();
          }

          fail(false);

          try {
            const success =
              await store.save(
                kind,
                id,
                !saved,
              );

            if (success) {
              removed?.();
            }
          } catch {
            fail(true);
          }
        }}
      >
        {waiting ? (
          <LoaderCircle
            className="animate-spin"
            size={17}
          />
        ) : (
          <Bookmark
            size={17}
            fill={
              saved
                ? "currentColor"
                : "none"
            }
          />
        )}

        {retry
          ? "Retry"
          : removed
            ? "Remove"
            : saved
              ? "Saved"
              : "Save"}
      </button>

      {error && (
        <small
          role="alert"
          className="text-rose-500"
        >
          Update failed. Try again.
        </small>
      )}
    </span>
  );
}