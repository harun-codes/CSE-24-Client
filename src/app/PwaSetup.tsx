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

    navigator.serviceWorker
      .register("/study-sw.js", {
        updateViaCache: "none",
      })
      .catch(() => {
        console.warn(
          "StudyMate offline page unavailable"
        );
      });
  }, []);

  return null;
}
