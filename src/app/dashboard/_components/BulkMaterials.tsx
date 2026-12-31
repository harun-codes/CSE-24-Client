"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  api,
} from "@/lib/auth-api";

// ==========================================
// Types
// ==========================================

type Item = {
  _id: string;

  title: string;

  status: string;
};

type Action =
  | "Publish"
  | "Unpublish"
  | "Delete";

type Plan = {
  action: Action;

  rows: Item[];

  skipped: number;
};

type Props<T extends Item> = {
  visible: T[];

  course: string;

  folder: string;

  onRemoved: (
    id: string
  ) => void;

  onStatusChange: (
    id: string,
    status: string
  ) => void;

  children: (
    item: T,
    checkbox: ReactNode
  ) => ReactNode;
};

// ==========================================
// Styles
// ==========================================

const btn =
  "min-h-11 rounded-xl px-3 " +
  "text-sm font-semibold " +
  "transition-colors " +
  "disabled:opacity-40 " +
  "disabled:cursor-not-allowed";

const primary =
  btn +
  " bg-indigo-600 text-white " +
  "hover:bg-indigo-700";

const danger =
  btn +
  " bg-rose-700 text-white " +
  "hover:bg-rose-800";

const neutral =
  btn +
  " border border-slate-300 " +
  "dark:border-slate-600";

const base = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000/api"
).replace(/\/+$/, "");

// ==========================================
// Existing secured API integration
// ==========================================

async function change(
  item: Item,

  action: Action,

  signal: AbortSignal
) {
  // Authentication

  const { token } =
    await api<{
      token: string;
    }>("/auth/token");

  if (!token) {
    throw Error(
      "Sign in again."
    );
  }

  const remove =
    action === "Delete";

  const status =
    action === "Publish"
      ? "published"
      : "draft";

  // ========================================
  // Request
  // ========================================

  const response = await fetch(
    base +
      "/admin/materials/" +
      encodeURIComponent(item._id) +
      (
        remove
          ? "/remove"
          : "/status"
      ),

    {
      method: "PATCH",

      credentials: "include",

      cache: "no-store",

      signal: AbortSignal.any([
        signal,

        AbortSignal.timeout(65000),
      ]),

      headers: {
        Authorization:
          "Bearer " + token,

        "Content-Type":
          "application/json",
      },

      body: JSON.stringify(
        remove
          ? {
              title: item.title,

              status: item.status,
            }
          : {
              title: item.title,

              previous: item.status,

              status,
            }
      ),
    }
  );

  const data = await response
    .json()
    .catch(() => null);

  // ========================================
  // Error handling
  // ========================================

  if (!response.ok) {
    throw Error(
      data?.error ||
        "Request failed (" +
          response.status +
          ")"
    );
  }

  // ========================================
  // Verify response
  // ========================================

  if (
    data?.id !== item._id ||

    (
      remove
        ? data.removed !== true
        : data.status !== status
    )
  ) {
    throw Error(
      "Unconfirmed result. Refresh the list."
    );
  }

  return status;
}

// ==========================================
// Bulk Materials Component
// ==========================================

export default function BulkMaterials<
  T extends Item
>({
  visible,
  course,
  folder,
  onRemoved,
  onStatusChange,
  children,
}: Props<T>) {
  // ========================================
  // Selection state
  // ========================================

  const [ids, setIds] =
    useState<Set<string>>(
      () => new Set()
    );

  const [plan, setPlan] =
    useState<Plan | null>(null);

  const [busy, setBusy] =
    useState(false);

  const [done, setDone] =
    useState(0);

  const [report, setReport] =
    useState<{
      ok: number;

      skipped: number;

      errors: string[];
    } | null>(null);

  // ========================================
  // References
  // ========================================

  const dialog =
    useRef<HTMLDialogElement>(null);

  const allBox =
    useRef<HTMLInputElement>(null);

  const run =
    useRef<AbortController | null>(
      null
    );

  const label = useId();

  // ========================================
  // Selected materials
  // ========================================

  const selected = visible.filter(
    (item) => ids.has(item._id)
  );

  const all =
    visible.length > 0 &&
    selected.length === visible.length;

  const drafts = selected.filter(
    (item) =>
      item.status === "draft"
  );

  const published = selected.filter(
    (item) =>
      item.status === "published"
  );

  // ========================================
  // Indeterminate select-all checkbox
  // ========================================

  useEffect(() => {
    if (allBox.current) {
      allBox.current.indeterminate =
        selected.length > 0 &&
        !all;
    }
  }, [
    all,
    selected.length,
  ]);

  // ========================================
  // Confirmation dialog
  // ========================================

  useEffect(() => {
    const current = dialog.current!;

    if (plan) {
      current.showModal();
    } else if (current.open) {
      current.close();
    }
  }, [plan]);

  // ========================================
  // Cleanup requests on unmount
  // ========================================

  useEffect(() => {
    return () => {
      run.current?.abort();
    };
  }, []);

  // ========================================
  // Accidental page reload protection
  // ========================================

  useEffect(() => {
    if (!busy) return;

    const stop = (
      event: BeforeUnloadEvent
    ) => {
      event.preventDefault();

      event.returnValue = true;
    };

    window.addEventListener(
      "beforeunload",
      stop
    );

    return () => {
      window.removeEventListener(
        "beforeunload",
        stop
      );
    };
  }, [busy]);

  // ========================================
  // Prepare bulk action
  // ========================================

  function ask(
    action: Action
  ) {
    const rows =
      action === "Publish"
        ? drafts
        : action === "Unpublish"
          ? published
          : selected;

    if (
      !rows.length ||
      run.current
    ) {
      return;
    }

    setDone(0);

    setPlan({
      action,

      rows,

      skipped:
        selected.length -
        rows.length,
    });
  }

  // ========================================
  // Execute bulk action
  // ========================================

  async function execute() {
    if (
      !plan ||
      run.current
    ) {
      return;
    }

    const controller =
      new AbortController();

    run.current = controller;

    setBusy(true);

    setReport(null);

    let ok = 0;

    const failed =
      new Set<string>();

    const errors: string[] = [];

    try {
      // Sequential processing

      for (const item of plan.rows) {
        if (
          controller.signal.aborted
        ) {
          return;
        }

        try {
          const status = await change(
            item,

            plan.action,

            controller.signal
          );

          if (
            controller.signal.aborted
          ) {
            return;
          }

          // ================================
          // Update UI
          // ================================

          if (
            plan.action === "Delete"
          ) {
            onRemoved(item._id);

          } else {
            onStatusChange(
              item._id,
              status
            );
          }

          ok++;

        } catch (error) {
          if (
            controller.signal.aborted
          ) {
            return;
          }

          failed.add(item._id);

          errors.push(
            item.title +
              " - " +
              (
                error instanceof Error
                  ? error.message
                  : "Refresh and check."
              )
          );
        }

        // Update progress

        setDone(
          ok + errors.length
        );
      }

      // ====================================
      // Keep failed items selected
      // ====================================

      setIds(failed);

      setReport({
        ok,

        skipped:
          plan.skipped,

        errors,
      });

    } finally {
      run.current = null;

      if (
        !controller.signal.aborted
      ) {
        setBusy(false);

        setPlan(null);
      }
    }
  }

  // ========================================
  // Render
  // ========================================

  return (
    <>
      {/* Bulk action toolbar */}

      {visible.length > 0 && (
        <div
          className="
            space-y-3 rounded-2xl
            border border-indigo-200
            bg-indigo-50/50 p-3
            dark:border-indigo-900
            dark:bg-indigo-950/30
          "
        >
          {/* Select All */}

          <div
            className="
              flex flex-wrap
              items-center
              justify-between gap-2
              text-sm font-semibold
            "
          >
            <label
              className="
                flex min-h-11
                items-center gap-2
                cursor-pointer
              "
            >
              <input
                type="checkbox"

                ref={allBox}

                checked={all}

                disabled={busy}

                className="
                  size-5
                  accent-indigo-600
                "

                onChange={(event) =>
                  setIds(
                    new Set(
                      event.target.checked
                        ? visible.map(
                            (item) =>
                              item._id
                          )
                        : []
                    )
                  )
                }
              />

              Select all filtered ({visible.length})
            </label>

            <span
              className="
                rounded-full
                bg-indigo-100
                px-3 py-1.5
                text-xs font-semibold
                text-indigo-700
                dark:bg-indigo-900
                dark:text-indigo-200
              "
            >
              {selected.length} selected
            </span>
          </div>

          {/* Action buttons */}

          {selected.length > 0 && (
            <div
              className="
                flex flex-wrap
                gap-2
              "
            >
              {/* Bulk Publish */}

              <button
                type="button"
                className={primary}

                disabled={
                  busy ||
                  !drafts.length
                }

                onClick={() =>
                  ask("Publish")
                }
              >
                Publish ({drafts.length})
              </button>

              {/* Bulk Unpublish */}

              <button
                type="button"
                className={neutral}

                disabled={
                  busy ||
                  !published.length
                }

                onClick={() =>
                  ask("Unpublish")
                }
              >
                Unpublish ({published.length})
              </button>

              {/* Bulk Delete */}

              <button
                type="button"
                className={danger}
                disabled={busy}

                onClick={() =>
                  ask("Delete")
                }
              >
                Delete ({selected.length})
              </button>

              {/* Clear Selection */}

              <button
                type="button"
                className={neutral}
                disabled={busy}

                onClick={() =>
                  setIds(new Set())
                }
              >
                Clear selection
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================================= */}
      {/* Operation Report                  */}
      {/* ================================= */}

      {report && (
        <div
          role="status"
          className="
            space-y-3 rounded-xl
            border border-slate-200
            p-4 text-sm
            dark:border-slate-700
          "
        >
          <strong
            className="
              block wrap-anywhere
            "
          >
            {report.ok} updated
            {" | "}
            {report.skipped} skipped
            {" | "}
            {report.errors.length} failed
          </strong>

          {/* Failed materials */}

          {report.errors.length > 0 && (
            <ul
              className="
                max-h-52 overflow-auto
                rounded-xl bg-rose-50
                p-3 text-rose-700
                dark:bg-rose-950
                dark:text-rose-300
              "
            >
              {report.errors.map(
                (error, index) => (
                  <li
                    className="
                      wrap-anywhere py-1
                    "
                    key={index}
                  >
                    {error}
                  </li>
                )
              )}
            </ul>
          )}

          <button
            type="button"
            className={neutral}

            onClick={() =>
              setReport(null)
            }
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ================================= */}
      {/* Existing Material Cards           */}
      {/* ================================= */}

      {visible.map((item) =>
        children(
          item,

          <label
            className="
              grid size-11 shrink-0
              cursor-pointer
              place-items-center
            "
          >
            <input
              type="checkbox"

              className="
                size-5
                accent-indigo-600
              "

              aria-label={
                "Select " + item.title
              }

              checked={
                ids.has(item._id)
              }

              disabled={busy}

              onChange={() =>
                setIds((old) => {
                  const next =
                    new Set(old);

                  if (
                    next.has(item._id)
                  ) {
                    next.delete(
                      item._id
                    );

                  } else {
                    next.add(
                      item._id
                    );
                  }

                  return next;
                })
              }
            />
          </label>
        )
      )}

      {/* ================================= */}
      {/* Confirmation Dialog               */}
      {/* ================================= */}

      <dialog
        ref={dialog}

        aria-labelledby={label}

        onCancel={(event) => {
          event.preventDefault();

          if (!run.current) {
            setPlan(null);
          }
        }}

        className="
          fixed inset-0 m-auto
          max-h-[90dvh]
          w-[min(30rem,94vw)]
          overflow-auto rounded-2xl
          bg-white p-5
          text-slate-900 shadow-xl
          backdrop:bg-black/50
          dark:bg-[#19223b]
          dark:text-white
        "
      >
        {plan && (
          <div className="space-y-4">
            {/* Heading */}

            <h2
              id={label}
              className="
                text-lg font-bold
              "
            >
              {plan.action}{" "}
              {plan.rows.length}{" "}
              {plan.rows.length === 1
                ? "material"
                : "materials"}?
            </h2>

            {/* Course and Folder */}

            <p
              className="
                wrap-anywhere
                text-sm text-slate-600
                dark:text-slate-300
              "
            >
              {course} / {folder}
            </p>

            {/* Selected materials */}

            <ol
              className="
                max-h-48 list-decimal
                overflow-auto
                rounded-xl
                bg-slate-100
                py-2 pl-8 pr-2
                text-sm
                dark:bg-slate-800
              "
            >
              {plan.rows.map(
                (item) => (
                  <li
                    key={item._id}
                    className="
                      wrap-anywhere py-1
                    "
                  >
                    {item.title}
                  </li>
                )
              )}
            </ol>

            {/* Skip information */}

            {plan.skipped > 0 && (
              <p
                className="
                  text-sm
                  text-slate-600
                  dark:text-slate-300
                "
              >
                {plan.skipped} already in
                the requested status.
              </p>
            )}

            {/* Delete warning */}

            {plan.action === "Delete" && (
              <p
                className="
                  rounded-xl
                  bg-rose-50 p-3
                  text-sm text-rose-700
                  dark:bg-rose-950
                  dark:text-rose-300
                "
              >
                Selected entries will be
                removed from this folder.
                Drive files will stay.
                Originals used by other
                folders will be kept.
              </p>
            )}

            {/* Processing progress */}

            {busy ? (
              <div
                role="status"
                className="space-y-2"
              >
                <progress
                  className="
                    w-full
                    accent-indigo-600
                  "
                  max={plan.rows.length}
                  value={done}
                />

                <p className="text-sm">
                  {done} / {plan.rows.length}
                  {" "}processed.
                  Keep this page open.
                </p>
              </div>
            ) : (
              <div
                className="
                  flex flex-wrap
                  justify-end gap-2
                "
              >
                {/* Cancel */}

                <button
                  type="button"

                  className={neutral}

                  onClick={() =>
                    setPlan(null)
                  }
                >
                  Cancel
                </button>

                {/* Confirm */}

                <button
                  type="button"

                  className={
                    plan.action === "Delete"
                      ? danger
                      : primary
                  }

                  onClick={execute}
                >
                  Confirm {plan.action}
                </button>
              </div>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
