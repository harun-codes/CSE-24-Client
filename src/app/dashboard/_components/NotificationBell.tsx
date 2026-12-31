"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Bell,
} from "lucide-react";

import {
  io,
} from "socket.io-client";

import {
  api,
} from "@/lib/auth-api";

import LinkedNotice from "./LinkedNotice";

// ======================================================
// CONSTANTS
// ======================================================

const root =
  "/study/notices/notifications";

const changed = "sm:inbox";

const reload = "sm:sync";

const btn =
  "rounded-xl px-3 py-2 " +
  "text-sm font-semibold " +
  "hover:bg-indigo-50 " +
  "disabled:opacity-40 " +
  "dark:hover:bg-slate-700";

// ======================================================
// TYPES
// ======================================================

type Item = {
  _id: string;

  noticeId: string;

  version: number;

  title: string;

  category: string;

  priority: string;

  publishedAt: string;

  readAt: string | null;
};

type List = {
  rows: Item[];

  more: boolean;

  unread: number;
};

// ======================================================
// NOTIFICATION BELL COMPONENT
// ======================================================

export default function NotificationBell({
  viewAll,
}: {
  viewAll: () => void;
}) {
  const box =
    useRef<HTMLDivElement>(null);

  const button =
    useRef<HTMLButtonElement>(null);

  const [open, show] =
    useState(false);

  const [count, set] =
    useState<number>();

  const [link, select] =
    useState("");

  // ====================================================
  // SOCKET CONNECTION AND SYNC
  // ====================================================

  useEffect(() => {
    let active = true;

    let running = false;

    let pending = false;

    // ==================================================
    // SYNC NOTIFICATIONS
    // ==================================================

    async function sync() {
      if (!active) return;

      if (running) {
        pending = true;

        return;
      }

      running = true;

      try {
        const data = await api<{
          unread: number;
        }>(
          root + "/sync",
          {},
          true,
          "POST",
        );

        if (active) {
          set(data.unread);
        }
      } catch {
        if (active) {
          set(undefined);
        }
      } finally {
        if (active) {
          window.dispatchEvent(
            new Event(changed),
          );
        }

        running = false;

        if (pending && active) {
          pending = false;

          void sync();
        }
      }
    }

    // ==================================================
    // SOCKET.IO CLIENT
    // ==================================================

    const socket = io(
      process.env.NEXT_PUBLIC_SOCKET_URL ||
        window.location.origin,
      {
        autoConnect: false,

        transports: [
          "websocket",
        ],

        auth: (done) => {
          api<{
            ticket: string;
          }>(
            root + "/ticket",
            {},
            true,
            "POST",
          )
            .then((data) => {
              if (active) {
                done(data);
              }
            })
            .catch(() => {
              if (active) {
                done({});
              }
            });
        },
      },
    );

    // ==================================================
    // NOTICE DEEP LINKING
    // ==================================================

    function hash() {
      const match =
        window.location.hash.match(
          /^#notice\/([a-f0-9]{24}\/\d+)$/i,
        );

      select(match?.[1] ?? "");

      show(false);
    }

    hash();

    // ==================================================
    // REAL-TIME LISTENER
    // ==================================================

    socket.on(
      "notifications:refresh",
      sync,
    );

    socket.connect();

    void sync();

    // ==================================================
    // FALLBACK AUTO REFRESH
    // ==================================================

    const timer = window.setInterval(
      () => {
        if (!socket.active) {
          socket.connect();
        }

        if (!document.hidden) {
          void sync();
        }
      },
      30000,
    );

    // ==================================================
    // WINDOW EVENTS
    // ==================================================

    window.addEventListener(
      "hashchange",
      hash,
    );

    window.addEventListener(
      "focus",
      sync,
    );

    window.addEventListener(
      reload,
      sync,
    );

    // ==================================================
    // CLEANUP
    // ==================================================

    return () => {
      active = false;

      window.clearInterval(timer);

      window.removeEventListener(
        "hashchange",
        hash,
      );

      window.removeEventListener(
        "focus",
        sync,
      );

      window.removeEventListener(
        reload,
        sync,
      );

      socket.off(
        "notifications:refresh",
        sync,
      );

      socket.disconnect();
    };
  }, []);

  // ====================================================
  // OUTSIDE CLICK AND ESCAPE
  // ====================================================

  useEffect(() => {
    if (!open) return;

    function outside(event: Event) {
      if (
        !box.current?.contains(
          event.target as Node,
        )
      ) {
        show(false);
      }
    }

    function key(event: KeyboardEvent) {
      if (event.key === "Escape") {
        show(false);

        button.current?.focus();
      }
    }

    document.addEventListener(
      "pointerdown",
      outside,
    );

    document.addEventListener(
      "focusin",
      outside,
    );

    document.addEventListener(
      "keydown",
      key,
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        outside,
      );

      document.removeEventListener(
        "focusin",
        outside,
      );

      document.removeEventListener(
        "keydown",
        key,
      );
    };
  }, [open]);

  // ====================================================
  // NOTIFICATION BELL UI
  // ====================================================

  return (
    <>
      <div
        ref={box}
        className="relative shrink-0"
      >
        {/* BELL BUTTON */}

        <button
          type="button"
          ref={button}
          aria-expanded={open}
          aria-label={
            `Notifications, ${
              count ?? "unknown"
            } unread`
          }
          className="
            relative grid size-11
            place-items-center
            rounded-xl
            hover:bg-indigo-50
            dark:hover:bg-slate-700
          "
          onClick={() =>
            show(!open)
          }
        >
          <Bell size={22} />

          {/* UNREAD BADGE */}

          {!!count && (
            <span
              className="
                absolute right-0 top-0
                rounded-full
                bg-red-600
                px-1.5 text-xs
                font-bold text-white
              "
            >
              {count > 99
                ? "99+"
                : count}
            </span>
          )}
        </button>

        {/* NOTIFICATION DROPDOWN */}

        {open && (
          <div
            className="
              fixed inset-x-3
              top-16 z-50
              max-h-[75dvh]
              overflow-auto
              rounded-2xl
              border border-slate-200
              bg-white p-4
              text-slate-900
              shadow-2xl

              sm:absolute
              sm:inset-x-auto
              sm:-right-12
              sm:top-full
              sm:mt-2
              sm:w-96

              dark:border-slate-700
              dark:bg-[#19223b]
              dark:text-white
            "
          >
            {/* LATEST FIVE NOTIFICATIONS */}

            <NotificationList compact />

            {/* VIEW ALL BUTTON */}

            <button
              type="button"
              className={
                btn +
                " mt-2 w-full" +
                " text-indigo-600" +
                " dark:text-indigo-300"
              }
              onClick={() => {
                show(false);

                viewAll();
              }}
            >
              View all notifications →
            </button>
          </div>
        )}
      </div>

      {/* DIRECT NOTICE PREVIEW */}

      {link && (
        <LinkedNotice
          key={link}
          link={link}
          close={() => {
            window.history.replaceState(
              window.history.state,
              "",
              window.location.pathname +
                window.location.search,
            );

            select("");
          }}
        />
      )}
    </>
  );
}

// ======================================================
// NOTIFICATION LIST COMPONENT
// ======================================================

export function NotificationList({
  compact = false,
}: {
  compact?: boolean;
}) {
  const [state, filter] =
    useState("all");

  const [page, go] =
    useState(1);

  const [tick, bump] =
    useState(0);

  const [list, set] =
    useState<List>();

  const [error, say] =
    useState("");

  const [busy, lock] =
    useState(false);

  // ====================================================
  // LISTEN FOR NOTIFICATION UPDATES
  // ====================================================

  useEffect(() => {
    const update = () => {
      bump((value) => value + 1);
    };

    window.addEventListener(
      changed,
      update,
    );

    return () => {
      window.removeEventListener(
        changed,
        update,
      );
    };
  }, []);

  // ====================================================
  // FETCH NOTIFICATION LIST
  // ====================================================

  useEffect(() => {
    let active = true;

    api<List>(
      root +
        "?state=" +
        state +
        "&page=" +
        page,
      undefined,
      true,
    )
      .then((data) => {
        if (!active) return;

        if (
          page > 1 &&
          !data.rows.length
        ) {
          go(page - 1);

          return;
        }

        set(data);

        say("");
      })
      .catch(() => {
        if (active) {
          set(undefined);

          say(
            "Cannot load notifications.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, [
    state,
    page,
    tick,
  ]);

  // ====================================================
  // MARK ONE OR ALL AS READ
  // ====================================================

  async function mark(id?: string) {
    if (busy) return;

    lock(true);

    try {
      await api(
        root + "/read",

        id
          ? {
              id,
            }
          : {
              all: true,
            },

        true,

        "POST",
      );

      window.dispatchEvent(
        new Event(reload),
      );
    } catch {
      say(
        "Could not mark as read.",
      );
    } finally {
      lock(false);
    }
  }

  // ====================================================
  // DROPDOWN AND FULL PAGE LIMIT
  // ====================================================

  const rows = compact
    ? list?.rows.slice(0, 5)
    : list?.rows;

  // ====================================================
  // LIST UI
  // ====================================================

  return (
    <section
      className="
        space-y-3
        text-slate-900
        dark:text-white
      "
    >
      {/* NOTIFICATION HEADER */}

      <div
        className="
          flex flex-wrap
          items-center
          justify-between gap-2
        "
      >
        <h2 className="text-lg font-bold">
          Notifications ·{" "}
          {list?.unread ?? "…"} unread
        </h2>

        <button
          type="button"
          className={btn}
          disabled={
            !list?.unread ||
            busy
          }
          onClick={() =>
            void mark()
          }
        >
          Mark all as read
        </button>
      </div>

      {/* FILTERS */}

      {!compact && (
        <div className="flex gap-2">
          {[
            "all",
            "unread",
            "read",
          ].map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={
                state === value
              }
              className={
                btn +
                " capitalize" +
                " aria-pressed:bg-indigo-600" +
                " aria-pressed:text-white"
              }
              onClick={() => {
                if (state !== value) {
                  set(undefined);

                  filter(value);

                  go(1);
                }
              }}
            >
              {value}
            </button>
          ))}
        </div>
      )}

      {/* ERROR */}

      {error && (
        <p role="alert">
          {error}{" "}

          <button
            type="button"
            className={btn}
            onClick={() =>
              window.dispatchEvent(
                new Event(reload),
              )
            }
          >
            Retry
          </button>
        </p>
      )}

      {/* LOADING */}

      {!list && !error && (
        <p>
          Loading…
        </p>
      )}

      {/* EMPTY STATE */}

      {rows?.length === 0 && (
        <p
          className="
            py-6 text-center
          "
        >
          No notifications here.
        </p>
      )}

      {/* NOTIFICATION CARDS */}

      {rows?.map((row) => (
        <article
          key={row._id}
          className={
            "rounded-xl border p-3 " +
            (
              row.readAt
                ? "border-slate-200 dark:border-slate-700"
                : "border-indigo-300 bg-indigo-50 dark:border-indigo-500 dark:bg-indigo-950/60"
            )
          }
        >
          {/* CATEGORY AND STATUS */}

          <div
            className="
              flex flex-wrap
              items-center gap-2
              text-xs font-semibold
            "
          >
            {!row.readAt && (
              <span
                className="
                  size-2 rounded-full
                  bg-indigo-500
                "
              />
            )}

            {row.category}

            {row.priority !== "Normal" && (
              <span
                className="
                  rounded
                  bg-rose-100
                  px-2 py-1
                  text-rose-800
                "
              >
                {row.priority}
              </span>
            )}

            <span className="ml-auto">
              {row.readAt
                ? "Read"
                : "Unread"}
            </span>
          </div>

          {/* TITLE AND DEEP LINK */}

          <a
            className="
              my-2 block
              break-words
              font-semibold
              hover:underline
            "
            href={
              `#notice/${row.noticeId}/${row.version}`
            }
            onClick={(event) => {
              if (
                !event.ctrlKey &&
                !event.metaKey &&
                !event.shiftKey &&
                !row.readAt
              ) {
                void mark(row._id);
              }
            }}
          >
            {row.title}
          </a>

          {/* DATE AND ACTION */}

          <div
            className="
              flex flex-wrap
              items-center
              justify-between
              text-xs
            "
          >
            <time
              dateTime={row.publishedAt}
            >
              {new Date(
                row.publishedAt,
              ).toLocaleString(
                "en-GB",
                {
                  timeZone:
                    "Asia/Dhaka",

                  dateStyle:
                    "medium",

                  timeStyle:
                    "short",
                },
              )}{" "}
              Dhaka
            </time>

            {!row.readAt && (
              <button
                type="button"
                className={btn}
                disabled={busy}
                onClick={() =>
                  void mark(row._id)
                }
              >
                Mark as read
              </button>
            )}
          </div>
        </article>
      ))}

      {/* PAGINATION */}

      {!compact && (
        <div
          className="
            flex items-center
            justify-between
          "
        >
          <button
            type="button"
            className={btn}
            disabled={
              page === 1 ||
              !list
            }
            onClick={() => {
              set(undefined);

              go(page - 1);
            }}
          >
            Previous
          </button>

          <span>
            Page {page}
          </span>

          <button
            type="button"
            className={btn}
            disabled={!list?.more}
            onClick={() => {
              set(undefined);

              go(page + 1);
            }}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}