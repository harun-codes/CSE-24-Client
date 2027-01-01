"use client";

import { confirmStudy } from "@/lib/confirm-study";
import {
  useEffect,
  useState,
} from "react";

import {
  Link2,
  ExternalLink,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  RefreshCw,
  X,
} from "lucide-react";

import {
  api,
} from "@/lib/auth-api";

// ==========================================
// TYPES
// ==========================================

type LinkItem = {
  id: string;

  title: string;

  url: string;

  published?: boolean;
};

type ResponseData = {
  ok?: boolean;

  reason?: string;

  version: number;

  links: LinkItem[];
};

type Props = {
  cid: string;

  fid: string;

  admin?: boolean;
};

// ==========================================
// STYLES
// ==========================================

const panel =
  "min-w-0 rounded-2xl border " +
  "border-slate-200 bg-white p-4 " +
  "dark:border-slate-700 dark:bg-slate-900";

const field =
  "mt-2 min-h-12 w-full min-w-0 " +
  "rounded-xl border border-slate-300 " +
  "bg-white px-3 text-base outline-none " +
  "focus:ring-2 focus:ring-indigo-500 " +
  "dark:border-slate-600 dark:bg-slate-800";

const primary =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "bg-indigo-600 px-4 text-sm " +
  "font-semibold text-white " +
  "hover:bg-indigo-700 " +
  "disabled:cursor-not-allowed " +
  "disabled:opacity-50";

const secondary =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "border border-slate-300 " +
  "px-3 text-sm font-semibold " +
  "hover:border-indigo-400 " +
  "dark:border-slate-600 " +
  "disabled:opacity-50";

// ==========================================
// URL INFORMATION
// ==========================================

function domain(url: string) {
  try {
    const value = new URL(url);

    if (
      value.protocol !== "https:" ||
      value.username ||
      value.password
    ) {
      return "";
    }

    return value.hostname;
  } catch {
    return "";
  }
}

// ==========================================
// RESOURCE LINKS
// ==========================================

export default function ResourceLinks({
  cid,
  fid,
  admin = false,
}: Props) {
  const [data, setData] =
    useState<ResponseData>();

  const [attempt, retry] =
    useState(0);

  const [busy, lock] =
    useState(false);

  const [error, warn] =
    useState("");

  const [message, notify] =
    useState("");

  const [editing, setEditing] =
    useState<string | null>(null);

  const [title, setTitle] =
    useState("");

  const [url, setUrl] =
    useState("");

  const path =
    (
      admin
        ? "/admin/resource-links/"
        : "/study/resource-links/"
    ) +
    encodeURIComponent(cid) +
    "/" +
    encodeURIComponent(fid);

  // ========================================
  // LOAD RESOURCE LINKS
  // ========================================

  useEffect(() => {
    let live = true;

    api<ResponseData | LinkItem[]>(
      path,

      undefined,

      true
    )
      .then((result) => {
        if (!live) return;

        if (Array.isArray(result)) {
          setData({
            links: result,

            version: 0,
          });

          return;
        }

        if (
          !Array.isArray(result.links)
        ) {
          throw new Error();
        }

        setData(result);
      })
      .catch(() => {
        if (live) {
          warn(
            "Could not load resource links."
          );
        }
      });

    return () => {
      live = false;
    };
  }, [path, attempt]);

  // ========================================
  // RESET FORM
  // ========================================

  function reset() {
    setEditing(null);

    setTitle("");

    setUrl("");
  }

  // ========================================
  // REFRESH
  // ========================================

  async function refresh() {
    if (busy) return;

    if (
      editing !== null &&
      (title || url) &&
      !await confirmStudy(
        "Discard unsaved link changes?"
      )
    ) {
      return;
    }

    reset();

    warn("");

    notify("");

    setData(undefined);

    retry((n) => n + 1);
  }

  // ========================================
  // ADD OR EDIT FORM
  // ========================================

  function start(item?: LinkItem) {
    warn("");

    notify("");

    setEditing(item?.id ?? "");

    setTitle(item?.title ?? "");

    setUrl(item?.url ?? "");
  }

  // ========================================
  // SAVE ACTION
  // ========================================

  async function change(
    op:
      | "add"
      | "edit"
      | "delete"
      | "publish"
      | "unpublish",

    id?: string
  ) {
    if (
      !admin ||
      !data ||
      busy
    ) {
      return;
    }

    if (
      op === "add" ||
      op === "edit"
    ) {
      if (!title.trim()) {
        warn("Enter a link title.");

        return;
      }

      if (!domain(url.trim())) {
        warn(
          "Enter a valid HTTPS URL."
        );

        return;
      }
    }

    if (
      op === "delete" &&
      !await confirmStudy(
        "Permanently remove this link from StudyMate?"
      )
    ) {
      return;
    }

    lock(true);

    warn("");

    notify("");

    try {
      const result =
        await api<ResponseData>(
          path,

          {
            op,

            id,

            title: title.trim(),

            url: url.trim(),

            version: data.version,
          },

          true,

          "POST"
        );

      if (!result.ok) {
        warn(
          result.reason ||
            "Could not save the link."
        );

        return;
      }

      setData(result);

      reset();

      const messages = {
        add: "Link saved as draft.",

        edit:
          "Link updated and returned to draft.",

        delete: "Link removed.",

        publish: "Link published.",

        unpublish: "Link unpublished.",
      };

      notify(messages[op]);
    } catch {
      warn(
        "Could not save changes. Refresh and try again."
      );
    } finally {
      lock(false);
    }
  }

  // ========================================
  // EMPTY STUDENT LINKS
  // ========================================

  if (
    !admin &&
    data &&
    !data.links.length
  ) {
    return null;
  }

  // ========================================
  // USER INTERFACE
  // ========================================

  return (
    <section
      className={
        panel +
        " space-y-4 " +
        "[overflow-wrap:anywhere]"
      }
    >
      {/* HEADER */}

      <div
        className="
          flex flex-wrap items-center
          justify-between gap-3
        "
      >
        <h3
          className="
            flex items-center gap-2
            text-lg font-bold
          "
        >
          <Link2
            size={22}

            className="text-indigo-500"
          />

          External links

          {data &&
            " (" +
              data.links.length +
              ")"}
        </h3>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"

            disabled={busy}

            onClick={refresh}

            aria-label="Refresh resource links"

            className={secondary}
          >
            <RefreshCw size={17} />

            Refresh
          </button>

          {admin &&
            data &&
            editing === null && (
              <button
                type="button"

                className={primary}

                disabled={busy}

                onClick={() =>
                  start()
                }
              >
                <Plus size={18} />

                Add Link
              </button>
            )}
        </div>
      </div>

      {/* DESCRIPTION */}

      {admin && (
        <p
          className="
            text-sm text-slate-600
            dark:text-slate-300
          "
        >
          Add GitHub, Google Drive,
          YouTube or other HTTPS resources.
          New links are saved as drafts.
        </p>
      )}

      {/* STATUS */}

      {!data && !error && (
        <p role="status">
          Loading resource links…
        </p>
      )}

      {error && (
        <p
          role="alert"

          className="
            rounded-xl bg-rose-50
            p-3 text-sm text-rose-800
            dark:bg-rose-950
            dark:text-rose-200
          "
        >
          {error}
        </p>
      )}

      {message && (
        <p
          role="status"

          className="
            rounded-xl bg-emerald-50
            p-3 text-sm text-emerald-800
            dark:bg-emerald-950
            dark:text-emerald-200
          "
        >
          {message}
        </p>
      )}

      {/* ADD / EDIT FORM */}

      {admin && editing !== null && (
        <form
          className="
            space-y-4 rounded-2xl
            bg-slate-50 p-4
            dark:bg-slate-800
          "

          onSubmit={(e) => {
            e.preventDefault();

            void change(
              editing
                ? "edit"
                : "add",

              editing || undefined
            );
          }}
        >
          <h4 className="font-bold">
            {editing
              ? "Edit resource link"
              : "Add resource link"}
          </h4>

          <label className="block font-semibold">
            Link title

            <input
              required

              maxLength={160}

              disabled={busy}

              className={field}

              placeholder="Database Lab Repository"

              value={title}

              onChange={(e) =>
                setTitle(
                  e.target.value
                )
              }
            />
          </label>

          <label className="block font-semibold">
            External URL

            <input
              type="url"

              required

              maxLength={2048}

              disabled={busy}

              className={field}

              placeholder="https://..."

              value={url}

              onChange={(e) =>
                setUrl(
                  e.target.value
                )
              }
            />
          </label>

          {editing && (
            <p className="text-sm text-amber-700 dark:text-amber-300">
              Saving changes returns this
              link to draft.
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"

              disabled={busy}

              className={primary}
            >
              {busy
                ? "Saving…"
                : editing
                  ? "Save Changes"
                  : "Save as Draft"}
            </button>

            <button
              type="button"

              disabled={busy}

              className={secondary}

              onClick={reset}
            >
              <X size={17} />

              Cancel
            </button>
          </div>
        </form>
      )}

      {/* EMPTY STATE */}

      {admin &&
        data &&
        !data.links.length && (
          <p
            className="
              rounded-xl border
              border-dashed
              border-slate-300 p-5
              text-center text-sm
              text-slate-500
              dark:border-slate-600
              dark:text-slate-300
            "
          >
            No external links added yet.
          </p>
        )}

      {/* LINK CARDS */}

      {data?.links.map((item) => {
        const host =
          domain(item.url);

        return (
          <article
            key={item.id}

            className="
              flex flex-wrap
              items-center gap-4
              rounded-2xl border
              border-slate-200
              p-4
              dark:border-slate-700
            "
          >
            <span
              className="
                grid size-11 shrink-0
                place-items-center
                rounded-xl bg-indigo-100
                text-indigo-700
                dark:bg-indigo-950
                dark:text-indigo-300
              "
            >
              <Link2 size={22} />
            </span>

            <div className="min-w-0 flex-[1_1_180px]">
              <h4 className="font-bold">
                {item.title}
              </h4>

              <p
                className="
                  mt-1 text-sm
                  text-slate-500
                  dark:text-slate-300
                "
              >
                {host || "Invalid link"}
              </p>

              {admin && (
                <span
                  className={
                    "mt-2 inline-block " +
                    "rounded-full px-3 py-1 " +
                    "text-xs font-semibold " +
                    (
                      item.published
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    )
                  }
                >
                  {item.published
                    ? "Published"
                    : "Draft"}
                </span>
              )}
            </div>

            {/* OPEN LINK */}

            {host && (
              <a
                href={item.url}

                target="_blank"

                rel="noopener noreferrer"

                className={primary}
              >
                Open Link

                <ExternalLink size={17} />
              </a>
            )}

            {/* ADMIN ACTIONS */}

            {admin && (
              <div
                className="
                  flex w-full flex-wrap
                  gap-2 border-t
                  border-slate-200 pt-3
                  dark:border-slate-700
                "
              >
                <button
                  type="button"

                  disabled={
                    busy ||
                    editing !== null
                  }

                  className={secondary}

                  onClick={() =>
                    start(item)
                  }
                >
                  <Pencil size={16} />

                  Edit
                </button>

                <button
                  type="button"

                  disabled={
                    busy ||
                    editing !== null
                  }

                  className={secondary}

                  onClick={() =>
                    change(
                      item.published
                        ? "unpublish"
                        : "publish",

                      item.id
                    )
                  }
                >
                  {item.published ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}

                  {item.published
                    ? "Unpublish"
                    : "Publish"}
                </button>

                <button
                  type="button"

                  disabled={
                    busy ||
                    editing !== null
                  }

                  className="
                    inline-flex min-h-11
                    items-center gap-2
                    rounded-xl bg-rose-50
                    px-3 text-sm font-semibold
                    text-rose-700
                    disabled:opacity-50
                    dark:bg-rose-950
                    dark:text-rose-200
                  "

                  onClick={() =>
                    change(
                      "delete",
                      item.id
                    )
                  }
                >
                  <Trash2 size={16} />

                  Delete
                </button>
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
