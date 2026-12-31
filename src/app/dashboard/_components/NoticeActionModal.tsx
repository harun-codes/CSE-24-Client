"use client";

import {
  useEffect,
  useRef,
  useState,
  useId,
} from "react";

import {
  Archive,
  CalendarClock,
  LoaderCircle,
  RotateCcw,
  Send,
  Users,
  X,
  Clock3,
  AlertCircle,
} from "lucide-react";

// ==========================================
// TYPES
// ==========================================

type Request = {
  action: string;

  row: {
    title: string;

    target: string;

    state: string;

    category: string;
  };

  start: number | null;

  end: number | null;

  run: () => Promise<void>;
};

// ==========================================
// BANGLADESH DATE FORMAT
// ==========================================

function when(ms: number) {
  return new Date(ms).toLocaleString(
    "en-GB",

    {
      timeZone: "Asia/Dhaka",

      day: "2-digit",

      month: "short",

      year: "numeric",

      hour: "2-digit",

      minute: "2-digit",

      hour12: true,
    }
  );
}

// ==========================================
// REUSABLE MODAL HOOK
// ==========================================

export function useNoticeAction() {
  const [pending, ask] =
    useState<Request | null>(null);

  const noticeModal = pending ? (
    <NoticeActionModal
      request={pending}

      close={() => ask(null)}
    />
  ) : null;

  return {
    ask,

    noticeModal,
  };
}

// ==========================================
// MODAL COMPONENT
// ==========================================

function NoticeActionModal({
  request,

  close,
}: {
  request: Request;

  close: () => void;
}) {
  // REFERENCES

  const ref =
    useRef<HTMLDialogElement>(null);

  const cancel =
    useRef<HTMLButtonElement>(null);

  const sending =
    useRef(false);

  // STATES

  const [busy, lock] =
    useState(false);

  const [error, say] =
    useState("");

  const id = useId();

  // REQUEST INFORMATION

  const {
    action,

    row,

    start,

    end,

    run,
  } = request;

  // ========================================
  // ACTION TYPES
  // ========================================

  const publish =
    action === "publish";

  const archive =
    action === "archive";

  const scheduled =
    start !== null;

  // ========================================
  // ACTION ICON
  // ========================================

  const Icon = publish
    ? scheduled
      ? CalendarClock
      : Send

    : archive
      ? Archive
      : RotateCcw;

  // ========================================
  // CONFIRM BUTTON LABEL
  // ========================================

  const label = publish
    ? scheduled
      ? "Schedule"
      : "Publish Now"

    : archive
      ? "Archive"
      : "Return to Draft";

  // ========================================
  // MODAL TITLE
  // ========================================

  const title = publish
    ? scheduled
      ? "Schedule this notice?"
      : "Publish this notice?"

    : archive
      ? "Archive this notice?"
      : "Return this notice to draft?";

  // ========================================
  // MODAL DESCRIPTION
  // ========================================

  const description = publish
    ? scheduled
      ? "Students in the selected audience will see this notice at the scheduled publication time."

      : "Students in the selected audience will be able to read this notice and download its attachments immediately."

    : archive
      ? row.state === "Scheduled"
        ? "This will cancel the scheduled publication and move the notice to Archive."

        : "Students will no longer have access to this notice or its attachments. You can restore it later."

      : "This notice will return to drafts. Its publication schedule and expiry will be cleared so you can edit it before publishing again.";

  // ========================================
  // ACTION COLORS
  // ========================================

  const iconColor = archive
    ? "bg-amber-100 text-amber-700 " +
      "dark:bg-amber-950 dark:text-amber-300"

    : publish && scheduled
      ? "bg-blue-100 text-blue-700 " +
        "dark:bg-blue-950 dark:text-blue-300"

      : "bg-indigo-100 text-indigo-600 " +
        "dark:bg-indigo-950 dark:text-indigo-300";

  const buttonColor = archive
    ? "bg-amber-700 hover:bg-amber-800"

    : publish && scheduled
      ? "bg-blue-600 hover:bg-blue-700"

      : "bg-indigo-600 hover:bg-indigo-700";

  // ========================================
  // OPEN MODAL
  // ========================================

  useEffect(() => {
    const dialog = ref.current;

    if (!dialog) return;

    const previous =
      document.body.style.overflow;

    if (!dialog.open) {
      dialog.showModal();
    }

    document.body.style.overflow =
      "hidden";

    cancel.current?.focus();

    return () => {
      if (dialog.open) {
        dialog.close();
      }

      document.body.style.overflow =
        previous;
    };
  }, []);

  // ========================================
  // CLOSE MODAL
  // ========================================

  function dismiss() {
    if (sending.current) {
      return;
    }

    close();
  }

  // ========================================
  // CONFIRM ACTION
  // ========================================

  async function submit() {
    // PREVENT DUPLICATE REQUEST

    if (sending.current) return;

    // RECHECK SCHEDULE TIME

    if (
      (
        start !== null &&
        start <= Date.now()
      ) ||

      (
        end !== null &&
        end <= (start ?? Date.now())
      )
    ) {
      say(
        "The selected time has passed. Cancel and choose a new time."
      );

      return;
    }

    sending.current = true;

    lock(true);

    say("");

    try {
      await run();

      close();
    } catch (error) {
      say(
        error instanceof Error
          ? error.message
          : "Update failed. Refresh the notice and try again."
      );
    } finally {
      sending.current = false;

      lock(false);
    }
  }

  // ========================================
  // USER INTERFACE
  // ========================================

  return (
    <dialog
      ref={ref}

      aria-labelledby={id}

      aria-describedby={
        id + "-desc"
      }

      onCancel={(event) => {
        event.preventDefault();

        dismiss();
      }}

      onClick={(event) => {
        if (
          event.target ===
          event.currentTarget
        ) {
          dismiss();
        }
      }}

      className="
        fixed inset-0 m-auto
        max-h-[90dvh]
        w-[calc(100%_-_2rem)]
        max-w-md
        overflow-y-auto
        rounded-3xl
        border-0
        bg-white
        p-0
        text-slate-900
        shadow-2xl
        backdrop:bg-slate-950/50
        backdrop:backdrop-blur-sm
        dark:bg-[#19223b]
        dark:text-white
      "
    >
      <div className="p-5 sm:p-6">

        {/* ================================
            MODAL HEADER
        ================================ */}

        <div
          className="
            flex items-start
            justify-between gap-4
          "
        >
          {/* ACTION ICON */}

          <span
            className={
              "grid size-14 shrink-0 " +
              "place-items-center " +
              "rounded-2xl " +
              iconColor
            }
          >
            <Icon
              size={26}
              strokeWidth={2}
            />
          </span>

          {/* CLOSE BUTTON */}

          <button
            type="button"

            aria-label="Close confirmation"

            disabled={busy}

            onClick={dismiss}

            className="
              grid size-10
              place-items-center
              rounded-full
              text-slate-500
              transition-colors
              hover:bg-slate-100
              hover:text-slate-900
              disabled:cursor-not-allowed
              disabled:opacity-40
              dark:text-slate-300
              dark:hover:bg-slate-700
              dark:hover:text-white
            "
          >
            <X size={21} />
          </button>
        </div>

        {/* ================================
            TITLE AND DESCRIPTION
        ================================ */}

        <h2
          id={id}

          className="
            mt-5 text-xl
            font-bold
            leading-snug
            tracking-tight
          "
        >
          {title}
        </h2>

        <p
          id={id + "-desc"}

          className="
            mt-2 text-sm
            leading-6
            text-slate-600
            dark:text-slate-300
          "
        >
          {description}
        </p>

        {/* ================================
            NOTICE INFORMATION CARD
        ================================ */}

        <div
          className="
            my-5 space-y-3
            rounded-2xl border
            border-slate-200
            bg-slate-50
            p-4
            dark:border-slate-700
            dark:bg-slate-800
          "
        >
          {/* CATEGORY AND STATUS */}

          <div
            className="
              flex flex-wrap
              items-center gap-2
            "
          >
            <span
              className="
                rounded-lg
                bg-indigo-100
                px-2.5 py-1
                text-xs font-semibold
                text-indigo-700
                dark:bg-indigo-950
                dark:text-indigo-300
              "
            >
              {row.category}
            </span>

            <span
              className="
                rounded-lg
                bg-slate-200
                px-2.5 py-1
                text-xs font-semibold
                text-slate-700
                dark:bg-slate-700
                dark:text-slate-200
              "
            >
              {row.state}
            </span>
          </div>

          {/* NOTICE TITLE */}

          <p
            className="
              break-words
              text-base font-semibold
              leading-6
              text-slate-900
              dark:text-white
            "
          >
            {row.title}
          </p>

          {/* TARGET AUDIENCE */}

          <div
            className="
              flex items-center
              gap-2 text-sm
              text-slate-600
              dark:text-slate-300
            "
          >
            <Users
              size={17}
              className="shrink-0"
            />

            <span className="break-words">
              {row.target}
            </span>
          </div>

          {/* PUBLISH AND EXPIRY TIMES */}

          {publish && (
            <div
              className="
                space-y-3
                border-t border-slate-200
                pt-3
                dark:border-slate-700
              "
            >
              {/* PUBLISH TIME */}

              <div
                className="
                  flex items-start gap-2
                "
              >
                <CalendarClock
                  size={17}

                  className="
                    mt-0.5 shrink-0
                    text-indigo-500
                  "
                />

                <div>
                  <p
                    className="
                      text-xs
                      text-slate-500
                      dark:text-slate-400
                    "
                  >
                    Publication
                  </p>

                  <p
                    className="
                      mt-0.5 text-sm
                      font-semibold
                    "
                  >
                    {start === null
                      ? "Immediately"
                      : when(start) +
                        " · Dhaka"}
                  </p>
                </div>
              </div>

              {/* EXPIRY TIME */}

              <div
                className="
                  flex items-start gap-2
                "
              >
                <Clock3
                  size={17}

                  className="
                    mt-0.5 shrink-0
                    text-slate-500
                  "
                />

                <div>
                  <p
                    className="
                      text-xs
                      text-slate-500
                      dark:text-slate-400
                    "
                  >
                    Expiry
                  </p>

                  <p
                    className="
                      mt-0.5 text-sm
                      font-semibold
                    "
                  >
                    {end === null
                      ? "No expiry"
                      : when(end) +
                        " · Dhaka"}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ================================
            ERROR MESSAGE
        ================================ */}

        {error && (
          <div
            role="alert"

            className="
              mb-4 flex
              items-start gap-2
              rounded-xl
              bg-red-50 p-3
              text-sm text-red-800
              dark:bg-red-950
              dark:text-red-200
            "
          >
            <AlertCircle
              size={18}

              className="
                mt-0.5 shrink-0
              "
            />

            <span>
              {error}
            </span>
          </div>
        )}

        {/* ================================
            MODAL FOOTER
        ================================ */}

        <div
          className="
            flex flex-col-reverse
            gap-3 border-t
            border-slate-200
            pt-5
            sm:flex-row
            sm:justify-end
            dark:border-slate-700
          "
        >
          {/* CANCEL BUTTON */}

          <button
            ref={cancel}

            type="button"

            disabled={busy}

            onClick={dismiss}

            className="
              inline-flex min-h-11
              items-center
              justify-center
              rounded-xl border
              border-slate-300
              bg-white px-5 py-2.5
              text-sm font-semibold
              text-slate-700
              transition-colors
              hover:bg-slate-100
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-indigo-500
              disabled:cursor-not-allowed
              disabled:opacity-50
              dark:border-slate-600
              dark:bg-slate-800
              dark:text-white
              dark:hover:bg-slate-700
            "
          >
            Cancel
          </button>

          {/* CONFIRM BUTTON */}

          <button
            type="button"

            disabled={busy}

            onClick={() =>
              void submit()
            }

            className={
              "inline-flex min-h-11 " +
              "items-center justify-center " +
              "gap-2 rounded-xl " +
              "px-5 py-2.5 text-sm " +
              "font-semibold text-white " +
              "shadow-sm transition-colors " +
              "focus-visible:outline-none " +
              "focus-visible:ring-2 " +
              "focus-visible:ring-indigo-500 " +
              "disabled:cursor-not-allowed " +
              "disabled:opacity-60 " +
              buttonColor
            }
          >
            {busy ? (
              <LoaderCircle
                size={18}

                className="
                  motion-safe:animate-spin
                "
              />
            ) : (
              <Icon size={17} />
            )}

            {busy
              ? "Updating..."
              : label}
          </button>
        </div>
      </div>
    </dialog>
  );
}