"use client";

import { confirmStudy } from "@/lib/confirm-study";
import {
  useEffect,
  useState,
} from "react";

import {
  Megaphone,
  Pencil,
  Trash2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  FileText,
  X,
  Pin,
  Users,
  Paperclip,
  Clock3,
} from "lucide-react";

import { api } from "@/lib/auth-api";

import NoticeForm, {
  btn,
  card,
  empty,
  type Attachment,
  type Choices,
  type Draft,
} from "./NoticeForm";

// ==========================================
// TYPES
// ==========================================

type Row = Pick<
  Draft,
  "title" | "category" | "body"
> & {
  _id: string;

  version: number;

  updatedAt: string;

  audience?: string;

  priority?: string;

  pinned?: boolean | null;

  fileCount?: number;
};

type List = Choices & {
  rows: Row[];

  more: boolean;
};

// ==========================================
// CONFIGURATION
// ==========================================

const root = "/admin/notices";

const muted =
  "text-sm text-slate-500 " +
  "dark:text-slate-400";

// ==========================================
// PRIORITY BADGE COLORS
// ==========================================

function priorityStyle(
  priority?: string
) {
  if (priority === "Urgent") {
    return (
      "bg-red-100 text-red-700 " +
      "dark:bg-red-950 dark:text-red-300"
    );
  }

  if (priority === "Important") {
    return (
      "bg-orange-100 text-orange-700 " +
      "dark:bg-orange-950 dark:text-orange-300"
    );
  }

  return (
    "bg-slate-100 text-slate-700 " +
    "dark:bg-slate-800 dark:text-slate-300"
  );
}

// ==========================================
// MANAGE NOTICES
// ==========================================

export default function ManageNotices() {
  // NOTICE DATA

  const [data, setData] =
    useState<List>();

  // PAGINATION

  const [page, go] =
    useState(1);

  // REFRESH

  const [tick, refresh] =
    useState(0);

  // SELECTED NOTICE

  const [selected, pick] =
    useState<Row | null>(null);

  // FORM

  const [form, set] =
    useState<Draft>(empty);

  // LOADING

  const [busy, lock] =
    useState(false);

  const [loading, load] =
    useState(true);

  const [failed, fail] =
    useState(false);

  // FEEDBACK

  const [message, say] =
    useState("");

  const [success, markSuccess] =
    useState(false);

  const blocked =
    busy || loading || failed;

  const dirty =
    selected !== null ||
    form !== empty;

  // ========================================
  // LOAD NOTICE DATA
  // ========================================

  useEffect(() => {
    let live = true;

    load(true);

    fail(false);

    void api<List>(
      root + "?page=" + page,

      undefined,

      true
    )
      .then((result) => {
        if (!live) return;

        if (
          !Array.isArray(result.rows) ||
          !Array.isArray(result.options) ||
          !Array.isArray(result.categories) ||
          !Array.isArray(result.priorities)
        ) {
          throw Error(
            "Invalid notice response."
          );
        }

        if (
          !result.rows.length &&
          page > 1
        ) {
          go(page - 1);

          return;
        }

        setData(result);
      })

      .catch(() => {
        if (live) {
          fail(true);
        }
      })

      .finally(() => {
        if (live) {
          load(false);
        }
      });

    return () => {
      live = false;
    };
  }, [page, tick]);

  // ========================================
  // RESET NOTICE FORM
  // ========================================

  function reset() {
    set(empty);

    pick(null);

    say("");

    markSuccess(false);
  }

  // ========================================
  // EDIT NOTICE
  // ========================================

  async function edit(row: Row) {
    if (blocked) return;

    if (
      dirty &&
      !await confirmStudy(
        "Discard unsaved changes?"
      )
    ) {
      return;
    }

    lock(true);

    say("");

    markSuccess(false);

    try {
      // LOAD ATTACHMENTS ON DEMAND

      const files =
        await api<Attachment[]>(
          root +
            "/" +
            row._id +
            "/files?version=" +
            row.version,

          undefined,

          true
        );

      if (
        !Array.isArray(files) ||
        files.length !==
          (row.fileCount ?? 0)
      ) {
        throw Error(
          "Attachment data unavailable."
        );
      }

      pick(row);

      // SUPPORT PREVIOUS DRAFT NOTICES

      set({
        title: row.title,

        body: row.body,

        category: row.category,

        audience:
          row.audience ?? "",

        priority:
          row.priority ?? "Normal",

        pinned: !!row.pinned,

        files,
      });

      requestAnimationFrame(() => {
        const input =
          document.getElementById(
            "notice-title"
          );

        input?.focus();

        input?.scrollIntoView({
          block: "center",
        });
      });
    } catch {
      say(
        "Could not load draft. Refresh and try again."
      );
    } finally {
      lock(false);
    }
  }

  // ========================================
  // CREATE, UPDATE AND DELETE
  // ========================================

  async function write(remove?: Row) {
    if (blocked) return;

    if (
      remove &&
      (
        dirty ||
        !await confirmStudy(
          'Delete "' +
            remove.title +
            '"?'
        )
      )
    ) {
      return;
    }

    lock(true);

    say("");

    markSuccess(false);

    try {
      // DELETE NOTICE

      if (remove) {
        await api(
          root +
            "/" +
            remove._id +
            "/remove",

          {
            version: remove.version,
          },

          true,

          "PATCH"
        );
      }

      // UPDATE NOTICE

      else if (selected) {
        await api(
          root + "/" + selected._id,

          {
            ...form,

            version: selected.version,
          },

          true,

          "PATCH"
        );
      }

      // CREATE NOTICE

      else {
        await api(
          root,

          form,

          true
        );
      }

      // SUCCESS

      const result = remove
        ? "Notice deleted successfully."
        : selected
          ? "Notice updated successfully."
          : "Notice draft saved successfully.";

      reset();

      markSuccess(true);

      say(result);

      load(true);

      if (!remove) {
        go(1);
      }

      refresh(
        (value) => value + 1
      );
    } catch (error) {
      markSuccess(false);

      say(
        error instanceof Error
          ? error.message
          : "Save failed. Refresh and reopen the draft."
      );
    } finally {
      lock(false);
    }
  }

  // ========================================
  // AUDIENCE LABEL
  // ========================================

  function audienceLabel(row: Row) {
    if (!row.audience) {
      return "Audience not selected";
    }

    const option =
      data?.options.find(
        (item) =>
          item.id === row.audience
      );

    return (
      option?.label ??
      "Audience unavailable"
    );
  }

  // ========================================
  // USER INTERFACE
  // ========================================

  return (
    <section
      className="
        space-y-5 text-slate-900
        dark:text-white
      "
    >
      {/* PAGE HEADER */}

      <header
        className="
          flex flex-wrap items-center
          justify-between gap-4
        "
      >
        <div
          className="
            flex items-center gap-3
          "
        >
          <span
            className="
              grid size-12 shrink-0
              place-items-center
              rounded-2xl bg-indigo-100
              text-indigo-600
              dark:bg-indigo-950
              dark:text-indigo-300
            "
          >
            <Megaphone size={24} />
          </span>

          <div>
            <h1
              className="
                text-xl font-bold
                sm:text-2xl
              "
            >
              Manage Notices
            </h1>

            <p className={muted}>
              Create and manage academic notices.
            </p>
          </div>
        </div>

        <button
          type="button"

          className={btn}

          disabled={busy || loading}

          onClick={() =>
            refresh(
              (value) => value + 1
            )
          }
        >
          <RefreshCw
            size={17}

            className={
              loading
                ? "motion-safe:animate-spin"
                : ""
            }
          />

          Refresh
        </button>
      </header>

      {/* DRAFT INFORMATION */}

      <div
        className="
          flex items-start gap-3
          rounded-xl border
          border-indigo-200
          bg-indigo-50 p-4
          text-sm text-indigo-800
          dark:border-indigo-900
          dark:bg-indigo-950
          dark:text-indigo-200
        "
      >
        <FileText
          size={19}

          className="shrink-0"
        />

        <p>
          Draft notices are visible to
          administrators only.
        </p>
      </div>

      {/* FEEDBACK MESSAGE */}

      {message && (
        <div
          role={
            success
              ? "status"
              : "alert"
          }

          className={
            "flex items-center justify-between " +
            "gap-3 rounded-xl p-4 text-sm " +
            (
              success
                ? "bg-emerald-100 text-emerald-800 " +
                  "dark:bg-emerald-950 dark:text-emerald-200"
                : "bg-red-100 text-red-800 " +
                  "dark:bg-red-950 dark:text-red-200"
            )
          }
        >
          <span>{message}</span>

          <button
            type="button"

            aria-label="Dismiss message"

            onClick={() => say("")}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* API ERROR */}

      {failed && (
        <div
          role="alert"

          className="
            rounded-xl bg-red-100
            p-4 text-sm text-red-800
            dark:bg-red-950
            dark:text-red-200
          "
        >
          Could not load notices.
          Please use Refresh.
        </div>
      )}

      {/* INITIAL LOADING */}

      {loading && !data && (
        <div
          role="status"

          className="
            flex items-center
            justify-center gap-2
            py-12
          "
        >
          <LoaderCircle
            size={22}

            className="
              motion-safe:animate-spin
            "
          />

          Loading notices…
        </div>
      )}

      {/* MAIN CONTENT */}

      {data && (
        <div
          className="
            grid items-start gap-5
            xl:grid-cols-2
          "
        >
          {/* ================================
              NOTICE FORM COMPONENT
          ================================ */}

          <NoticeForm
            choices={data}

            form={form}

            editing={!!selected}

            blocked={blocked}

            set={set}

            save={() => void write()}

            reset={reset}

            lock={lock}

            say={(text) => {
              markSuccess(false);

              say(text);
            }}
          />

          {/* ================================
              NOTICE LIST
          ================================ */}

          <div
            className="
              min-w-0 space-y-4
            "
          >
            <div
              className="
                flex items-center
                justify-between gap-2
              "
            >
              <h2
                className="
                  text-lg font-bold
                "
              >
                Saved Notices
              </h2>

              {(loading || busy) && (
                <LoaderCircle
                  size={18}

                  className="
                    motion-safe:animate-spin
                  "
                />
              )}
            </div>

            {/* EMPTY STATE */}

            {!data.rows.length && (
              <div
                className={
                  card +
                  " text-center"
                }
              >
                <div
                  className="
                    mx-auto mb-4
                    grid size-14
                    place-items-center
                    rounded-2xl
                    bg-slate-100
                    text-slate-400
                    dark:bg-slate-800
                  "
                >
                  <Megaphone size={28} />
                </div>

                <h3 className="font-semibold">
                  No notices yet
                </h3>

                <p className={muted}>
                  Create your first notice
                  using the form.
                </p>
              </div>
            )}

            {/* NOTICE CARDS */}

            {data.rows.map((row) => (
              <article
                key={row._id}

                className={
                  card +
                  " min-w-0 break-words " +
                  (
                    row.pinned
                      ? "ring-2 ring-indigo-400"
                      : ""
                  )
                }
              >
                {/* BADGES */}

                <div
                  className="
                    flex flex-wrap
                    items-center gap-2
                  "
                >
                  {/* CATEGORY */}

                  <span
                    className="
                      rounded-lg
                      bg-indigo-100
                      px-3 py-1
                      text-xs font-semibold
                      text-indigo-700
                      dark:bg-indigo-950
                      dark:text-indigo-300
                    "
                  >
                    {row.category}
                  </span>

                  {/* DRAFT STATUS */}

                  <span
                    className="
                      rounded-lg
                      bg-amber-100
                      px-3 py-1
                      text-xs font-semibold
                      text-amber-800
                      dark:bg-amber-950
                      dark:text-amber-300
                    "
                  >
                    Draft
                  </span>

                  {/* PRIORITY */}

                  <span
                    className={
                      "rounded-lg px-3 py-1 " +
                      "text-xs font-semibold " +
                      priorityStyle(
                        row.priority
                      )
                    }
                  >
                    {row.priority ?? "Normal"}
                  </span>

                  {/* PINNED STATUS */}

                  {row.pinned && (
                    <span
                      className="
                        inline-flex
                        items-center gap-1
                        rounded-lg
                        bg-violet-100
                        px-3 py-1
                        text-xs font-semibold
                        text-violet-700
                        dark:bg-violet-950
                        dark:text-violet-300
                      "
                    >
                      <Pin size={13} />

                      Pinned
                    </span>
                  )}
                </div>

                {/* NOTICE TITLE */}

                <h3
                  className="
                    mt-4 text-lg font-bold
                    leading-snug
                  "
                >
                  {row.title}
                </h3>

                {/* NOTICE AUDIENCE */}

                <div
                  className="
                    mt-3 flex items-center
                    gap-2 text-sm
                    text-slate-600
                    dark:text-slate-300
                  "
                >
                  <Users
                    size={16}

                    className="shrink-0"
                  />

                  <span>
                    {audienceLabel(row)}
                  </span>
                </div>

                {/* NOTICE BODY */}

                <p
                  className="
                    mt-4 max-h-48
                    overflow-auto
                    whitespace-pre-wrap
                    break-words
                    text-sm leading-6
                    text-slate-600
                    dark:text-slate-300
                  "
                >
                  {row.body}
                </p>

                {/* ATTACHMENT COUNT */}

                {(row.fileCount ?? 0) > 0 && (
                  <div
                    className="
                      mt-4 flex items-center
                      gap-2 rounded-xl
                      bg-slate-50 p-3
                      text-sm font-medium
                      text-slate-700
                      dark:bg-slate-800
                      dark:text-slate-200
                    "
                  >
                    <Paperclip
                      size={17}

                      className="
                        text-indigo-500
                      "
                    />

                    <span>
                      {row.fileCount}

                      {row.fileCount === 1
                        ? " attachment"
                        : " attachments"}
                    </span>
                  </div>
                )}

                {/* UPDATED DATE */}

                <div
                  className="
                    mt-4 flex items-center
                    gap-2 text-xs
                    text-slate-500
                    dark:text-slate-400
                  "
                >
                  <Clock3 size={15} />

                  <span>
                    Updated{" "}

                    {new Date(
                      row.updatedAt
                    ).toLocaleString(
                      "en-GB",

                      {
                        timeZone:
                          "Asia/Dhaka",

                        day: "2-digit",

                        month: "short",

                        year: "numeric",

                        hour: "2-digit",

                        minute: "2-digit",

                        hour12: true,
                      }
                    )}
                  </span>
                </div>

                {/* NOTICE ACTIONS */}

                <div
                  className="
                    mt-4 flex flex-wrap
                    gap-2 border-t
                    border-slate-200
                    pt-4
                    dark:border-slate-700
                  "
                >
                  {/* EDIT */}

                  <button
                    type="button"

                    className={btn}

                    disabled={blocked}

                    onClick={() =>
                      void edit(row)
                    }
                  >
                    <Pencil size={16} />

                    Edit
                  </button>

                  {/* DELETE */}

                  <button
                    type="button"

                    className={
                      btn +
                      " text-red-600" +
                      " dark:text-red-400"
                    }

                    disabled={
                      blocked || dirty
                    }

                    title={
                      dirty
                        ? "Save or cancel the current form first"
                        : "Delete notice"
                    }

                    onClick={() =>
                      void write(row)
                    }
                  >
                    <Trash2 size={16} />

                    Delete
                  </button>
                </div>
              </article>
            ))}

            {/* PAGINATION */}

            {(page > 1 || data.more) && (
              <div
                className="
                  flex items-center
                  justify-between gap-2
                "
              >
                <button
                  type="button"

                  className={btn}

                  disabled={
                    blocked ||
                    page === 1
                  }

                  onClick={() =>
                    go(page - 1)
                  }
                >
                  <ChevronLeft size={17} />

                  Previous
                </button>

                <span
                  className="
                    text-sm font-semibold
                  "
                >
                  Page {page}
                </span>

                <button
                  type="button"

                  className={btn}

                  disabled={
                    blocked ||
                    !data.more
                  }

                  onClick={() =>
                    go(page + 1)
                  }
                >
                  Next

                  <ChevronRight size={17} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
