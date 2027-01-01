"use client";

import { confirmStudy } from "@/lib/confirm-study";
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Tags,
  X,
  Plus,
  Check,
  Pencil,
  RotateCcw,
} from "lucide-react";

import {
  api,
} from "@/lib/auth-api";

// ==========================================
// TYPES
// ==========================================

type TagData = {
  tags: string[];

  suggestions: string[];

  version: number;
};

type Props = {
  item: {
    _id: string;

    title: string;
  };

  close: () => void;
};

// ==========================================
// STYLES
// ==========================================

const primary =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "bg-indigo-600 px-4 text-sm font-semibold " +
  "text-white hover:bg-indigo-700 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const secondary =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "border border-slate-300 px-4 " +
  "text-sm font-semibold " +
  "dark:border-slate-600 disabled:opacity-50";

// ==========================================
// NORMALIZATION
// ==========================================

function normalize(value: string) {
  return value
    .normalize("NFC")
    .trim()
    .replace(/\s+/gu, " ");
}

// ==========================================
// MATERIAL TAGS DIALOG
// ==========================================

export default function MaterialTagsDialog({
  item,
  close,
}: Props) {
  const ref =
    useRef<HTMLDialogElement>(null);

  const input =
    useRef<HTMLInputElement>(null);

  const [data, setData] =
    useState<TagData>();

  const [tags, setTags] =
    useState<string[]>([]);

  const [draft, setDraft] =
    useState("");

  const [editing, setEditing] =
    useState<number | null>(null);

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [attempt, retry] =
    useState(0);

  const url =
    "/admin/material-tags/" +
    encodeURIComponent(item._id);

  const dirty =
    JSON.stringify(tags) !==
    JSON.stringify(data?.tags ?? []);

  // ========================================
  // OPEN MODAL
  // ========================================

  useEffect(() => {
    const dialog = ref.current;

    if (!dialog) return;

    const old =
      document.body.style.overflow;

    dialog.showModal();

    document.body.style.overflow =
      "hidden";

    return () => {
      dialog.close();

      document.body.style.overflow =
        old;
    };
  }, []);

  // ========================================
  // LOAD EXISTING TAGS
  // ========================================

  useEffect(() => {
    let live = true;

    api<TagData>(
      url,

      undefined,

      true
    )
      .then((result) => {
        if (
          !Array.isArray(result.tags) ||
          !Array.isArray(result.suggestions)
        ) {
          throw new Error();
        }

        if (!live) return;

        setData(result);

        setTags(result.tags);
      })
      .catch(() => {
        if (live) {
          setError(
            "Could not load tags. Check access and retry."
          );
        }
      });

    return () => {
      live = false;
    };
  }, [url, attempt]);

  // ========================================
  // CLOSE DIALOG
  // ========================================

  async function leave() {
    if (busy) return;

    if (
      (dirty || draft.trim()) &&
      !await confirmStudy(
        "Discard unsaved tag changes?"
      )
    ) {
      return;
    }

    close();
  }

  // ========================================
  // ADD OR EDIT TAG
  // ========================================

  function addTag(value: string) {
    if (busy) return;

    const tag = normalize(value);

    setError("");

    setMessage("");

    if (!tag) {
      setError(
        "Enter a topic name."
      );

      return;
    }

    if (
      [...tag].length > 60 ||
      /[\x00-\x1f\x7f]/.test(tag)
    ) {
      setError(
        "Use a valid tag of up to 60 characters."
      );

      return;
    }

    const duplicate = tags.some(
      (existing, index) =>
        index !== editing &&
        existing.toLowerCase() ===
          tag.toLowerCase()
    );

    if (duplicate) {
      setError(
        "This topic already exists."
      );

      return;
    }

    if (
      editing === null &&
      tags.length >= 12
    ) {
      setError(
        "Maximum 12 topics allowed."
      );

      return;
    }

    if (editing !== null) {
      setTags(
        tags.map((existing, index) =>
          index === editing
            ? tag
            : existing
        )
      );
    } else {
      setTags([
        ...tags,
        tag,
      ]);
    }

    setEditing(null);

    setDraft("");

    input.current?.focus();
  }

  // ========================================
  // EDIT TAG
  // ========================================

  function editTag(index: number) {
    setEditing(index);

    setDraft(tags[index]);

    setError("");

    setMessage("");

    input.current?.focus();
  }

  // ========================================
  // REMOVE TAG
  // ========================================

  function removeTag(index: number) {
    if (busy) return;

    setTags(
      tags.filter(
        (_, i) => i !== index
      )
    );

    if (editing === index) {
      setEditing(null);

      setDraft("");
    } else if (
      editing !== null &&
      index < editing
    ) {
      setEditing(editing - 1);
    }

    setError("");

    setMessage("");
  }

  // ========================================
  // SAVE TAGS
  // ========================================

  async function save() {
    if (!data || busy) return;

    if (
      draft.trim() ||
      editing !== null
    ) {
      setError(
        "Finish adding or editing the topic first."
      );

      return;
    }

    setBusy(true);

    setError("");

    setMessage("");

    try {
      const result =
        await api<TagData>(
          url,

          {
            tags,

            version: data.version,
          },

          true,

          "PATCH"
        );

      setData(result);

      setTags(result.tags);

      setMessage(
        "Topic tags saved successfully."
      );
    } catch {
      setError(
        "Could not save tags. Reload to check for changes and try again."
      );
    } finally {
      setBusy(false);
    }
  }

  // ========================================
  // RELOAD TAGS
  // ========================================

  async function reload() {
    if (busy) return;

    if (
      (dirty || draft.trim()) &&
      !await confirmStudy(
        "Discard local changes and reload?"
      )
    ) {
      return;
    }

    setError("");

    setMessage("");

    setData(undefined);

    setTags([]);

    setEditing(null);

    setDraft("");

    retry((value) => value + 1);
  }

  // ========================================
  // SYLLABUS SUGGESTIONS
  // ========================================

  const suggestions = (
    data?.suggestions ?? []
  ).filter(
    (topic) =>
      !tags.some(
        (tag) =>
          tag.toLowerCase() ===
          topic.toLowerCase()
      )
  );

  // ========================================
  // USER INTERFACE
  // ========================================

  return (
    <dialog
      ref={ref}

      aria-labelledby="material-tags-title"

      onCancel={(e) => {
        e.preventDefault();

        e.stopPropagation();

        leave();
      }}

      className="
        fixed inset-0 m-auto
        w-[94vw] max-w-xl
        max-h-[92dvh]
        overflow-y-auto
        rounded-3xl bg-white
        p-5 text-slate-900
        shadow-2xl
        backdrop:bg-slate-950/60
        dark:bg-slate-900
        dark:text-white
        sm:p-6
        [overflow-wrap:anywhere]
      "
    >
      <div className="space-y-5">
        {/* HEADER */}

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="material-tags-title"

              className="
                flex items-center gap-2
                text-xl font-bold
              "
            >
              <Tags
                size={23}

                className="text-indigo-500"
              />

              Topic Tags
            </h2>

            <p
              className="
                mt-2 text-sm
                text-slate-600
                dark:text-slate-300
              "
            >
              {item.title}
            </p>
          </div>

          <button
            type="button"

            aria-label="Close topic tags"

            disabled={busy}

            onClick={leave}

            className="
              grid size-11 shrink-0
              place-items-center
              rounded-xl
              bg-slate-100
              dark:bg-slate-800
            "
          >
            <X size={20} />
          </button>
        </div>

        {/* LOADING */}

        {!data && !error && (
          <p role="status">
            Loading topic tags…
          </p>
        )}

        {/* ERROR */}

        {error && (
          <div
            role="alert"

            className="
              rounded-xl bg-rose-50
              p-3 text-sm text-rose-800
              dark:bg-rose-950
              dark:text-rose-200
            "
          >
            <p>{error}</p>

            <button
              type="button"

              className="
                mt-2 inline-flex
                min-h-11 items-center
                gap-2 font-semibold
                underline
              "

              disabled={busy}

              onClick={reload}
            >
              <RotateCcw size={15} />

              Reload tags
            </button>
          </div>
        )}

        {/* SUCCESS */}

        {message && (
          <p
            role="status"

            className="
              rounded-xl bg-emerald-50
              p-3 text-sm
              text-emerald-800
              dark:bg-emerald-950
              dark:text-emerald-200
            "
          >
            {message}
          </p>
        )}

        {data && (
          <>
            {/* ADD TAG */}

            <div>
              <label
                htmlFor="material-tag-input"

                className="font-semibold"
              >
                {editing === null
                  ? "Add a topic"
                  : "Edit topic"}
              </label>

              <div className="mt-2 flex gap-2">
                <input
                  ref={input}

                  id="material-tag-input"

                  value={draft}

                  disabled={busy}

                  placeholder="e.g. SQL, DBMS"

                  onChange={(e) => {
                    setDraft(e.target.value);

                    setError("");

                    setMessage("");
                  }}

                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.nativeEvent.isComposing
                    ) {
                      e.preventDefault();

                      addTag(draft);
                    }
                  }}

                  className="
                    min-h-12 min-w-0
                    flex-1 rounded-xl
                    border border-slate-300
                    bg-white px-3
                    outline-none
                    focus:ring-2
                    focus:ring-indigo-500
                    dark:border-slate-600
                    dark:bg-slate-800
                  "
                />

                <button
                  type="button"

                  disabled={
                    busy || !draft.trim()
                  }

                  className={primary}

                  onClick={() =>
                    addTag(draft)
                  }
                >
                  {editing === null ? (
                    <Plus size={17} />
                  ) : (
                    <Check size={17} />
                  )}

                  {editing === null
                    ? "Add"
                    : "Update"}
                </button>
              </div>

              <div
                className="
                  mt-2 flex flex-wrap
                  justify-between gap-2
                  text-xs text-slate-500
                  dark:text-slate-400
                "
              >
                <span>
                  Enter one topic at a time.
                </span>

                <span>
                  {[...draft].length}/60
                </span>
              </div>

              {editing !== null && (
                <button
                  type="button"

                  disabled={busy}

                  className="
                    mt-2 min-h-11
                    text-sm font-semibold
                    text-indigo-600
                    dark:text-indigo-300
                  "

                  onClick={() => {
                    setEditing(null);

                    setDraft("");

                    setError("");
                  }}
                >
                  Cancel edit
                </button>
              )}
            </div>

            {/* SELECTED TAGS */}

            <section>
              <h3 className="font-semibold">
                Selected topics ({tags.length}/12)
              </h3>

              {!tags.length && (
                <p
                  className="
                    mt-3 rounded-xl
                    border border-dashed
                    border-slate-300 p-4
                    text-sm text-slate-500
                    dark:border-slate-700
                    dark:text-slate-400
                  "
                >
                  No topic tags added yet.
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                {tags.map((tag, index) => (
                  <div
                    key={tag}

                    className="
                      inline-flex max-w-full
                      items-center gap-1
                      rounded-xl
                      bg-indigo-50 pl-3
                      text-sm font-semibold
                      text-indigo-800
                      dark:bg-indigo-950
                      dark:text-indigo-200
                    "
                  >
                    <span className="min-w-0">
                      {tag}
                    </span>

                    <button
                      type="button"

                      disabled={busy}

                      aria-label={"Edit " + tag}

                      onClick={() =>
                        editTag(index)
                      }

                      className="
                        grid size-10 shrink-0
                        place-items-center
                        rounded-lg
                        hover:bg-indigo-100
                        dark:hover:bg-indigo-800
                      "
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      type="button"

                      disabled={busy}

                      aria-label={"Remove " + tag}

                      onClick={() =>
                        removeTag(index)
                      }

                      className="
                        grid size-10 shrink-0
                        place-items-center
                        rounded-lg
                        text-rose-600
                        hover:bg-rose-100
                        dark:text-rose-300
                        dark:hover:bg-rose-950
                      "
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* SYLLABUS SUGGESTIONS */}

            {suggestions.length > 0 && (
              <section>
                <h3 className="font-semibold">
                  Suggested from syllabus
                </h3>

                <p
                  className="
                    mt-1 text-xs
                    text-slate-500
                    dark:text-slate-400
                  "
                >
                  Select a topic to add it.
                </p>

                <div
                  className="
                    mt-3 flex max-h-52
                    flex-wrap gap-2
                    overflow-y-auto
                  "
                >
                  {suggestions.map((topic) => (
                    <button
                      key={topic}

                      type="button"

                      disabled={
                        busy ||
                        tags.length >= 12 ||
                        editing !== null ||
                        !!draft.trim()
                      }

                      onClick={() =>
                        addTag(topic)
                      }

                      className="
                        min-h-11 rounded-xl
                        border border-slate-300
                        px-3 text-left text-sm
                        hover:border-indigo-500
                        hover:text-indigo-600
                        disabled:opacity-50
                        dark:border-slate-600
                        dark:hover:text-indigo-300
                      "
                    >
                      + {topic}
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* FOOTER */}

            <div
              className="
                flex flex-wrap
                justify-end gap-3
                border-t border-slate-200
                pt-4 dark:border-slate-700
              "
            >
              <button
                type="button"

                disabled={busy}

                className={secondary}

                onClick={leave}
              >
                Close
              </button>

              <button
                type="button"

                disabled={
                  busy ||
                  !dirty ||
                  !!draft.trim() ||
                  editing !== null
                }

                className={primary}

                onClick={save}
              >
                <Check size={18} />

                {busy
                  ? "Saving…"
                  : "Save Tags"}
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
