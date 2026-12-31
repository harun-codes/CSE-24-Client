"use client";

import {
  useState,
} from "react";

import {
  Plus,
  Pencil,
  Save,
  X,
  Paperclip,
  Download,
  Trash2,
  Pin,
  LoaderCircle,
} from "lucide-react";

// ==========================================
// TYPES
// ==========================================

export type Attachment = {
  name: string;

  size: number;

  data: string;
};

export type Draft = {
  title: string;

  body: string;

  category: string;

  audience: string;

  priority: string;

  pinned: boolean;

  files: Attachment[];
};

export type Choices = {
  categories: string[];

  priorities: string[];

  options: {
    id: string;

    label: string;
  }[];
};

// ==========================================
// DEFAULT FORM
// ==========================================

export const empty: Draft = {
  title: "",

  body: "",

  category: "General",

  audience: "",

  priority: "Normal",

  pinned: false,

  files: [],
};

// ==========================================
// COMMON STYLES
// ==========================================

export const btn =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "border border-slate-200 " +
  "px-4 py-2 text-sm font-semibold " +
  "motion-safe:transition " +
  "hover:bg-slate-100 " +
  "disabled:cursor-not-allowed " +
  "disabled:opacity-40 " +
  "dark:border-slate-700 " +
  "dark:hover:bg-slate-700";

export const card =
  "rounded-2xl border border-slate-200 " +
  "bg-white p-5 shadow-sm " +
  "dark:border-slate-700 " +
  "dark:bg-[#19223b]";

const primary =
  "inline-flex min-h-11 items-center " +
  "justify-center gap-2 rounded-xl " +
  "bg-indigo-600 px-4 py-2 " +
  "text-sm font-semibold text-white " +
  "hover:bg-indigo-700 " +
  "disabled:cursor-not-allowed " +
  "disabled:opacity-40";

const field =
  "mt-2 w-full min-w-0 rounded-xl " +
  "border border-slate-300 " +
  "bg-white px-3 py-3 text-sm " +
  "text-slate-900 outline-none " +
  "focus:border-indigo-500 " +
  "focus:ring-2 focus:ring-indigo-500/20 " +
  "dark:border-slate-600 " +
  "dark:bg-slate-800 dark:text-white";

const label =
  "block text-sm font-semibold";

const muted =
  "text-xs font-normal text-slate-500 " +
  "dark:text-slate-400";

// ==========================================
// COMPONENT PROPS
// ==========================================

type Props = {
  choices: Choices;

  form: Draft;

  editing: boolean;

  blocked: boolean;

  set: (draft: Draft) => void;

  save: () => void;

  reset: () => void;

  lock: (value: boolean) => void;

  say: (message: string) => void;
};

// ==========================================
// NOTICE FORM
// ==========================================

export default function NoticeForm({
  choices,

  form,

  editing,

  blocked,

  set,

  save,

  reset,

  lock,

  say,
}: Props) {
  const [reading, read] =
    useState(false);

  // VALID AUDIENCE

  const valid =
    choices.options.some(
      (option) =>
        option.id === form.audience
    );

  // TOTAL ATTACHMENT SIZE

  const total = form.files.reduce(
    (sum, file) => sum + file.size,

    0
  );

  // ========================================
  // UPDATE FORM FIELDS
  // ========================================

  function patch(
    changes: Partial<Draft>
  ) {
    set({
      ...form,

      ...changes,
    });
  }

  // ========================================
  // ADD ATTACHMENTS
  // ========================================

  async function add(files: File[]) {
    if (
      !files.length ||
      blocked ||
      reading
    ) {
      return;
    }

    const all = [
      ...form.files,

      ...files,
    ];

    const size = all.reduce(
      (sum, file) => sum + file.size,

      0
    );

    if (
      all.length > 3 ||
      size > 2097152
    ) {
      say(
        "Maximum 3 files and 2 MB total."
      );

      return;
    }

    read(true);

    lock(true);

    say("");

    try {
      const rows = [...form.files];

      for (const file of files) {
        if (
          !file.size ||
          file.name.length > 150 ||
          !/\.(pdf|png|jpe?g)$/i.test(
            file.name
          )
        ) {
          throw Error();
        }

        // CONVERT FILE TO BASE64

        const data =
          await new Promise<string>(
            (resolve, reject) => {
              const reader =
                new FileReader();

              reader.onload = () => {
                const encoded =
                  String(reader.result)
                    .split(",")[1];

                if (!encoded) {
                  reject(Error());

                  return;
                }

                resolve(encoded);
              };

              reader.onerror = () =>
                reject(Error());

              reader.onabort = () =>
                reject(Error());

              reader.readAsDataURL(file);
            }
          );

        rows.push({
          name: file.name,

          size: file.size,

          data,
        });
      }

      patch({
        files: rows,
      });
    } catch {
      say(
        "Choose readable PDF, PNG or JPG files."
      );
    } finally {
      read(false);

      lock(false);
    }
  }

  // ========================================
  // REMOVE ATTACHMENT
  // ========================================

  function remove(index: number) {
    patch({
      files: form.files.filter(
        (_, i) => i !== index
      ),
    });
  }

  // ========================================
  // USER INTERFACE
  // ========================================

  return (
    <form
      className={card}

      onSubmit={(event) => {
        event.preventDefault();

        if (
          !blocked &&
          valid &&
          form.title.trim() &&
          form.body.trim()
        ) {
          save();
        }
      }}
    >
      <fieldset
        disabled={blocked}

        className="
          min-w-0 space-y-5
        "
      >
        {/* FORM HEADER */}

        <legend
          className="
            flex items-center gap-2
            text-lg font-bold
          "
        >
          {editing ? (
            <Pencil size={20} />
          ) : (
            <Plus size={20} />
          )}

          {editing
            ? "Edit Notice"
            : "Create Notice"}
        </legend>

        {/* NOTICE TITLE */}

        <label className={label}>
          Notice Title

          <input
            id="notice-title"

            type="text"

            className={field}

            required

            maxLength={160}

            placeholder="Enter notice title"

            value={form.title}

            onChange={(event) =>
              patch({
                title:
                  event.target.value,
              })
            }
          />

          <span
            className={
              muted +
              " mt-1 block text-right"
            }
          >
            {form.title.length} / 160
          </span>
        </label>

        {/* CATEGORY AND PRIORITY */}

        <div
          className="
            grid gap-4 sm:grid-cols-2
          "
        >
          {/* CATEGORY */}

          <label className={label}>
            Category

            <select
              className={field}

              value={form.category}

              onChange={(event) =>
                patch({
                  category:
                    event.target.value,
                })
              }
            >
              {choices.categories.map(
                (category) => (
                  <option
                    key={category}

                    value={category}
                  >
                    {category}
                  </option>
                )
              )}
            </select>
          </label>

          {/* PRIORITY */}

          <label className={label}>
            Priority

            <select
              className={field}

              value={form.priority}

              onChange={(event) =>
                patch({
                  priority:
                    event.target.value,
                })
              }
            >
              {choices.priorities.map(
                (priority) => (
                  <option
                    key={priority}

                    value={priority}
                  >
                    {priority}
                  </option>
                )
              )}
            </select>
          </label>
        </div>

        {/* ==================================
            AUDIENCE SELECTION
        ================================== */}

        <label className={label}>
          Audience

          <select
            required

            className={field}

            value={
              valid
                ? form.audience
                : ""
            }

            onChange={(event) =>
              patch({
                audience:
                  event.target.value,
              })
            }
          >
            <option value="">
              Choose audience
            </option>

            {choices.options.map(
              (option) => (
                <option
                  key={option.id}

                  value={option.id}
                >
                  {option.label}
                </option>
              )
            )}
          </select>

          <span
            className={
              muted +
              " mt-2 block"
            }
          >
            Select all students, a batch
            or a specific course.
          </span>
        </label>

        {/* ==================================
            PIN NOTICE
        ================================== */}

        <label
          className="
            flex cursor-pointer
            items-center gap-3
            rounded-xl border
            border-slate-200
            bg-slate-50 p-4
            dark:border-slate-700
            dark:bg-slate-800
          "
        >
          <input
            type="checkbox"

            className="
              size-5 shrink-0
              accent-indigo-600
            "

            checked={form.pinned}

            onChange={(event) =>
              patch({
                pinned:
                  event.target.checked,
              })
            }
          />

          <Pin
            size={19}

            className="
              shrink-0 text-indigo-600
              dark:text-indigo-300
            "
          />

          <span>
            <span
              className="
                block text-sm font-semibold
              "
            >
              Pin to top
            </span>

            <span className={muted}>
              Keep this notice above
              other notices.
            </span>
          </span>
        </label>

        {/* NOTICE DETAILS */}

        <label className={label}>
          Notice Details

          <textarea
            className={
              field +
              " min-h-44 resize-y"
            }

            required

            rows={7}

            maxLength={5000}

            placeholder="Write notice details here..."

            value={form.body}

            onChange={(event) =>
              patch({
                body:
                  event.target.value,
              })
            }
          />

          <span
            className={
              muted +
              " mt-1 block text-right"
            }
          >
            {form.body.length} / 5000
          </span>
        </label>

        {/* ==================================
            ATTACHMENT UPLOAD
        ================================== */}

        <div className="space-y-3">
          <div
            className="
              flex items-center gap-2
              text-sm font-semibold
            "
          >
            <Paperclip size={18} />

            Attachments

            <span className={muted}>
              ({form.files.length}/3)
            </span>
          </div>

          <label
            className="
              block cursor-pointer
              rounded-xl border-2
              border-dashed
              border-slate-300
              bg-slate-50 p-4
              text-center
              hover:border-indigo-400
              dark:border-slate-600
              dark:bg-slate-800
            "
          >
            <Paperclip
              size={25}

              className="
                mx-auto mb-2
                text-indigo-600
                dark:text-indigo-300
              "
            />

            <span
              className="
                block text-sm font-semibold
              "
            >
              {reading
                ? "Reading files..."
                : "Choose attachments"}
            </span>

            <span
              className={
                muted +
                " mt-1 block"
              }
            >
              PDF, JPG, PNG · 2 MB total
            </span>

            <input
              type="file"

              multiple

              accept=".pdf,.png,.jpg,.jpeg"

              className="
                mt-3 block w-full
                text-xs
                file:mr-3
                file:rounded-lg
                file:border-0
                file:bg-indigo-100
                file:px-3 file:py-2
                file:font-semibold
                file:text-indigo-700
              "

              disabled={
                blocked ||
                form.files.length >= 3
              }

              onChange={(event) => {
                const files = Array.from(
                  event.target.files ?? []
                );

                event.target.value = "";

                void add(files);
              }}
            />
          </label>

          {/* ATTACHMENT SIZE */}

          <div
            className="
              flex items-center
              justify-between
              text-xs text-slate-500
              dark:text-slate-400
            "
          >
            <span>
              Storage used
            </span>

            <span>
              {(total / 1048576).toFixed(2)}
              {" / 2 MB"}
            </span>
          </div>

          <progress
            className="
              h-2 w-full
              accent-indigo-600
            "

            max={2097152}

            value={total}

            aria-label="Attachment size"
          />

          {/* UPLOADED FILE LIST */}

          {form.files.map(
            (file, index) => (
              <div
                key={index}

                className="
                  flex min-w-0
                  items-center gap-3
                  rounded-xl border
                  border-slate-200
                  p-3
                  dark:border-slate-700
                "
              >
                <Paperclip
                  size={18}

                  className="
                    shrink-0 text-indigo-500
                  "
                />

                <div className="min-w-0 flex-1">
                  <p
                    title={file.name}

                    className="
                      truncate text-sm
                      font-semibold
                    "
                  >
                    {file.name}
                  </p>

                  <p className={muted}>
                    {Math.ceil(
                      file.size / 1024
                    )}
                    {" KB"}
                  </p>
                </div>

                {/* DOWNLOAD ATTACHMENT */}

                <a
                  href={
                    "data:application/octet-stream;base64," +
                    file.data
                  }

                  download={file.name}

                  title="Download attachment"

                  aria-label={
                    "Download " + file.name
                  }

                  className="
                    grid size-10 shrink-0
                    place-items-center
                    rounded-lg
                    text-indigo-600
                    hover:bg-indigo-100
                    dark:text-indigo-300
                    dark:hover:bg-indigo-950
                  "
                >
                  <Download size={18} />
                </a>

                {/* REMOVE ATTACHMENT */}

                <button
                  type="button"

                  title="Remove attachment"

                  aria-label={
                    "Remove " + file.name
                  }

                  className="
                    grid size-10 shrink-0
                    place-items-center
                    rounded-lg
                    text-red-600
                    hover:bg-red-100
                    dark:text-red-400
                    dark:hover:bg-red-950
                  "

                  onClick={() =>
                    remove(index)
                  }
                >
                  <Trash2 size={18} />
                </button>
              </div>
            )
          )}
        </div>

        {/* ==================================
            FORM ACTIONS
        ================================== */}

        <div
          className="
            flex flex-wrap gap-3
            border-t border-slate-200
            pt-5 dark:border-slate-700
          "
        >
          <button
            type="submit"

            className={primary}

            disabled={
              blocked ||
              !valid ||
              !form.title.trim() ||
              !form.body.trim()
            }
          >
            {reading ? (
              <LoaderCircle
                size={18}

                className="
                  motion-safe:animate-spin
                "
              />
            ) : (
              <Save size={18} />
            )}

            {reading
              ? "Reading..."
              : editing
                ? "Update Draft"
                : "Save Draft"}
          </button>

          <button
            type="button"

            className={btn}

            onClick={reset}
          >
            <X size={17} />

            Cancel
          </button>
        </div>
      </fieldset>
    </form>
  );
}