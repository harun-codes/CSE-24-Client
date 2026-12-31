import { Wrench } from "lucide-react";

type Props = {
  site: {
    name: string;
  };

  busy: boolean;
  dark: boolean;
  error: string;
  logout: () => void;
};

export default function MaintenanceScreen({
  site,
  busy,
  dark,
  error,
  logout,
}: Props) {
  return (
    <div
      data-dark={dark}
      className="
        grid min-h-dvh
        place-items-center
        bg-[#f6f7fd] p-5
        text-slate-900
        dark:bg-[#101629]
        dark:text-white
      "
    >
      <section
        className="
          w-full max-w-lg
          rounded-3xl border
          border-slate-200
          bg-white p-8 text-center
          shadow-xl
          dark:border-slate-700
          dark:bg-[#19223b]
        "
      >
        <div
          className="
            mx-auto mb-5
            grid size-20
            place-items-center
            rounded-3xl bg-amber-100
            text-amber-600
            dark:bg-amber-950
            dark:text-amber-300
          "
        >
          <Wrench size={38} />
        </div>

        <p
          className="
            mb-2 text-sm
            font-semibold uppercase
            tracking-widest
            text-indigo-600
            dark:text-indigo-300
          "
        >
          {site.name}
        </p>

        <h1 className="text-2xl font-bold">
          Under Maintenance
        </h1>

        <p
          className="
            mt-4 text-sm leading-7
            text-slate-600
            dark:text-slate-300
          "
        >
          We are currently updating
          the platform. Please check back
          shortly.
        </p>

        <p className="mt-3 text-xs opacity-70">
          This page checks automatically
          every 30 seconds.
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            className="
              rounded-xl bg-indigo-600
              px-5 py-3 font-semibold
              text-white hover:bg-indigo-700
            "
            onClick={() =>
              window.location.reload()
            }
          >
            Try Again
          </button>

          <button
            type="button"
            className="
              rounded-xl border
              border-slate-300
              px-5 py-3 font-semibold
              dark:border-slate-600
            "
            disabled={busy}
            onClick={logout}
          >
            Sign Out
          </button>
        </div>

        {error && (
          <p className="mt-4 text-sm text-rose-500">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}