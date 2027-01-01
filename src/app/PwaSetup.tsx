"use client";

import { useEffect } from "react";

export default function PwaSetup() {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    const w = window as any;

    function capture(event: Event) {
      event.preventDefault();

      w.smInstall = event;
    }

    function installed() {
      w.smInstall = null;

      w.smInstalled = true;
    }

    window.addEventListener(
      "beforeinstallprompt",
      capture
    );

    window.addEventListener(
      "appinstalled",
      installed
    );

    navigator.serviceWorker
      .register("/study-sw.js", {
        updateViaCache: "none",
      })
      .catch(() => {
        console.warn(
          "StudyMate offline page unavailable"
        );
      });
    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        capture
      );

      window.removeEventListener(
        "appinstalled",
        installed
      );
    };
  }, []);

  return null;
}
