"use client";

export default function Problem({
  retry,
  reset,
}: {
  retry?: () => void;

  reset?: () => void;

  error: Error;
}) {
  return (
    <main className="sm-state">
      <section role="alert">
        <b>StudyMate</b>

        <h1>
          Could not display this page
        </h1>

        <p>
          আবার চেষ্টা করো অথবা হোম পেজে ফিরে যাও।
        </p>

        <button
          onClick={
            retry ??
            reset ??
            (() => location.reload())
          }
        >
          Try again
        </button>

        <a href="/">
          Home
        </a>
      </section>
    </main>
  );
}
