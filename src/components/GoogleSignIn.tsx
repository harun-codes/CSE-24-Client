"use client";

import {
  useEffect,
  useState,
} from "react";

import Image from "next/image";

import { api } from "@/lib/auth-api";

type Props = {
  busy: boolean;

  run: (
    task: () => Promise<void>
  ) => Promise<void>;
};

export default function GoogleSignIn({
  busy,
  run,
}: Props) {
  const [enabled, setEnabled] =
    useState(false);

  // Check Google Authentication Availability

  useEffect(() => {
    let live = true;

    api<{
      google: boolean;
    }>("/auth/providers")
      .then((data) => {
        if (live) {
          setEnabled(
            data?.google === true
          );
        }
      })
      .catch(() => {
        if (live) {
          setEnabled(false);
        }
      });

    return () => {
      live = false;
    };
  }, []);

  // Start Google Authentication

  async function start() {
    const { url } = await api<{
      url: string;
    }>("/auth/sign-in/social", {
      provider: "google",

      disableRedirect: true,

      callbackURL:
        location.origin + "/account",

      errorCallbackURL:
        location.origin + location.pathname,
    });

    if (
      !url ||
      new URL(url).origin !==
        "https://accounts.google.com"
    ) {
      throw new Error(
        "Google sign-in is unavailable."
      );
    }

    location.assign(url);
  }

  if (!enabled) {
    return null;
  }

  return (
    <>
      {/* Google Button */}

      <button
        type="button"
        disabled={busy}
        onClick={() => run(start)}
        className="
          flex h-12 w-full cursor-pointer
          items-center justify-center gap-2.5
          rounded-xl border border-[#747775]
          bg-white text-sm font-medium
          text-[#1f1f1f]
          transition-colors duration-200
          hover:bg-slate-50
          focus-visible:outline-2
          focus-visible:outline-indigo-500
          disabled:cursor-wait
          disabled:opacity-60
        "
      >
        <Image
          src="/google-g.png"
          width={20}
          height={20}
          alt=""
          unoptimized
          className="h-auto"
        />

        Continue with Google
      </button>

      {/* Divider */}

      <div
        className="
          my-5 flex items-center gap-3
          text-xs text-slate-500
          dark:text-slate-400
        "
      >
        <span
          className="
            h-px flex-1
            bg-slate-200
            dark:bg-slate-700
          "
        />

        or use email

        <span
          className="
            h-px flex-1
            bg-slate-200
            dark:bg-slate-700
          "
        />
      </div>
    </>
  );
}