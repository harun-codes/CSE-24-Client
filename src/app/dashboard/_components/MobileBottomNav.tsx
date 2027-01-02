import {
  useEffect,
  useRef,
} from "react";

import {
  House,
  Library,
  FileText,
  UserRound,
  Settings,
  Users,
  UserCheck,
  type LucideIcon,
} from "lucide-react";

import type {
  Tab,
} from "./DashboardShell";

// ==========================================
// Component Types
// ==========================================

type Props = {
  admin: boolean;
  tab: Tab;
  select: (id: Tab) => void;
};

type LinkItem = [
  Tab,
  string,
  LucideIcon
];

// ==========================================
// Student Navigation
// ==========================================

const studentItems: LinkItem[] = [
  [
    "overview",
    "Home",
    House,
  ],

  [
    "courses",
    "Courses",
    Library,
  ],
  ["materials", "PDFs", FileText],

  [
    "profile",
    "Profile",
    UserRound,
  ],

  [
    "settings",
    "Settings",
    Settings,
  ],
];

// ==========================================
// Admin Navigation
// ==========================================

const adminItems: LinkItem[] = [
  [
    "overview",
    "Home",
    House,
  ],

  [
    "students",
    "Students",
    Users,
  ],

  [
    "approval",
    "Approval",
    UserCheck,
  ],

  [
    "courses",
    "Courses",
    Library,
  ],

  [
    "profile",
    "Profile",
    UserRound,
  ],
];

// ==========================================
// Mobile Bottom Navigation
// ==========================================

export default function MobileBottomNav({
  admin,
  tab,
  select,
}: Props) {
  const nav =
    useRef<HTMLElement>(null);

  const space =
    useRef<HTMLDivElement>(null);

  const items = admin
    ? adminItems
    : studentItems;

  // ==========================================
  // Prevent Content Overlap
  // ==========================================

  useEffect(() => {
    const bar = nav.current;

    const gap = space.current;

    if (!bar || !gap) {
      return;
    }

    function resize() {
      if (bar && gap) {
        gap.style.height = bar.offsetHeight + "px";
        document.documentElement.style.setProperty("--study-nav-height", gap.style.height);
      }
    }

    resize();

    const observer =
      new ResizeObserver(resize);

    observer.observe(bar);

    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--study-nav-height");
    };
  }, []);

  return (
    <>
      {/* Dynamic bottom spacing */}

      <div
        ref={space}
        aria-hidden="true"
        className="h-20 lg:hidden"
      />

      {/* Fixed bottom navigation */}

      <nav
        ref={nav}
        aria-label="Quick navigation"
        className="
          fixed
          inset-x-0
          bottom-0
          z-20
          border-t
          border-slate-200
          bg-white
          pt-1.5
          pb-[calc(0.375rem+env(safe-area-inset-bottom))]
          shadow-[0_-4px_18px_rgba(15,23,42,0.05)]
          lg:hidden
          dark:border-slate-700
          dark:bg-[#19223b]
        "
      >
        {/* Navigation container */}

        <div className="mx-auto flex max-w-xl px-1">
          {items.map(
            ([id, label, Icon]) => {
              const active =
                tab === id;

              return (
                <button
                  key={id}
                  type="button"
                  aria-current={
                    active
                      ? "page"
                      : undefined
                  }
                  onClick={() =>
                    select(id)
                  }
                  className="
                    flex
                    min-h-14
                    min-w-0
                    flex-1
                    flex-col
                    items-center
                    justify-center
                    gap-1
                    rounded-xl
                    text-slate-600
                    focus-visible:outline-2
                    focus-visible:outline-indigo-500
                    aria-[current=page]:font-bold aria-[current=page]:text-indigo-700
                    dark:text-slate-300
                    dark:aria-[current=page]:text-indigo-300
                  "
                >
                  {/* Navigation icon */}

                  <span
                    className={
                      "grid h-7 w-11 place-items-center rounded-full motion-safe:transition-colors " +
                      (
                        active
                          ? "bg-indigo-100 dark:bg-indigo-500/25"
                          : ""
                      )
                    }
                  >
                    <Icon
                      size={20}
                      strokeWidth={
                        active
                          ? 2.5
                          : 2
                      }
                      aria-hidden="true"
                    />
                  </span>

                  {/* Navigation label */}

                  <span
                    className="
                      max-w-full
                      text-center
                      text-[clamp(11px,3vw,13px)]
                      leading-tight
                      font-semibold
                      wrap-anywhere
                      sm:text-xs
                    "
                  >
                    {label}
                  </span>
                </button>
              );
            }
          )}
        </div>
      </nav>
    </>
  );
}
