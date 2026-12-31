"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  X,
} from "lucide-react";

import {
  api,
} from "@/lib/auth-api";

import {
  NoticeCard,
  type Row,
} from "./NoticeBoard";

import {
  ReadButton,
} from "./NoticeTools";

// ======================================================
// API ROOT
// ======================================================

const root = "/study/notices";

// ======================================================
// PROPS
// ======================================================

type Props = {
  link: string;

  close: () => void;
};

// ======================================================
// LINKED NOTICE COMPONENT
// ======================================================

export default function LinkedNotice({
  link,
  close,
}: Props) {
  const dialog =
    useRef<HTMLDialogElement>(null);

  const [row, set] =
    useState<Row | null>();

  const [tick, bump] =
    useState(0);

  // ====================================================
  // OPEN MODAL AND LISTEN FOR UPDATES
  // ====================================================

  useEffect(() => {
    const el = dialog.current!;

    el.showModal();

    const update = () => {
      bump((value) => value + 1);
    };

    window.addEventListener(
      "sm:inbox",
      update,
    );

    return () => {
      window.removeEventListener(
        "sm:inbox",
        update,
      );

      el.close();
    };
  }, []);

  // ====================================================
  // LOAD SPECIFIC NOTICE
  // ====================================================

  useEffect(() => {
    let active = true;

    const [id, version] =
      link.split("/");

    api<{
      rows: Row[];
    }>(
      root +
        "?view=live" +
        "&noticeId=" +
        id +
        "&version=" +
        version,
      undefined,
      true,
    )
      .then((data) => {
        if (!active) return;

        const notice =
          data.rows.find(
            (item) =>
              item._id === id &&
              item.version ===
                Number(version),
          );

        set(notice ?? null);
      })
      .catch(() => {
        if (active) {
          set(null);
        }
      });

    return () => {
      active = false;
    };
  }, [
    link,
    tick,
  ]);

  // ====================================================
  // UI
  // ====================================================

  return (
    <dialog
      ref={dialog}
      aria-label="Notice details"
      onCancel={(event) => {
        event.preventDefault();

        close();
      }}
      className="
        m-auto
        max-h-[85dvh]
        w-[94vw]
        max-w-2xl
        space-y-4
        overflow-auto
        rounded-3xl
        bg-white p-5
        text-slate-900
        shadow-xl
        backdrop:bg-slate-950/50
        dark:bg-[#19223b]
        dark:text-white
      "
    >
      {/* HEADER */}

      <div
        className="
          flex items-center
          justify-between
        "
      >
        <h2
          className="
            text-lg
            font-bold
          "
        >
          Notice details
        </h2>

        <button
          type="button"
          aria-label="Close"
          onClick={close}
        >
          <X />
        </button>
      </div>

      {/* LOADING */}

      {row === undefined ? (
        <p>
          Loading…
        </p>
      ) : row === null ? (
        <p>
          Notice unavailable or access
          has changed.
        </p>
      ) : (
        <>
          {/* ORIGINAL NOTICE CARD */}

          <NoticeCard
            row={row}
            root={root}
            admin={false}
            busy={false}
            update={async () => {}}
          />

          {/* ORIGINAL NOTICE READ BUTTON */}

          <ReadButton
            row={row}
            done={() =>
              bump(
                (value) => value + 1,
              )
            }
          />
        </>
      )}
    </dialog>
  );
}