"use client";
import { Device, useDevice } from "@/app/Device";
import dynamic from "next/dynamic";
const TutorChat = dynamic(()=>import("./TutorChat"),{ssr:false});
import {
  createContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  BookOpen,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  Users,
  UserCheck,
  Library,
  Files,
  Megaphone,
  CalendarDays,
  Bookmark,
  Bell,
  User,
  Settings,
  LogOut,
  Menu,
  PanelLeft,
  X,
  Sun,
  Moon,
  ChevronDown,
  BookOpenCheck,
  NotebookPen,
  History,
  Calculator,
  type LucideIcon,
} from "lucide-react";
import { Notice } from "./Feedback";
import { api } from "@/lib/auth-api";
const Assignments = dynamic(() => import("./Assignments"), {
  loading: () => <p role="status" className="p-4">Loading assignments…</p>,
});
const ManageExams = dynamic(
  () => import("./ManageExams"),
  {
    loading: () => (
      <p
        role="status"
        className="p-4"
      >
        Loading…
      </p>
    ),
  }
);
const StudentExams = dynamic(() => import("./StudentExams"), {
  loading: () => <p role="status" className="p-4">Loading exams…</p>,
});
const PersonalLibrary = dynamic(
  () => import("./PersonalLibrary"),
  {
    loading: () => (
      <p
        role="status"
        className="p-4"
      >
        Loading…
      </p>
    ),
  }
);
import MobileBottomNav from "./MobileBottomNav";
import { NoticeBadge } from "./NoticeTools";
import NotificationBell, { NotificationList } from "./NotificationBell";
const NotificationSettings = dynamic(
  () => import("./NotificationSettings"),
  {
    loading: () => (
      <p
        role="status"
        className="p-4"
      >
        Loading…
      </p>
    ),
  }
);
const RoutineCalendar = dynamic(
  () => import("./RoutineCalendar"),
  {
    loading: () => (
      <p
        role="status"
        className="p-4"
      >
        Loading…
      </p>
    ),
  }
);
const ManageQuestionBank = dynamic(
  () => import("./ManageQuestionBank"),
  {
    loading: () => (
      <p
        role="status"
        className="p-4"
      >
        Loading…
      </p>
    ),
  }
);
const StudentQuestions = dynamic(
  () => import("./StudentQuestions"),
  {
    loading: () => (
      <p
        role="status"
        className="p-4"
      >
        Loading…
      </p>
    ),
  }
);
import GlobalSearch from "./GlobalSearch";

const MyBookmarks = dynamic(
  () => import("./MyBookmarks"),
  {
    loading: () => (
      <p
        role="status"
        className="p-4"
      >
        Loading…
      </p>
    ),
  }
);
import { BookmarkProvider } from "./BookmarkButton";
const AcademicCalculator = dynamic(
  () => import("./AcademicCalculator"),
  {
    loading: () => (
      <p
        role="status"
        className="p-4"
      >
        Loading…
      </p>
    ),
  }
);
import MaintenanceScreen from "./MaintenanceScreen";
import { BarChart3 } from "lucide-react";
const AdminAnalytics = dynamic(
  () => import("./AdminAnalytics"),
  {
    loading: () => (
      <p
        role="status"
        className="p-4"
      >
        Loading…
      </p>
    ),
  }
);
import SiteSettings, { useSite } from "./SiteSettings";
// ==========================================
// TYPES
// ==========================================
export type Tab =
  | "overview"
  | "students"
  | "approval"
  | "courses"
  | "materials"
  | "assignments"
  | "exams"
  | "calculator"
  | "analytics"
  | "routine-calendar"
  | "question-bank"
  | "notices"
  | "notifications"
  | "notes"
  | "history"
  | "profile"
  | "settings";
export type Mode = "light" | "dark" | "system";
export type Controls = {
  tab: Tab;
  select: (id: Tab) => void;
  mode: Mode;
  change: (m: Mode) => void;
  mini: boolean;
  collapse: () => void;
};
export type View = "Browse" | "Bookmarks" | "Continue reading";
// ==========================================
// STUDY NAVIGATION CONTEXT
// ==========================================
export const StudyNav = createContext<{
  view: View;
  choose: (view: View, id?: string) => void;
  target: string;
  clear: () => void;
} | null>(null);
type Item = [string, LucideIcon, Tab?, View?];
// ==========================================
// SHARED STYLES
// ==========================================
const panel =
  "border-slate-200 bg-white text-slate-800 " +
  "dark:border-slate-700 dark:bg-[#19223b] " +
  "dark:text-white";
const btn =
  "flex min-h-11 min-w-11 items-center justify-center " +
  "gap-2 rounded-xl px-2 text-sm font-semibold " +
  "hover:bg-slate-100 dark:hover:bg-slate-700 " +
  "motion-safe:transition-colors";
const row = btn + " w-full text-left";
const muted = "text-xs text-slate-500 dark:text-slate-400";
// ==========================================
// DASHBOARD SHELL
// ==========================================
export default function DashboardShell({
  admin,
  name,
  avatar,
  children,
}: {
  admin: boolean;
  name: string;
  avatar?: string | null;
  children: (controls: Controls) => ReactNode;
}) {
  // ========================================
  // DASHBOARD STATES
  // ========================================
  const [tab, setTab] = useState<Tab>("overview");
  const [revision, bump] = useState(0);
  // ==========================================
  // BATCH 19 — WEBSITE SETTINGS
  // ==========================================
  const { site, setSite, error: siteError } = useSite(admin);
  const [view, setView] = useState<View>("Browse");
  const [target, setTarget] = useState("");
  const settings = useDevice(admin);

  const [mini, setMini] = useState(false);
  const [mode, setMode] = useState<Mode>("system");
  const [night, setNight] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  // ========================================
  // REFERENCES
  // ========================================
  const drawer = useRef<HTMLDialogElement>(null);
  const account = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const dark = mode === "system" ? night : mode === "dark";
  // ==========================================
  // APPLY ADMIN DEFAULT THEME
  // ==========================================
  useEffect(() => {
    if (!site) return;
    try {
      const preference = localStorage.getItem("sm-theme");
      if (
        preference === "light" ||
        preference === "dark" ||
        preference === "system"
      ) {
        return;
      }
      setMode(site.theme);
    } catch {
      setMode(site.theme);
    }
  }, [site?.theme]);
  // ========================================
  // ADMINISTRATION
  // ========================================
  const main: Item[] = [["Overview", LayoutDashboard, "overview"]];
  if (admin) {
    main.push(
      ["Manage students", Users, "students"],
      ["Student approval", UserCheck, "approval"],
      ["Analytics", BarChart3, "analytics"],
    );
  }
  // ========================================
  // ACADEMICS
  // ========================================
  const study: Item[] = [
    [admin ? "Courses" : "My courses", Library, "courses"],
    [
      admin ? "Manage materials" : "Study materials",
      Files,
      "materials",
      "Browse",
    ],
    [
      admin ? "Manage assignments" : "Assignments",
      ClipboardList,
      "assignments",
    ],
    [admin ? "Manage exams" : "Exams", GraduationCap, "exams"],
  ];
  if (!admin) {
    study.push(
      ["GPA & CGPA Calculator", Calculator, "calculator"],
      ["Bookmarks", Bookmark, "materials", "Bookmarks"],
      ["Continue reading", BookOpenCheck, "materials", "Continue reading"],
      ["My notes", NotebookPen, "notes"],
      ["Reading history", History, "history"],
    );
  }
  study.push(
    [admin ? "Question bank" : "Previous questions", BookOpen, "question-bank"],
    ["Routine & Calendar", CalendarDays, "routine-calendar"],
  );
  // ========================================
  // SIDEBAR SECTIONS
  // ========================================
  const sections: [string, Item[]][] = [
    [admin ? "Administration" : "Dashboard", main],
    ["Academics", study],
    [
      "Updates",
      [
        [admin ? "Manage notices" : "Notice board", Megaphone, "notices"],
        ["Notifications", Bell, admin ? undefined : "notifications"],
      ],
    ],
    [
      "Account",
      [
        ["My profile", User, "profile"],
        ["Settings", Settings, "settings"],
      ],
    ],
  ];
  const active = (id?: Tab, v?: View) => id === tab && (!v || v === view);
  const title = sections
    .flatMap((section) => section[1])
    .find((item) => active(item[2], item[3]))?.[0];
  // ========================================
  // THEME AND SIDEBAR PREFERENCES
  // ========================================
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const desktop = matchMedia("(min-width: 64rem)");
    const sync = () => {
      setNight(media.matches);
    };
    const close = () => {
      drawer.current?.close();
      setOpen(false);
    };
    sync();
    try {
      const savedMode = localStorage.getItem("sm-theme");
      if (savedMode === "light" || savedMode === "dark") {
        setMode(savedMode);
      }
      setMini(localStorage.getItem("sm-sidebar") === "mini");
    } catch {}
    media.addEventListener("change", sync);
    desktop.addEventListener("change", close);
    return () => {
      media.removeEventListener("change", sync);
      desktop.removeEventListener("change", close);
    };
  }, []);
  // ========================================
  // ACCOUNT DROPDOWN
  // ========================================
  useEffect(() => {
    if (!open) return;
    function outside(event: Event) {
      if (!account.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function esc(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  // ========================================
  // THEME CHANGE
  // ========================================
  function change(m: Mode) {
    setMode(m);
    try {
      localStorage.setItem("sm-theme", m);
    } catch {}
  }
  // ========================================
  // COLLAPSE SIDEBAR
  // ========================================
  function collapse() {
    setMini(!mini);
    try {
      localStorage.setItem("sm-sidebar", mini ? "full" : "mini");
    } catch {}
  }
  // ========================================
  // NAVIGATION
  // ========================================
  function navigate(id: Tab, v: View = "Browse", targetId = "", replace = false) {
    setOpen(false);
    drawer.current?.close();
    setTarget(targetId);
    setView(v);
    setTab(id);
    const url = new URL(window.location.href);
    url.hash = "";
    if (id === "overview") url.searchParams.delete("tab");
    else url.searchParams.set("tab", id);
    if (id === "materials" && v !== "Browse") url.searchParams.set("view", v);
    else url.searchParams.delete("view");
    if (url.href !== location.href) {
      if (replace) history.replaceState(null, "", url.href);
      else history.pushState(null, "", url.href);
    }
    window.scrollTo(0, 0);
  }
  function select(id: Tab) {
    navigate(id);
  }
  function visit(v: View, id = "") {
    navigate("materials", v, id);
  }
  useEffect(() => {
    // Only restore sections in the current role's menu. Notice hashes belong to NotificationBell.
    const menu = sections.flatMap(([, items]) => items);
    const path = location.pathname;
    function restore() {
      if (location.pathname !== path) return;
      const chat = !admin && location.hash.match(/^#study-chat\/(course:[a-f0-9]{24}(?::[\w-]{1,128}:[a-f0-9]{24})?)$/i);
      if (chat) {
        navigate("materials", "Browse", chat[1], true);
        return;
      }
      const params = new URLSearchParams(location.search);
      const requested = params.get("tab");
      const id = menu.find(item => item[2] === requested)?.[2] ?? "overview";
      const v = menu.find(item => item[2] === id && item[3] === params.get("view"))?.[3];
      drawer.current?.close();
      setOpen(false);
      setTarget("");
      setTab(id);
      setView(v ?? "Browse");
    }
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [admin]);
  function browse(id: string) {
    visit("Browse", id);
    bump((n) => n + 1);
  }
  // ========================================
  // SIGN OUT
  // ========================================
  async function logout() {
    if (busy) return;
    setOpen(false);
    drawer.current?.close();
    setBusy(true);
    setError("");
    try {
      await api("/auth/sign-out", {});
      location.replace("/login");
    } catch {
      setBusy(false);
      setError("Sign out failed. Please retry.");
      window.scrollTo(0, 0);
    }
  }
  // ========================================
  // PROFILE PHOTO
  // ========================================
  const photo = avatar ? (
    <img
      src={avatar}
      alt=""
      className="size-9 shrink-0 rounded-xl object-cover"
    />
  ) : (
    <span
      className="
        grid size-9 shrink-0
        place-items-center rounded-xl
        bg-indigo-600 text-white
      "
    >
      {name
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => Array.from(s)[0])
        .join("")
        .toUpperCase()}
    </span>
  );
  const identity = (
    <span className="min-w-0 flex-1 text-left">
      <strong className="block truncate text-sm">{name}</strong>
      <span className={muted}>{admin ? "Administrator" : "Student"}</span>
    </span>
  );
  // ========================================
  // SIGN OUT BUTTON
  // ========================================
  function signout(small = false) {
    return (
      <button
        type="button"
        className={row + " text-rose-600 dark:text-rose-400"}
        disabled={busy}
        onClick={logout}
        title="Sign out"
        aria-label="Sign out"
      >
        <LogOut size={18} />
        {!small && (
          <span className="flex-1">{busy ? "Signing out..." : "Sign out"}</span>
        )}
      </button>
    );
  }
  // ========================================
  // SIDEBAR
  // ========================================
  function sidebar(small: boolean, mobile = false) {
    return (
      <div
        className="
          flex h-full flex-col
          overflow-y-auto
          overscroll-contain px-3
          [scrollbar-width:thin]
        "
      >
        <div className="flex min-h-16 shrink-0 items-center">
          <a
            href="/"
            aria-label={(site?.name || "StudyMate") + " home"}
            className="
              flex min-h-11 flex-1
              items-center gap-2 px-2
              font-display text-xl
              font-extrabold
            "
          >
            {site?.logo ? (
              <img
                src={site.logo}
                alt={site.name}
                className="
      size-10 shrink-0
      rounded-xl object-contain
    "
              />
            ) : (
              <span
                className="
      grid size-10 shrink-0
      place-items-center
      rounded-xl bg-indigo-600
      text-white
    "
              >
                <BookOpen />
              </span>
            )}
            {!small && (
              <span className="min-w-0">
                <span className="block truncate">
                  {site?.name || "StudyMate"}
                </span>
                <span
                  className="
        mt-0.5 block truncate
        text-[11px] font-medium
        text-slate-500
        dark:text-slate-400
      "
                  title={[site?.university, site?.department, site?.batch]
                    .filter(Boolean)
                    .join(" · ")}
                >
                  {[site?.university, site?.department, site?.batch]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
            )}
          </a>
          {mobile && (
            <button
              type="button"
              className={btn}
              aria-label="Close menu"
              onClick={() => drawer.current?.close()}
            >
              <X />
            </button>
          )}
        </div>
        <nav aria-label="Dashboard" className="flex-1 py-2">
          {sections.map(([label, items]) => (
            <section key={label} className="mb-4 space-y-1">
              {small ? (
                <hr className="opacity-25" />
              ) : (
                <h2
                  className={
                    muted + " px-2 py-1 font-bold uppercase tracking-widest"
                  }
                >
                  {label}
                </h2>
              )}
              {items.map(([text, Icon, id, v]) => (
                <button
                  type="button"
                  key={text}
                  disabled={!id}
                  title={id ? text : text + " · Coming soon"}
                  aria-label={text}
                  aria-current={active(id, v) ? "page" : undefined}
                  onClick={() => (v ? visit(v) : id && select(id))}
                  className={
                    row +
                    " disabled:opacity-55" +
                    " aria-[current=page]:bg-indigo-600" +
                    " aria-[current=page]:text-white"
                  }
                >
                  <Icon size={19} className="shrink-0" />
                  {!small && <span className="min-w-0 flex-1">{text}</span>}
                  {!admin && !small && id === "notices" && <NoticeBadge />}
                  {!small && !id && <small>Soon</small>}
                </button>
              ))}
            </section>
          ))}
        {!admin && !small && <Device settings={settings} />}

        </nav>
        <div className="border-t border-slate-200 py-3 dark:border-slate-700">
          <button
            type="button"
            className={row}
            aria-label="View profile"
            title={name}
            onClick={() => select("profile")}
          >
            {photo}
            {!small && identity}
          </button>
          {signout(small)}
        </div>
      </div>
    );
  }
  // ==========================================
if (!admin && site?.maintenance) {
    return (
      <MaintenanceScreen
        site={site}
        busy={busy}
        dark={dark}
        error={error}
        logout={logout}
      />
    );
  }
  // ========================================
  return (
    <div
      data-dark={dark}
      className="
        flex min-h-dvh
        bg-[#f6f7fd] text-[#182040]
        dark:bg-[#101629]
        dark:text-white
        dark:scheme-dark
      "
    >
      <a
        className="sm-skip"
        href="#sm-main"
      >
        Skip to content
      </a>

      {/* DESKTOP SIDEBAR */}
      <aside
        id="desktop-nav"
        className={
          panel +
          " sticky top-0 hidden h-dvh shrink-0 border-r" +
          " motion-safe:transition-[width] lg:block " +
          (mini ? "w-[88px]" : "w-64")
        }
      >
        {sidebar(mini)}
      </aside>
      {/* MOBILE SIDEBAR */}
      <dialog
        id="mobile-nav"
        ref={drawer}
        aria-label="Dashboard menu"
        className={
          panel +
          " m-0 h-dvh max-h-dvh w-72 max-w-[94vw]" +
          " p-0 pb-[env(safe-area-inset-bottom)] backdrop:bg-slate-950/50"
        }
      >
        {sidebar(false, true)}
      </dialog>
      <div className="min-w-0 flex-1">
        {/* HEADER */}
        <header
          className={
            panel +
            " sticky top-0 z-30 flex min-h-16 items-center" +
            " gap-0 border-b px-1 min-[380px]:gap-1 min-[380px]:px-2 sm:gap-3 sm:px-5"
          }
        >
          <button
            type="button"
            className={btn + " lg:hidden"}
            aria-label="Open menu"
            aria-controls="mobile-nav"
            onClick={() => drawer.current?.showModal()}
          >
            <Menu />
          </button>
          <button
            type="button"
            className={btn + " hidden lg:flex"}
            aria-label="Toggle sidebar"
            aria-expanded={!mini}
            aria-controls="desktop-nav"
            onClick={collapse}
          >
            <PanelLeft />
          </button>
          <div className="min-w-0 flex-1">
            <p className={muted + " hidden truncate min-[380px]:block"}>
              {admin ? "Admin" : "Student"} dashboard
            </p>
            <p aria-live="polite" aria-atomic="true" className="line-clamp-2 wrap-anywhere font-display text-[13px] font-bold leading-tight min-[380px]:text-sm sm:text-base">
              {title}
            </p>
          </div>
          {/* GLOBAL SEARCH AND NOTIFICATIONS */}
          {!admin && (
            <>
              <GlobalSearch browse={browse} />
              <NotificationBell viewAll={() => select("notifications")} />
            </>
          )}
          {/* THEME BUTTON */}
          <button
            type="button"
            className={btn}
            aria-label="Toggle theme"
            aria-pressed={dark}
            onClick={() => change(dark ? "light" : "dark")}
          >
            {dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          {/* ACCOUNT MENU */}
          <div ref={account} className="relative min-w-0">
            <button
              type="button"
              ref={trigger}
              className={btn + " sm:max-w-56"}
              aria-label="Account menu"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {photo}
              <span className="hidden truncate md:block">{name}</span>
              <ChevronDown size={16} className="hidden shrink-0 sm:block" />
            </button>
            {open && (
              <div
                className={
                  panel +
                  " absolute right-0 top-full mt-2" +
                  " max-h-[calc(100dvh-5rem)] w-64 max-w-[92vw]" +
                  " overflow-y-auto rounded-2xl border p-2 shadow-xl"
                }
              >
                <div className="flex items-center gap-3 px-2 py-3">
                  {photo}
                  {identity}
                </div>
                <button
                  type="button"
                  className={row}
                  onClick={() => select("profile")}
                >
                  <User size={18} />
                  <span className="flex-1">My profile</span>
                </button>
                <button
                  type="button"
                  className={row}
                  onClick={() => select("settings")}
                >
                  <Settings size={18} />
                  <span className="flex-1">Settings</span>
                </button>
                {signout()}
              </div>
            )}
          </div>
        </header>
        {/* UNIVERSAL BOOKMARK PROVIDER */}
        <BookmarkProvider admin={admin}>
          <main id="sm-main" tabIndex={-1} aria-label={title} data-student={!admin || undefined} className="mx-auto max-w-6xl wrap-anywhere px-4 py-5 sm:p-7">
            {error && <Notice text={error} />}
            {/* ADMIN OVERVIEW STATISTICS */}
            {/* Analytics now appears below the admin welcome. */}
            {/* ADMIN GENERAL SETTINGS */}
            {admin && tab === "settings" && (
              <>
                {site ? (
                  <SiteSettings
                    key={site.version}
                    site={site}
                    onSave={setSite}
                  />
                ) : siteError ? (
                  <div
                    role="alert"
                    className="
            mb-5 rounded-2xl
            border border-red-200
            bg-red-50 p-5
            text-red-700
            dark:border-red-900
            dark:bg-red-950
            dark:text-red-300
          "
                  >
                    Unable to load website settings.
                    <button
                      type="button"
                      className="ml-3 font-semibold underline"
                      onClick={() => window.location.reload()}
                    >
                      Retry
                    </button>
                  </div>
                ) : (
                  <p className="mb-5">Loading website settings…</p>
                )}
              </>
            )}
            
            {/* STUDY NAVIGATION */}
            <StudyNav.Provider
              key={revision}
              value={{
                view,
                choose: visit,
                target,
                clear: () => setTarget(""),
              }}
            >
              {!admin && tab === "materials" && view === "Bookmarks" ? (
                <>
                  <MyBookmarks browse={browse} />
                  <MobileBottomNav admin={false} tab={tab} select={select} />
                </>
              ) : !admin && tab === "calculator" ? (
                <>
                  <AcademicCalculator />
                  <MobileBottomNav admin={false} tab={tab} select={select} />
                </>
              ) : admin && tab === "analytics" ? (
                <>
                  <AdminAnalytics />
                  <MobileBottomNav admin={true} tab={tab} select={select} />
                </>
              ) : tab === "question-bank" ? (
                admin ? (
                  <ManageQuestionBank />
                ) : (
                  <>
                    <StudentQuestions />
                    <MobileBottomNav admin={false} tab={tab} select={select} />
                  </>
                )
              ) : tab === "routine-calendar" ? (
                <>
                  <RoutineCalendar admin={admin} />
                  {!admin && (
                    <MobileBottomNav admin={false} tab={tab} select={select} />
                  )}
                </>
              ) : tab === "exams" ? (
                admin ? (
                  <ManageExams />
                ) : (
                  <>
                    <StudentExams />
                    <MobileBottomNav admin={false} tab={tab} select={select} />
                  </>
                )
              ) : tab === "assignments" ? (
                <>
                  <Assignments admin={admin} />
                  {!admin && (
                    <MobileBottomNav admin={false} tab={tab} select={select} />
                  )}
                </>
              ) : !admin && tab === "notifications" ? (
                <>
                  <section
                    className={
                      panel + " rounded-2xl border p-4 shadow-sm sm:p-6"
                    }
                  >
                    <NotificationSettings />
                    <NotificationList />
                  </section>
                  <MobileBottomNav admin={false} tab={tab} select={select} />
                </>
              ) : !admin && (tab === "notes" || tab === "history") ? (
                <>
                  <PersonalLibrary key={tab} notes={tab === "notes"} />
                  <MobileBottomNav admin={false} tab={tab} select={select} />
                </>
              ) : (
                children({
                  tab,
                  select,
                  mode,
                  change,
                  mini,
                  collapse,
                })
              )}
            </StudyNav.Provider>
          </main>
          {!admin && <TutorChat name={name} browse={browse}/>}
        </BookmarkProvider>
      </div>
    </div>
  );
}
