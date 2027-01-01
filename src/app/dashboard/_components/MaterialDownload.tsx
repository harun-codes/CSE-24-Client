"use client";
import { Save } from "@/app/Device";

import { useState } from "react";

import {
  Download,
  LoaderCircle,
} from "lucide-react";

import { api } from "@/lib/auth-api";

// ==========================================
// TYPES
// ==========================================

type Props = {
  doc:
    | {
        getData: () =>
          Promise<Uint8Array>;
      }
    | null
    | undefined;

  path: string;

  title: string;

  bytes: number;
};

// ==========================================
// MATERIAL DOWNLOAD
// ==========================================

export default function MaterialDownload({
  doc,
  path,
  title,
  bytes,
}: Props) {
  const [busy, lock] =
    useState(false);

  const [message, say] =
    useState("");

  async function download() {
    if (!doc || busy) return;

    lock(true);

    say("");

    try {
      // Get material ID

      const id = new URL(
        path,
        location.origin,
      ).searchParams.get("pdf");

      // Load complete PDF

      const data =
        await doc.getData();

      if (
        data.byteLength !== bytes
      ) {
        throw new Error(
          "Incomplete PDF.",
        );
      }

      // Create PDF blob

      const blob = new Blob(
        [
          new Uint8Array(data),
        ],
        {
          type: "application/pdf",
        },
      );

      const url =
        URL.createObjectURL(blob);

      const link =
        document.createElement("a");

      link.href = url;

      link.download =
        title.replace(
          /\.pdf$/i,
          "",
        ) + ".pdf";

      document.body.append(link);

      link.click();

      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 60000);

      // Record aggregate download

      if (id) {
        void api(
          "/study/reading/download",

          {
            id,
          },

          true,
        ).catch(() => {
          console.warn(
            "Download count unavailable.",
          );
        });
      }
    } catch {
      say(
        "Download failed. Try again.",
      );
    } finally {
      lock(false);
    }
  }

  return (
    <div
      className="
        absolute bottom-3 right-3 z-10
        flex flex-col items-end gap-2
      "
    >
      <Save
        doc={doc}
        title={title}
        bytes={bytes}
      />

      {message && (
        <p
          role="alert"
          className="
            rounded-xl bg-white
            p-3 text-sm
            text-rose-600 shadow
            dark:bg-slate-900
            dark:text-rose-300
          "
        >
          {message}
        </p>
      )}

      <button
        type="button"
        className="
          inline-flex min-h-11
          items-center justify-center
          gap-2 rounded-xl
          bg-indigo-600 px-4 py-2
          text-sm font-semibold
          text-white shadow-lg
          transition
          hover:bg-indigo-700
          disabled:opacity-50
        "
        disabled={!doc || busy}
        onClick={download}
      >
        {busy ? (
          <LoaderCircle
            size={18}
            className="animate-spin"
          />
        ) : (
          <Download size={18} />
        )}

        {busy
          ? "Preparing…"
          : "Download PDF"}
      </button>
    </div>
  );
}