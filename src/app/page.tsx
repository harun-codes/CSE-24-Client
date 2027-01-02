"use client";
import dynamic from "next/dynamic";
const HomeTutor = dynamic(() => import("./dashboard/_components/TutorChat").then(m => m.HomeTutor), { ssr: false });
import { Install } from "@/app/Device";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  BookOpen,
  Database,
  Layers,
  Cpu,
  Radio,
  ChartNoAxesCombined,
  CodeXml,
  HardDrive,
  CircuitBoard,
  Search,
  ArrowUpRight,
  ArrowRight,
  X,
  Menu,
  Sun,
  Moon,
  Plus,
  GraduationCap,
  Clock,
  Library,
  FlaskConical,
} from "lucide-react";

import { api } from "@/lib/auth-api";

// Types

type Course = {
  code: string;
  name: string;
  credits: number;
  weeklyHours?: number;
  type: "Theory" | "Sessional";
};

type Session = {
  user: {
    name: string;
  };
} | null;

// Course Icons

const icons: Record<string, typeof Database> = {
  "CSE 303": Database,
  "CSE 305": Layers,
  "CSE 307": Cpu,
  "ECE 311": Radio,
  "ECN 305": ChartNoAxesCombined,
  "CSE 302": CodeXml,
  "CSE 304": HardDrive,
  "CSE 308": CircuitBoard,
};

// Navigation

const links = [
  ["catalog", "Courses"],
  ["features", "Features"],
  ["join", "How it works"],
  ["faq", "FAQ"],
];

// Semester Statistics



// Features

const features = [
  [
    "Course library",
    "Lecture slides, lab sheets and notes grouped by course.",
    Library,
  ],
  [
    "Question bank",
    "Past papers organised by batch and exam.",
    BookOpen,
  ],
  [
    "Academic calendar",
    "Class changes, exam dates and assignment deadlines.",
    Clock,
  ],
] as const;

// Frequently Asked Questions

const faq = [
  [
    "Who can join?",
    "StudyMate is a student initiative for HSTU CSE 24. Anyone can browse the course catalogue.",
  ],
  [
    "Why is my account pending?",
    "Submit your student ID in My account. A batch admin checks it before approving access.",
  ],
  [
    "Can I correct my student ID?",
    "If your application was rejected, open My account, read the reason and submit the correct ID.",
  ],
  [
    "Where are the lecture files?",
    "Once approved, sign in and open Study materials in your dashboard. Choose a course and folder to read or download a PDF.",
  ],
];

// Reusable Tailwind Styles

const heading =
  "font-display font-extrabold tracking-[-0.035em] text-[26px]";

const courseLabel =
  "text-[#5044d9] dark:text-[#bcb5ff] font-[750] text-[12px] tracking-[0.095em] phone:text-[10px]";

const sectionSpacing =
  "my-14 scroll-mt-24 phone:my-9";

const featureGrid =
  "mt-5 grid grid-cols-3 gap-4 compact:grid-cols-1";

const featureCard =
  "bg-white dark:bg-[#172039] border border-[#e2e5f0] dark:border-[#34415e] rounded-[18px] p-6";

const callToAction =
  "inline-flex items-center gap-2.5 rounded-xl px-[18px] py-3 text-[14px] font-semibold cursor-pointer bg-primary text-white hover:bg-[#4235ca]";

const mutedText =
  "text-[#54617a] dark:text-[#bbc6df]";

const accentText =
  "text-[#5044d9] dark:text-[#bcb5ff]";

const navigationLink =
  "hover:text-[#5044d9] dark:hover:text-[#bcb5ff]";

export default function Home() {
  // State

  const [dark, setDark] =
    useState(false);

  const [open, setOpen] =
    useState(false);

  const [session, setSession] =
    useState<Session>();

  const [courses, setCourses] =
    useState<Course[]>();

  const [failed, setFailed] =
    useState(false);

  const [attempt, retry] =
    useState(0);

  const [filter, setFilter] =
    useState("All");

  const [query, search] =
    useState("");

  const [selected, select] =
    useState<Course>();

  const modal =
    useRef<HTMLDialogElement>(null);

  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: Event) => {
      if (event.target instanceof Node && !menuButton.current?.closest("header")?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [open]);

  const [slow, setSlow] = useState(false);

  useEffect(() => {
    let active = true;

    const timer = window.setTimeout(() => {
      if (active) {
        setSlow(true);
      }
    }, 5000);

    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
    function syncTheme() {
      let preference = null;
      try {
        preference = localStorage.getItem("sm-theme");
      } catch {
        // Follow the OS when storage is unavailable.
      }
      setDark(preference === "dark" || (preference !== "light" && systemTheme.matches));
    }
    systemTheme.addEventListener("change", syncTheme);
    window.addEventListener("storage", syncTheme);

    function refresh() {
      syncTheme();
      api<Session>("/auth/get-session")
        .then((data) => {
          if (active) {
            setSession(data);
          }
        })
        .catch(() => {
          if (active) {
            setSession(undefined);
          }
        });
    }

    function restored(e: PageTransitionEvent) {
      if (e.persisted) {
        refresh();
      }
    }

    refresh();

    window.addEventListener(
      "pageshow",
      restored
    );

    api<{ courses: Course[] }>("/courses")
      .then((data) => {
        if (!Array.isArray(data?.courses)) {
          throw Error("Invalid catalogue");
        }

        if (active) {
          setCourses(data.courses);
        }
      })
      .catch(() => {
        if (active) {
          setFailed(true);
        }
      })
      .finally(() => {
        window.clearTimeout(timer);
      });

    return () => {
      active = false;
      systemTheme.removeEventListener("change", syncTheme);
      window.removeEventListener("storage", syncTheme);

      window.clearTimeout(timer);

      window.removeEventListener(
        "pageshow",
        restored
      );
    };
  }, [attempt]);

  // Search and Filter

  const matches = (
    c: Course,
    f: string
  ) => f === "All" || c.type === f;

  const clean = (s: string) =>
    s.normalize("NFC").toLowerCase()
      .replace(/[০-৯]/g, digit => String("০১২৩৪৫৬৭৮৯".indexOf(digit)))
      .replace(/\s/g, "");

  const stats = [
    [
      Library,

      courses?.filter(
        (c) => c.type === "Theory"
      ).length,

      "Theory courses",
    ],

    [
      FlaskConical,

      courses?.filter(
        (c) => c.type === "Sessional"
      ).length,

      "Sessionals",
    ],

    [
      GraduationCap,

      courses?.reduce(
        (total, c) =>
          total + c.credits,
        0
      ),

      "Credits",
    ],

    [
      Clock,

      courses?.length &&
      courses.every(
        (c) => c.weeklyHours != null
      )
        ? courses.reduce(
            (total, c) =>
              total + (c.weeklyHours ?? 0),
            0
          )
        : undefined,

      "Hours per week",
    ],
  ] as const;

  const shown = courses?.filter(
    (c) =>
      matches(c, filter) &&
      clean(c.code + c.name).includes(
        clean(query)
      )
  );

  // Account Information

  const account = Boolean(
    session?.user
  );

  const action = account
    ? "/account"
    : "/register";

  const name =
    session?.user.name.trim() || "";

  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();

  // Brand

  const brand = (
    <a
      className="font-display font-extrabold tracking-[-0.035em] flex items-center gap-2.5 text-[23px] phone:text-[19px] text-foreground dark:text-[#f2f4ff]"
      href="#home"
    >
      <span className="grid size-10 place-items-center rounded-xl bg-primary text-white">
        <BookOpen />
      </span>

      StudyMate
    </a>
  );

  return (
    <div
      className="min-h-screen bg-background text-foreground dark:scheme-dark dark:bg-[#0d1427] dark:text-[#f2f4ff]"
      id="home"
      data-dark={dark}
    >
      {/* Navbar */}

      <header
        className="sticky top-0 z-10 border-b border-[#e2e5f0] dark:border-[#34415e] bg-white dark:bg-[#172039]"
        onKeyDown={(e) => {
          if (e.key === "Escape" && open) {
            menuButton.current?.focus();
            setOpen(false);
          }
        }}
      >
        <nav
          className="m-auto w-[min(1120px,91%)] flex items-center justify-between gap-3 h-[73px] text-[13px] phone:h-[62px]"
          aria-label="Main"
        >
          {brand}

          <div
            className="flex items-center gap-[30px] text-[14px] font-semibold compact:max-h-[75dvh] compact:overflow-y-auto compact:hidden compact:data-[open=true]:grid compact:absolute compact:inset-x-0 compact:top-full compact:gap-5 compact:px-[6%] compact:py-6 compact:shadow-[0_14px_24px_#1112] compact:bg-white compact:dark:bg-[#172039]"
            id="links"
            data-open={open}
          >
            <Install />

            {links.map(([id, label]) => (
              <a
                className={navigationLink}
                key={id}
                href={"#" + id}
                onClick={() => setOpen(false)}
              >
                {label}
              </a>
            ))}

            {!account && (
              <a
                className={`hidden compact:flex ${navigationLink}`}
                href="/login"
              >
                Sign in
              </a>
            )}
          </div>

          <div className="flex items-center gap-5 font-semibold phone:gap-2.5">
            <button
              className="grid min-h-10 min-w-8 cursor-pointer place-items-center"
              aria-label="Toggle theme"
              aria-pressed={dark}
              onClick={() => {
                setDark(!dark);

                try {
                  localStorage.setItem("sm-theme", dark ? "light" : "dark");
                } catch {
                  // Keep the current page usable with storage blocked.
                }
              }}
            >
              {dark ? (
                <Sun size={20} />
              ) : (
                <Moon size={20} />
              )}
            </button>

            {!account && (
              <a
                className={`compact:hidden ${navigationLink}`}
                href="/login"
              >
                Sign in
              </a>
            )}

            <a
              className={`${callToAction} phone:p-[9px] phone:text-[12px]`}
              href={action}
              title={name || undefined}
            >
              {name && (
                <b className="rounded-full bg-white text-[#4338ca] text-[11px] px-[5px] py-[3px] phone:hidden">
                  {initials}
                </b>
              )}

              {account
                ? "My account"
                : "Register"}
            </a>

            <button
              className="hidden cursor-pointer compact:flex"
              ref={menuButton}
              aria-label={open ? "Close menu" : "Menu"}
              aria-controls="links"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </nav>
      </header>

      <main className="m-auto w-[min(1120px,91%)]">
        {/* Hero Section */}

        <section className="bg-[#eeedff] dark:bg-[#252950] mt-8 rounded-[26px] px-[5%] py-[46px] bg-[url(/books.svg)] bg-no-repeat bg-position-[95%_center] bg-size-[44%_auto] motion-safe:animate-intro phone:mt-[18px] phone:py-[26px] phone:bg-position-[right_28%] phone:bg-size-[32%]">
          <div className={courseLabel}>
            HSTU CSE 24
          </div>

          <h1 className="font-display font-extrabold tracking-[-0.035em] my-[13px] text-[clamp(38px,4.7vw,60px)] leading-[1.08] phone:text-[clamp(26px,7vw,38px)]">
            Your semester,

            <br />

            <em className={`not-italic ${accentText}`}>
              in one place.
            </em>
          </h1>

          <p className={`${mutedText} mb-[21px] max-w-[min(400px,48%)] text-[16px] phone:max-w-full phone:text-[14px]`}>
            Browse courses, find lecture PDFs and keep track of assignments and exams.
          </p>

          <a
            className={callToAction}
            href="#catalog"
          >
            Explore courses

            <ArrowRight size={17} />
          </a>
        </section>

        {/* Semester Statistics */}

        <div className="bg-white dark:bg-[#172039] border border-[#e2e5f0] dark:border-[#34415e] rounded-[18px] mt-[18px] grid grid-cols-4 gap-4 p-6 text-[13px] compact:grid-cols-2 phone:p-4 phone:gap-x-1.5 phone:text-[11px]">
          {stats.map(([Icon, n, label]) => (
            <div
              className="grid grid-cols-[auto_1fr] items-center gap-x-[15px] pl-[12%] phone:pl-0 phone:gap-x-[7px]"
              key={label}
            >
              <Icon
                className={`${accentText} row-span-2 size-[29px] phone:w-[19px]`}
              />

              <b className="text-[24px] leading-[1.2] phone:text-[20px]">
                {n ?? "—"}
              </b>

              <span className={mutedText}>
                {label}
              </span>
            </div>
          ))}
        </div>

        {/* Course Catalogue */}

        <section
          className={sectionSpacing}
          id="catalog"
        >
          <div className="flex items-center justify-between gap-3 phone:grid">
            <h2 className={heading}>
              Course catalogue
            </h2>

            <label className="bg-white dark:bg-[#172039] border-[#e2e5f0] dark:border-[#34415e] text-[#54617a] dark:text-[#bbc6df] flex items-center gap-2.5 rounded-xl border px-3.5 py-[11px] text-[14px] focus-within:outline-2 focus-within:outline-primary">
              <Search size={18} />

              <input
                className="min-w-0 w-[220px] bg-transparent outline-none phone:w-full phone:text-base"
                type="search"
                aria-label="Search courses"
                placeholder="Search by name or code"
                value={query}
                onChange={(e) =>
                  search(e.target.value)
                }
              />
            </label>
          </div>

          {/* Course Filters */}

          <div className="mt-[18px] mb-[23px] flex flex-wrap items-center gap-1.5">
            {[
              "All",
              "Theory",
              "Sessional",
            ].map((f) => (
              <button
                className="text-[#54617a] dark:text-[#bbc6df] cursor-pointer rounded-[20px] px-[13px] py-2 text-[14px] font-semibold aria-pressed:bg-[#eeedff] aria-pressed:text-[#5044d9] dark:aria-pressed:bg-[#252950] dark:aria-pressed:text-[#bcb5ff] phone:px-[9px] phone:py-[7px] phone:text-[13px]"
                key={f}
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
              >
                {f}{" "}

                <small className="ml-1">
                  {
                    courses?.filter((c) =>
                      matches(c, f)
                    ).length
                  }
                </small>
              </button>
            ))}
          </div>

          {shown && courses?.length && (query.trim() || filter !== "All") ? (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span role="status">{shown.length} of {courses.length} courses</span>
              {shown.length > 0 && <button className="min-h-10 rounded-xl px-3 font-semibold text-indigo-700 hover:bg-indigo-50 dark:text-indigo-200 dark:hover:bg-indigo-950"
                onClick={() => {search(""); setFilter("All");}}>Clear filters</button>}
            </div>
          ) : null}
          {/* Loading and Error */}

          {failed ? (
            <p role="alert">
              Courses are unavailable. Check your connection or try again shortly.{" "}

              <button
                className={callToAction}
                onClick={() => {
                  setSlow(false); setFailed(false);

                  retry((n) => n + 1);
                }}
              >
                Retry
              </button>
            </p>
          ) : !shown ? (
            <div role="status" className="space-y-4">
              <div aria-hidden="true" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[1,2,3,4].map(n => <div key={n} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 motion-safe:animate-pulse dark:border-slate-700 dark:bg-[#172039]">
                  <div className="size-10 rounded-xl bg-indigo-100 dark:bg-indigo-900" />
                  <div className="h-3 w-2/5 rounded bg-slate-200 dark:bg-slate-600" />
                  <div className="h-4 w-4/5 rounded bg-slate-100 dark:bg-slate-700" />
                </div>)}
              </div>
              {slow ? "Connecting to StudyMate. The first visit may take about a minute." : "Loading courses…"}
            </div>
          ) : !courses?.length ? (
            <p role="status" className="rounded-2xl border border-dashed border-slate-400 p-6 text-center">
              No published courses yet.
            </p>
          ) : !shown.length ? (
            <button
              className="min-h-12 w-full rounded-xl bg-indigo-50 px-4 py-3 font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200"
              onClick={() => {
                search("");
                setFilter("All");
              }}
            >
              No matching courses · Clear filters
            </button>
          ) : null}

          {/* Course Cards */}

          <div className="grid grid-cols-4 gap-4 max-[931px]:grid-cols-2 max-[681px]:grid-cols-1">
            {shown?.map((c) => {
              const Icon =
                icons[c.code] || BookOpen;

              return (
                <button
                  className="bg-white dark:bg-[#172039] border border-[#e2e5f0] dark:border-[#34415e] rounded-[18px] group flex flex-col cursor-pointer p-[21px] text-left transition-all duration-180 hover:-translate-y-0.5 hover:border-[#5044d9] dark:hover:border-[#bcb5ff] hover:shadow-[0_5px_18px_#40438a10] phone:relative phone:grid phone:grid-cols-[48px_1fr] phone:gap-x-2.5 phone:p-4"
                  data-course={c.code}
                  key={c.code}
                  onClick={() => {
                    select(c);

                    modal.current?.showModal();
                  }}
                >
                  <span className="flex items-center justify-between gap-3 mb-[21px] w-full text-[#818ba3] phone:row-[1/4] phone:m-0 phone:self-start">
                    <span className="text-[#5044d9] dark:text-[#bcb5ff] bg-[#eeedff] dark:bg-[#252950] grid size-10 place-items-center rounded-xl group-even:bg-[#d9f8f0] group-even:text-[#08766b]">
                      <Icon />
                    </span>

                    <ArrowUpRight
                      className="phone:absolute phone:top-4 phone:right-[13px]"
                      size={19}
                    />
                  </span>

                  <span className={courseLabel}>
                    {c.code}
                  </span>

                  <strong className="font-display font-[730] tracking-[-0.018em] text-[17px] leading-[1.35] mt-1.5 mb-[22px] phone:my-1 phone:text-[16px]">
                    {c.name}
                  </strong>

                  <span className={`${mutedText} mt-auto text-[13px]`}>
                    {c.type} · {c.credits} credits
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Features */}

        <section
          className={sectionSpacing}
          id="features"
        >
          <p className={courseLabel}>
            STUDENT RESOURCES
          </p>

          <h2 className={heading}>
            Study tools for CSE 24
          </h2>

          <div className={featureGrid}>
            {features.map(
              ([title, desc, Icon]) => (
                <article
                  className={featureCard}
                  key={title}
                >
                  <Icon className={accentText} />

                  <h3 className="mt-3 mb-[5px] text-[18px] font-bold">
                    {title}
                  </h3>

                  <p className={mutedText}>
                    {desc}
                  </p>
                </article>
              )
            )}
          </div>
        </section>

        {/* How It Works */}

        <section
          className={sectionSpacing}
          id="join"
        >
          <h2 className={heading}>
            How it works
          </h2>

          <div className={featureGrid}>
            {[
              "Create an account",
              "Submit your student ID",
              "Check your approval status",
            ].map((title, i) => (
              <article
                className={featureCard}
                key={title}
              >
                <b className={accentText}>
                  0{i + 1}
                </b>

                <h3 className="mt-3 mb-[5px] text-[18px] font-bold">
                  {title}
                </h3>
              </article>
            ))}
          </div>
        </section>

        {/* Frequently Asked Questions */}

        <section
          className={`${sectionSpacing} grid grid-cols-[1fr_2fr] gap-4 compact:grid-cols-1`}
          id="faq"
        >
          <h2 className={heading}>
            Frequently asked questions
          </h2>

          <div>
            {faq.map(([q, a]) => (
              <details
                className="group border-b py-4 border-[#e2e5f0] dark:border-[#34415e]"
                key={q}
                name="faq"
              >
                <summary className="flex cursor-pointer items-center justify-between gap-5 font-semibold">
                  {q}

                  <Plus
                    className="shrink-0 group-open:rotate-45 motion-safe:transition-transform motion-safe:duration-200"
                    size={18}
                  />
                </summary>

                <p className={`${mutedText} mt-2.5`}>
                  {a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Call to Action */}

        <div className="flex items-center justify-between gap-5 font-semibold compact:flex-col compact:text-center rounded-[22px] bg-[#363095] p-9 text-white">
          <h2 className={heading}>
            {account
              ? "Your StudyMate account"
              : "Join your classmates"}
          </h2>

          <a
            className="inline-flex items-center gap-2.5 rounded-xl px-[18px] py-3 text-[14px] font-semibold cursor-pointer bg-white text-[#37309d]"
            href={action}
          >
            {account
              ? "My account"
              : "Create account"}

            <ArrowRight size={17} />
          </a>
        </div>

        {/* Footer */}

        <footer className="flex items-center justify-between gap-5 font-semibold compact:flex-col compact:text-center py-10 text-[13px] text-[#54617a] dark:text-[#bbc6df]">
          {brand}

          <span>
            HSTU CSE 24 · Student initiative
          </span>

          <a
            className={navigationLink}
            href="#home"
          >
            Back to top ↑
          </a>
        </footer>
      </main>

      {account && <HomeTutor />}
      {/* Course Details Modal */}

      <dialog
        className="bg-white dark:bg-[#172039] m-auto w-[min(400px,90%)] rounded-[20px] p-[26px] text-inherit backdrop:bg-[#141c3966]"
        ref={modal}
        aria-labelledby="course-name"
      >
        <div className="flex items-center justify-between gap-3">
          <b>{selected?.code}</b>

          <button
            className="cursor-pointer"
            aria-label="Close"
            onClick={() =>
              modal.current?.close()
            }
          >
            <X />
          </button>
        </div>

        {selected && (
          <>
            <h2
              className={heading}
              id="course-name"
            >
              {selected.name}
            </h2>

            <p className="my-[15px]">
              {selected.type} ·{" "}
              {selected.credits} credits

              {selected.weeklyHours != null && (
                <>
                  {" "}· {selected.weeklyHours}
                  {" "}hours per week
                </>
              )}
            </p>
          </>
        )}
      </dialog>
    </div>
  );
}
