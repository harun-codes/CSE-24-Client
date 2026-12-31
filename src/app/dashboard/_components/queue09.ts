import {
  sha256,
} from "@noble/hashes/sha2.js";

import {
  bytesToHex,
} from "@noble/hashes/utils.js";

import {
  api,
} from "@/lib/auth-api";



// ==========================================
// Types
// ==========================================

type Entry = {
  id: string;

  file: File;

  offset: number;
};

type Result = {
  id?: string;

  action?: string;

  next?: number;

  error?: string;
};

// ==========================================
// Configuration
// ==========================================

const base = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000/api"
).replace(/\/$/, "");

const step = 4 * 1024 * 1024;

const wait = (
  ms: number
) =>
  new Promise<void>((resolve) =>
    setTimeout(resolve, ms)
  );

// ==========================================
// Upload Single PDF
// ==========================================

export async function sendPdf(
  entry: Entry,

  cid: string,

  fid: string,

  live: () => boolean,

  progress: (n: number) => void,

  status: (message: string) => void
) {
  const {
    id,
    file,
  } = entry;

  // ========================================
  // Calculate Browser SHA-256
  // ========================================

  status(
    "Checking " + file.name
  );

  const hash = sha256.create();

  for (
    let i = 0;
    i < file.size;
    i += step
  ) {
    if (!live()) {
      throw new Error(
        "Upload stopped"
      );
    }

    const part = await file
      .slice(i, i + step)
      .arrayBuffer();

    hash.update(
      new Uint8Array(part)
    );
  }

  const fingerprint =
    bytesToHex(hash.digest());

  let offset = entry.offset;

  let preflight = offset === 0;

  let failures = 0;

  // ========================================
  // Upload Loop
  // ========================================

  while (live()) {
    const end = Math.min(
      file.size,
      offset + step
    );

    const query =
      new URLSearchParams({
        name: file.name,

        id,

        sha256: fingerprint,

        total: String(file.size),

        offset: String(offset),
      });

    // ======================================
    // Duplicate Check
    // ======================================

    if (preflight) {
      query.set("check", "1");
    }

    status(
      preflight
        ? "Checking for duplicates…"
        : end === file.size
          ? "Validating and saving…"
          : "Uploading…"
    );

    let response: Response;

    let result: Result;

    try {
      // Authentication

      const { token } =
        await api<{
          token: string;
        }>("/auth/token");

      if (!live()) {
        throw new Error(
          "Upload stopped"
        );
      }

      // Send Request

      response = await fetch(
        base +
          "/admin/materials/upload/" +
          cid +
          "/" +
          fid +
          "?" +
          query,

        {
          method: "POST",

          credentials: "include",

          signal:
            AbortSignal.timeout(
              480000
            ),

          headers: {
            Authorization:
              "Bearer " + token,

            "Content-Type":
              "application/pdf",
          },

          body: preflight
            ? undefined
            : file.slice(
                offset,
                end
              ),
        }
      );

      result = await response
        .json()
        .catch(() => ({}));

      if (
        response.status === 503
      ) {
        throw new Error(
          result.error ||
            "Service unavailable"
        );
      }

    } catch (error) {
      if (
        !live() ||
        ++failures > 3
      ) {
        throw error;
      }

      status(
        "Retrying " +
          failures +
          "/3"
      );

      await wait(
        failures * 2000
      );

      continue;
    }

    // ======================================
    // Saved / Linked / Duplicate
    // ======================================

    if (
      response.status === 201 &&
      result.id
    ) {
      return {
        id: result.id,

        action:
          result.action || "saved",
      };
    }

    // ======================================
    // Error Handling
    // ======================================

    if (!response.ok) {
      if (
        response.status === 410 ||
        response.status === 422
      ) {
        progress(0);
      }

      throw new Error(
        result.error ||
          "HTTP " + response.status
      );
    }

    // ======================================
    // Synchronize Offset
    // ======================================

    const next = result.next;

    if (
      typeof next !== "number" ||

      !Number.isSafeInteger(next) ||

      next < 0 ||

      next >= file.size
    ) {
      throw new Error(
        "Unexpected upload response"
      );
    }

    if (
      !preflight &&
      next <= offset
    ) {
      failures++;

      if (failures > 3) {
        throw new Error(
          "Upload stalled"
        );
      }

      await wait(
        failures * 2000
      );

    } else {
      failures = 0;
    }

    preflight = false;

    offset = next;

    progress(next);
  }

  throw new Error(
    "Upload stopped"
  );
}