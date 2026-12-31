"use client";

import type { FormEvent } from "react";

import {
  Frame,
  useAction,
} from "@/components/AuthUI";

import {
  authStyles as s,
} from "@/components/auth-styles";

import { api } from "@/lib/auth-api";

import {
  useDashboardAccess,
} from "@/lib/use-dashboard-access";

export default function AccountPage() {
  const {
    user,
    error: accessError,
  } = useDashboardAccess();

  const {
    busy,
    error,
    run,
  } = useAction();

  const rejected =
    user?.status === "rejected";

  const form =
    rejected ||
    (
      user?.status === "pending" &&
      !user.studentId
    );

  function apply(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (busy) {
      return;
    }

    const studentId = new FormData(
      e.currentTarget
    ).get("studentId");

    run(async () => {
      await api(
        "/student/apply",
        {
          studentId,
        },
        true
      );

      location.reload();
    });
  }

  const title = !user
    ? accessError
      ? "Account unavailable"
      : "Checking session…"
    : rejected
      ? "Application rejected"
      : form
        ? "Submit student ID"
        : user.status === "pending"
          ? "Awaiting approval"
          : "Account suspended";

  return (
    <Frame
      title={title}
      error={accessError || error}
    >
      <div className="grid w-full min-w-0 gap-4 wrap-anywhere">
        {/* Account information */}

        {user && (
          <p className={s.hint}>
            {user.name} ·{" "}
            {user.studentId || "CSE 24"}
          </p>
        )}

        {/* Rejection or suspension reason */}

        {user?.reason && (
          <p
            role="alert"
            className={s.alert}
          >
            {user.reason}
          </p>
        )}

        {/* Student application */}

        {form && (
          <form
            className={s.form}
            onSubmit={apply}
          >
            <label className={s.label}>
              Student ID

              <input
                name="studentId"
                className={
                  s.input +
                  " min-w-0 text-base"
                }
                inputMode="numeric"
                pattern="[0-9]{1,32}"
                maxLength={32}
                required
                disabled={busy}
                placeholder="Enter your student ID"
              />
            </label>

            <button
              type="submit"
              className={s.submit}
              disabled={busy}
            >
              {busy
                ? "Please wait…"
                : rejected
                  ? "Reapply"
                  : "Submit application"}
            </button>
          </form>
        )}

        {/* Account actions */}

        {(user || accessError) && (
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-between">
            <button
              type="button"
              className={
                s.action + " min-h-11"
              }
              disabled={busy}
              onClick={() =>
                location.reload()
              }
            >
              Refresh status
            </button>

            {user ? (
              <button
                type="button"
                className={
                  s.action + " min-h-11"
                }
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await api(
                      "/auth/sign-out",
                      {}
                    );

                    location.replace(
                      "/login"
                    );
                  })
                }
              >
                Sign out
              </button>
            ) : (
              <a
                href="/login"
                className={
                  s.link +
                  " grid min-h-11 place-items-center"
                }
              >
                Sign in
              </a>
            )}
          </div>
        )}
      </div>
    </Frame>
  );
}