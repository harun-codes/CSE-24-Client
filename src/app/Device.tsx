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


type Prefs = {
  owner: string;
  key: string;
  email: boolean;
};

export function useDevice(admin: boolean) {
  const [info, set] =
    useState<Prefs>();

  const [on, show] =
    useState(false);

  const [msg, say] =
    useState("");

  const [busy, wait] =
    useState(false);

  const lock = useRef(false);

  const slot = "sm.push.owner";

  // ========================================
  // PUSH SYNC
  // ========================================

  async function sync(choice?: boolean) {
    if (admin || lock.current) {
      return;
    }

    lock.current = true;

    wait(true);

    try {
      const p =
        choice === undefined
          ? await api<Prefs>(
              "/device",
              undefined,
              true
            )
          : info;

      if (!p?.owner) {
        throw Error();
      }

      set(p);

      if (
        !("Notification" in window) ||

        !("PushManager" in window) ||

        !("serviceWorker" in navigator) ||

        !p.key
      ) {
        show(false);

        return say(
          "Push unavailable. Check browser or server settings."
        );
      }

      // Ask permission only after user action

      if (
        choice === true &&
        Notification.permission === "default"
      ) {
        await Notification.requestPermission();
      }

      const reg =
        await navigator.serviceWorker
          .getRegistration();

      if (!reg?.active) {
        return say(
          "Reload to finish app setup."
        );
      }

      const manager = reg.pushManager;

      let sub =
        await manager.getSubscription();

      const send = (action: string) =>
        api<{ own?: boolean }>(
          "/device",

          {
            action,

            owner: p.owner,

            sub: sub?.toJSON()
          },

          true
        );

      // ====================================
      // DISABLE PUSH
      // ====================================

      if (choice === false) {
        await send("off");

        localStorage.removeItem(slot);

        show(false);

        await sub?.unsubscribe();

        return say(
          "Push off on this device."
        );
      }

      // ====================================
      // CHECK BROWSER PERMISSION
      // ====================================

      if (
        Notification.permission !== "granted"
      ) {
        show(false);

        return say(
          Notification.permission === "denied"

            ? "Allow notifications in browser settings."

            : "Push is off."
        );
      }

      // ====================================
      // RESTORE PREVIOUS SUBSCRIPTION
      // ====================================

      if (
        choice === undefined &&

        localStorage.getItem(slot) !== p.owner
      ) {
        if (
          !sub ||
          !(await send("check")).own
        ) {
          show(false);

          return say(
            "Push is off for this account."
          );
        }
      }

      // ====================================
      // CREATE OR RECONNECT SUBSCRIPTION
      // ====================================

      if (!sub) {
        sub = await manager.subscribe({
          userVisibleOnly: true,

          applicationServerKey: p.key
        });
      }

      await send("on");

      localStorage.setItem(
        slot,
        p.owner
      );

      show(true);

      say(
        "Push enabled on this device."
      );
    } catch {
      say(
        "Could not confirm push. Check connection and reload."
      );
    } finally {
      lock.current = false;

      wait(false);
    }
  }

  // ========================================
  // AUTOMATIC RECONNECTION
  // ========================================

  useEffect(() => {
    const refresh = () => {
      void sync();
    };

    refresh();

    window.addEventListener(
      "online",
      refresh
    );

    return () =>
      window.removeEventListener(
        "online",
        refresh
      );
  }, [admin]);

  // ========================================
  // EMAIL PREFERENCE
  // ========================================

  async function email(value: boolean) {
    if (!info || lock.current) {
      return;
    }

    lock.current = true;

    wait(true);

    try {
      await api(
        "/device",

        {
          action: "email",

          owner: info.owner,

          value
        },

        true
      );

      set({
        ...info,

        email: value
      });

      say("Email preference saved.");
    } catch {
      say(
        "Could not save email preference."
      );
    } finally {
      lock.current = false;

      wait(false);
    }
  }

  return {
    info,
    on,
    msg,
    busy,
    sync,
    email
  };
}

// ==========================================
// DEVICE SETTINGS COMPONENT
// ==========================================

export function Device({
  settings
}: {
  settings: ReturnType<typeof useDevice>
}) {
  const {
    info,
    on,
    msg,
    busy,
    sync,
    email
  } = settings;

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

          <label className="flex items-center gap-2 cursor-pointer">

            <input
              type="checkbox"

              className="h-4 w-4 accent-indigo-600"

              checked={on}

              disabled={busy || !info}

              onChange={e =>
                void sync(e.target.checked)
              }
            />

            Push on this device

          </label>

          <label className="flex items-center gap-2 cursor-pointer">

            <input
              type="checkbox"

              className="h-4 w-4 accent-indigo-600"

              checked={!!info?.email}

              disabled={busy || !info}

              onChange={e =>
                void email(e.target.checked)
              }
            />

            Daily email · 10 PM

          </label>

          <p role="status">
            {msg}
          </p>
        </div>
      </details>
    </div>
  );
}
