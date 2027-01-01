"use client";

import {
  useEffect,
  useState,
  useRef
} from "react";

import { api } from "@/lib/auth-api";

import { vault } from "./vault";

const style =
  "cursor-pointer rounded-xl px-3 py-2 text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50";

// ==========================================
// INSTALL BUTTON
// ==========================================

export function Install() {
  const [show, set] = useState(false);

  useEffect(() => {
    const hide = () => set(false);

    if (
      !matchMedia(
        "(display-mode: standalone)"
      ).matches &&
      !(navigator as any).standalone &&
      !(window as any).smInstalled
    ) {
      set(true);
    }

    window.addEventListener(
      "appinstalled",
      hide
    );

    return () =>
      window.removeEventListener(
        "appinstalled",
        hide
      );
  }, []);

  return show ? (
    <button
      className={style}
      type="button"

      onClick={async () => {
        const w = window as any;

        const prompt = w.smInstall;

        if (prompt) {
          w.smInstall = null;

          try {
            await prompt.prompt();

            await prompt.userChoice;

            return;
          } catch {}
        }

        alert(
          "Android: Chrome menu → Install and create shortcut → Install.\\n\\niPhone: Safari → Share → Add to Home Screen.\\n\\nDesktop: Use the install icon if available."
        );
      }}
    >
      Install StudyMate
    </button>
  ) : null;
}

// ==========================================
// SAVE OFFLINE
// ==========================================

export function Save({
  doc,
  title,
  bytes
}: {
  doc?: {
    getData: () => Promise<Uint8Array>
  } | null;

  title: string;

  bytes: number;
}) {
  const modal =
    useRef<HTMLDialogElement>(null);

  const [busy, set] =
    useState(false);

  const [msg, say] =
    useState("");

  return (
    <>
      <button
        type="button"
        className={style}
        disabled={!doc || busy}

        onClick={() => {
          say("");

          modal.current?.showModal();
        }}
      >
        Save offline
      </button>

      <dialog
        className="m-auto w-96 max-w-[94vw] rounded-2xl bg-white p-5 text-slate-900 backdrop:bg-black/50"

        ref={modal}

        onClose={() =>
          modal.current
            ?.querySelector("form")
            ?.reset()
        }
      >
        <form
          autoComplete="off"

          onSubmit={async event => {
            event.preventDefault();

            if (!doc || busy) return;

            const form =
              event.currentTarget;

            const data =
              new FormData(form);

            const pass =
              String(data.get("pass"));

            if (
              pass !== data.get("repeat")
            ) {
              say(
                "Passphrases do not match."
              );

              return;
            }

            set(true);

            say("Saving PDF…");

            try {
              const cache =
                await caches.open(
                  "sm-reader-1"
                );

              if (
                !await cache.match(
                  "/sm22/read.html"
                )
              ) {
                throw Error();
              }

              const me = await api<{
                email: string
              }>(
                "/me",
                undefined,
                true
              );

              const pdf =
                new Uint8Array(
                  await doc.getData()
                );

              if (
                !me.email ||
                !bytes ||
                pdf.length !== bytes
              ) {
                throw Error();
              }

              const v = await vault(
                me.email,
                pass,
                true
              );

              const hash =
                await crypto.subtle.digest(
                  "SHA-256",
                  pdf
                );

              const name =
                v.root +
                "pdf-" +
                Array.from(
                  new Uint8Array(hash)
                ).join("-");

              const t = await v.seal(
                name + "-title",

                new TextEncoder()
                  .encode(title)
              );

              const len = new DataView(
                new ArrayBuffer(4)
              );

              len.setUint32(0, t.size);

              await v.db.put(
                name,

                new Response(
                  new Blob([
                    len.buffer,

                    t,

                    await v.seal(
                      name,
                      pdf
                    )
                  ])
                )
              );

              say(
                "Saved successfully. Open Offline library using your account email and offline passphrase."
              );

              form.reset();
            } catch (error) {
              say(
                error instanceof DOMException &&
                error.name === "QuotaExceededError"

                  ? "Storage full. Remove a saved PDF."

                  : "Check your offline passphrase, connection and app update. Then retry."
              );
            } finally {
              set(false);
            }
          }}
        >
          <h3 className="text-xl font-bold">
            Save offline
          </h3>

          <p className="my-3 text-sm">
            Choose a separate passphrase on
            first save. Use the same passphrase
            for every PDF. Saved copies remain
            after logout.
          </p>

          {["pass", "repeat"].map((x, i) => (
            <input
              key={x}

              type="password"

              name={x}

              required

              minLength={12}

              autoComplete="new-password"

              placeholder={
                i
                  ? "Repeat passphrase"
                  : "12+ character passphrase"
              }

              className="mb-3 w-full rounded-xl border p-3"
            />
          ))}

          <button
            className={style}
            disabled={busy}
          >
            {busy ? "Saving…" : "Save"}
          </button>

          <button
            type="button"
            className="p-3"
            disabled={busy}

            onClick={() =>
              modal.current?.close()
            }
          >
            Close
          </button>

          <p
            role="status"
            className="mt-3 text-sm"
          >
            {msg}
          </p>
        </form>
      </dialog>
    </>
  );
}

// ==========================================
// DEVICE NOTIFICATION SETTINGS
// ==========================================

export function Device() {
  const [key, setKey] =
    useState("");

  const [email, setEmail] =
    useState(false);

  const [msg, say] =
    useState("");

  const [reg, setReg] =
    useState<ServiceWorkerRegistration>();

  useEffect(() => {
    api<{
      key: string;
      email: boolean;
    }>("/device", undefined, true)

      .then(data => {
        setKey(data.key);

        setEmail(data.email);
      })

      .catch(() =>
        say("Settings unavailable")
      );

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready
        .then(setReg);
    }
  }, []);

  async function push(on: boolean) {
    if (
      !reg ||
      !("PushManager" in window)
    ) {
      say("Push unavailable on this device.");

      return;
    }

    try {
      if (on && !key) {
        say("Push is not configured.");

        return;
      }

      const sub = on
        ? await reg.pushManager.subscribe({
            userVisibleOnly: true,

            applicationServerKey: key,
          })

        : await reg.pushManager
            .getSubscription();

      if (!on) {
        await sub?.unsubscribe();
      }

      await api(
        "/device",

        {
          action: on ? "on" : "off",

          sub: sub?.toJSON(),
        },

        true
      );

      say(
        on
          ? "Push enabled for this session."
          : "Push disabled."
      );
    } catch {
      say(
        "Check notification permission and internet connection."
      );
    }
  }

  return (
    <div className="grid gap-3 px-4 py-3 text-sm">

      <Install />

      <a
        className={style}
        href="/sm22/read.html"
      >
        Offline library
      </a>

      <details>
        <summary className="cursor-pointer font-semibold">
          Notification settings
        </summary>

        <div className="mt-3 grid gap-2">
          <button
            className={style}
            type="button"
            onClick={() => push(true)}
          >
            Enable push
          </button>

          <button
            className="rounded-xl border p-2"
            type="button"
            onClick={() => push(false)}
          >
            Disable push
          </button>

          <label className="block">
            <input
              type="checkbox"

              checked={email}

              onChange={async event => {
                const value =
                  event.target.checked;

                try {
                  await api(
                    "/device",

                    {
                      action: "email",
                      value
                    },

                    true
                  );

                  setEmail(value);

                  say("Preference saved.");
                } catch {
                  say(
                    "Could not save preference."
                  );
                }
              }}
            />

            {" "}Email updates when available
          </label>

          <p role="status">
            {msg}
          </p>
        </div>
      </details>
    </div>
  );
}
