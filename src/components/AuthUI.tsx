"use client";

import {
  useState,
  useEffect,
  type ReactNode,
  type FormEvent,
} from "react";

import {
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  UserRound,
  Moon,
  Sun,
  LoaderCircle,
} from "lucide-react";

import { api } from "@/lib/auth-api";

import GoogleSignIn from "./GoogleSignIn";

// ======================================================
// Reusable Authentication Action
// ======================================================

export function useAction() {
  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");

  async function run(
    task: () => Promise<void>
  ) {
    if (busy) {
      return;
    }

    setBusy(true);

    setError("");

    try {
      await task();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Please retry."
      );
    } finally {
      setBusy(false);
    }
  }

  return {
    busy,
    error,
    setError,
    run,
  };
}

// ======================================================
// Common Tailwind Styles
// ======================================================

const muted =
  "text-slate-600 dark:text-slate-300";

const link =
  "font-semibold text-indigo-700 hover:underline dark:text-indigo-300";

// ======================================================
// Authentication Layout
// ======================================================

type FrameProps = {
  title: string;
  error: string;
  subtitle?: string;
  children: ReactNode;
};

export function Frame({
  title,
  error,
  subtitle,
  children,
}: FrameProps) {
  const [dark, setDark] =
    useState(false);

  useEffect(() => {
    setDark(
      localStorage.getItem("sm-theme") ===
        "dark"
    );
  }, []);

  function toggleTheme() {
    localStorage.setItem(
      "sm-theme",
      dark ? "light" : "dark"
    );

    setDark(!dark);
  }

  return (
    <div
      data-dark={dark}
      className="
        flex min-h-dvh flex-col
        bg-[#f4f6fc]
        px-4 py-5
        text-sm text-slate-950
        dark:scheme-dark
        dark:bg-[#0c1121]
        dark:text-white
      "
    >
      {/* Header */}

      <header
        className="
          mx-auto flex w-full
          max-w-6xl items-center
          justify-between
        "
      >
        <a
          href="/"
          className="
            flex items-center gap-2.5
            font-display text-xl
            font-extrabold tracking-tight
          "
        >
          <span
            className="
              grid size-10 place-items-center
              rounded-xl bg-primary
              text-white
            "
          >
            <BookOpen size={22} />
          </span>

          StudyMate
        </a>

        {/* Theme Toggle */}

        <button
          type="button"
          aria-label="Toggle theme"
          aria-pressed={dark}
          onClick={toggleTheme}
          className="
            grid size-10 cursor-pointer
            place-items-center rounded-full
            border border-slate-200 bg-white
            transition-colors
            hover:bg-slate-100
            dark:border-slate-700
            dark:bg-slate-900
            dark:hover:bg-slate-800
          "
        >
          {dark ? (
            <Sun size={18} />
          ) : (
            <Moon size={18} />
          )}
        </button>
      </header>

      {/* Main Container */}

      <main
        className="
          mx-auto flex w-full
          max-w-[1020px] flex-1
          items-center justify-center
          py-6
        "
      >
        <div
          className="
            grid w-full max-w-[490px]
            overflow-hidden rounded-[28px]
            border border-slate-200
            bg-white
            shadow-[0_22px_75px_#27357712]
            min-[900px]:max-w-none
            min-[900px]:grid-cols-[45%_55%]
            dark:border-slate-700
            dark:bg-[#141d32]
          "
        >
          {/* Left Branding Panel */}

          <aside
            className="
              relative hidden flex-col
              justify-between overflow-hidden
              bg-linear-to-br
              from-[#191b55]
              via-[#3730a3]
              to-[#5648df]
              p-11 text-white
              min-[900px]:flex
            "
          >
            {/* Decorative Background */}

            <div
              aria-hidden="true"
              className="
                absolute inset-0
                bg-[radial-gradient(#ffffff25_1px,transparent_1px)]
                bg-size-[20px_20px]
              "
            />

            <div className="relative">
              {/* Batch Badge */}

              <span
                className="
                  inline-flex items-center
                  gap-2 rounded-full
                  border border-white/20
                  bg-white/10
                  px-3 py-1.5
                  text-xs font-semibold
                  tracking-wide
                "
              >
                <span
                  className="
                    size-2 rounded-full
                    bg-teal-300
                  "
                />

                HSTU · CSE 24
              </span>

              {/* Heading */}

              <h2
                className="
                  mt-7 font-display
                  text-[40px]
                  leading-[1.14]
                  font-extrabold
                  tracking-tight
                "
              >
                Your semester,

                <br />

                <span className="text-[#bfbaff]">
                  in one place.
                </span>
              </h2>

              {/* Description */}

              <p
                className="
                  mt-4 max-w-[290px]
                  text-[15px] leading-6
                  text-indigo-100
                "
              >
                Explore your courses and keep
                track of credits and weekly
                lab hours.
              </p>
            </div>

            {/* Illustration */}

            <div
              aria-hidden="true"
              className="
                relative my-6 h-52
                bg-[url(/books.svg)]
                bg-contain bg-center
                bg-no-repeat
              "
            />

            {/* Semester Information */}

            <div
              className="
                relative flex items-center
                justify-between
                border-t border-white/20
                pt-5 text-sm
                text-indigo-100
              "
            >
              <span>
                Courses · Materials · Notices
              </span>
            </div>
          </aside>

          {/* Right Authentication Panel */}

          <section
            className="
              my-auto min-w-0
              px-5 py-8
              sm:px-12 sm:py-10
              min-[900px]:px-[12%]
            "
          >
            <h1
              className="
                font-display
                text-[30px]
                leading-tight
                font-extrabold
                tracking-tight
              "
            >
              {title}
            </h1>

            {subtitle && (
              <p className={`mt-2 ${muted}`}>
                {subtitle}
              </p>
            )}

            {/* Error Message */}

            {error && (
              <p
                role="alert"
                className="
                  mt-4 rounded-xl
                  bg-rose-50 p-3
                  text-sm text-rose-900
                  wrap-anywhere
                  dark:bg-rose-950/60
                  dark:text-rose-200
                "
              >
                {error}
              </p>
            )}

            {/* Page Content */}

            <div
              className="
                mt-6 grid gap-4
                wrap-anywhere
              "
            >
              {children}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

// ======================================================
// Reusable Input Field
// ======================================================

type FieldProps = {
  name:
    | "email"
    | "name"
    | "password"
    | "confirm";

  label: string;

  hint: string;

  create?: boolean;
};

function Field({
  name,
  label,
  hint,
  create = false,
}: FieldProps) {
  const [show, setShow] =
    useState(false);

  const [value, setValue] =
    useState("");

  const password =
    name === "password" ||
    name === "confirm";

  const meter =
    create && name === "password";

  const strength =
    value.length < 8
      ? "8+ characters"
      : /\d/.test(value) &&
          /[^a-z0-9]/i.test(value)
        ? "Strong"
        : /[0-9]|[^a-z0-9]/i.test(value)
          ? "Good"
          : "Fair";

  const Icon = password
    ? LockKeyhole
    : name === "email"
      ? Mail
      : UserRound;

  return (
    <div>
      {/* Label */}

      <div
        className="
          mb-1.5 flex items-center
          justify-between
        "
      >
        <label
          htmlFor={name}
          className="font-semibold"
        >
          {label}
        </label>

        {meter && value && (
          <small className={muted}>
            {strength}
          </small>
        )}
      </div>

      {/* Input Container */}

      <div className="relative">
        <Icon
          size={17}
          aria-hidden="true"
          className="
            pointer-events-none
            absolute top-1/2 left-4 z-10
            -translate-y-1/2
            text-slate-500
            dark:text-slate-400
          "
        />

        <input
          id={name}
          name={name}
          required
          placeholder={hint}
          onChange={
            meter
              ? (e) =>
                  setValue(e.target.value)
              : undefined
          }
          autoComplete={
            password
              ? create
                ? "new-password"
                : "current-password"
              : name
          }
          type={
            password
              ? show
                ? "text"
                : "password"
              : name === "email"
                ? "email"
                : "text"
          }
          minLength={
            password && create
              ? 8
              : undefined
          }
          maxLength={
            password
              ? 128
              : name === "name"
                ? 80
                : undefined
          }
          className="
            h-12 w-full rounded-xl
            border border-slate-300
            bg-transparent
            pr-11 pl-11
            text-base
            outline-none
            placeholder:text-sm
            placeholder:text-slate-400
            transition-colors
            focus:border-indigo-500
            focus:ring-4
            focus:ring-indigo-500/10
            dark:border-slate-600
            dark:focus:border-indigo-400
          "
        />

        {/* Password Visibility */}

        {password && (
          <button
            type="button"
            aria-label={
              (show ? "Hide " : "Show ") +
              label.toLowerCase()
            }
            onClick={() =>
              setShow(!show)
            }
            className="
              absolute inset-y-0 right-0
              grid w-11 cursor-pointer
              place-items-center
              text-slate-500
              hover:text-indigo-600
              dark:text-slate-300
            "
          >
            {show ? (
              <EyeOff size={18} />
            ) : (
              <Eye size={18} />
            )}
          </button>
        )}
      </div>
    </div>
  );
}

// ======================================================
// Shared Login and Registration Page
// ======================================================

export function AuthPage({
  register = false,
}: {
  register?: boolean;
}) {
  const {
    busy,
    error,
    setError,
    run,
  } = useAction();

  // Google OAuth Error Handling

  useEffect(() => {
    const code = new URLSearchParams(
      location.search
    )
      .getAll("error")
      .at(-1);

    if (!code) {
      return;
    }

    const messages = new Map([
      [
        "unable_to_link_account",
        "Google couldn’t find a usable StudyMate account link. Contact your batch admin. (unable_to_link_account)",
      ],

      [
        "account_not_linked",
        "This email already has an account. Sign in using your original method.",
      ],

      [
        "access_denied",
        "Google sign-in was cancelled. You can try again.",
      ],

      [
        "state_mismatch",
        "Your sign-in session expired. Please try again.",
      ],

      [
        "invalid_code",
        "Google could not complete sign-in. Please try again.",
      ],
    ]);

    setError(
      messages.get(code) ||
        "Google sign-in failed. Please try again."
    );
  }, [setError]);

  // Form Submission

  function submit(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    const data = new FormData(
      e.currentTarget
    );

    run(async () => {
      const email = String(
        data.get("email")
      ).trim();

      const password = String(
        data.get("password")
      );

      if (register) {
        const name = String(
          data.get("name")
        ).trim();

        if (!name) {
          throw new Error(
            "Enter your full name."
          );
        }

        if (password.length < 8) {
          throw new Error(
            "Use at least 8 characters."
          );
        }

        if (
          password !== data.get("confirm")
        ) {
          throw new Error(
            "Passwords do not match."
          );
        }

        await api(
          "/auth/sign-up/email",
          {
            name,
            email,
            password,
          }
        );
      } else {
        await api(
          "/auth/sign-in/email",
          {
            email,
            password,
          }
        );
      }

      location.replace("/account");
    });
  }

  return (
    <Frame
      title={
        register
          ? "Create your account"
          : "Welcome back"
      }
      error={error}
      subtitle={
        register
          ? "Join HSTU CSE 24. Submit your student ID after signup."
          : "Sign in to your StudyMate account."
      }
    >
      <div>
        {/* Google Authentication */}

        <GoogleSignIn
          busy={busy}
          run={run}
        />

        {/* Authentication Form */}

        <form
          onSubmit={submit}
          className="grid gap-4"
        >
          {register && (
            <Field
              name="name"
              label="Full name"
              hint="Your full name"
            />
          )}

          <Field
            name="email"
            label="Email address"
            hint="you@example.com"
          />

          <Field
            create={register}
            name="password"
            label="Password"
            hint={
              register
                ? "At least 8 characters"
                : "Enter your password"
            }
          />

          {register && (
            <Field
              create
              name="confirm"
              label="Confirm password"
              hint="Re-enter your password"
            />
          )}

          {/* Submit Button */}

          <button
            type="submit"
            disabled={busy}
            className="
              mt-1 flex h-12
              cursor-pointer items-center
              justify-center gap-2
              rounded-xl bg-primary
              font-semibold text-white
              shadow-md shadow-indigo-500/15
              transition-colors duration-200
              hover:bg-indigo-700
              disabled:cursor-wait
              disabled:opacity-60
            "
          >
            {busy ? (
              <>
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />

                Please wait…
              </>
            ) : (
              <>
                {register
                  ? "Create account"
                  : "Sign in"}

                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>
      </div>

      {/* Switch Authentication Page */}

      <p
        className={`text-center ${muted}`}
      >
        {register
          ? "Already have an account? "
          : "New to StudyMate? "}

        <a
          className={link}
          href={
            register
              ? "/login"
              : "/register"
          }
        >
          {register
            ? "Sign in"
            : "Create account"}
        </a>
      </p>
    </Frame>
  );
}