"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, BookOpen, CalendarDays, ChevronDown, ClipboardList, Files,
  GraduationCap, LayoutDashboard, LogOut, Mail, Megaphone, Settings, User } from "lucide-react";
import { api } from "@/lib/auth-api";
import { social } from "./home-links";
import type { DashboardMember } from "@/lib/dashboard-access";

export type Member = DashboardMember & { name: string; avatar?: string | null };
export const dashboard = (user?: Member | null) => user?.status !== "approved"
  ? "" : user.role === "admin" ? "/dashboard/admin" : user.role === "student" ? "/dashboard" : "";

const resources = [
  ["materials","Study materials","Published materials",Files,"materials"],
  ["assignments","Assignments","Upcoming deadlines",ClipboardList,"assignments"],
  ["exams","Exams","Upcoming exams",GraduationCap,"exams"],
  ["notices","Notice board","Unread notices",Megaphone,"notices"],
  ["questions","Question bank","Previous papers",BookOpen,"question-bank"],
  ["documents","Routine & calendar","Available documents",CalendarDays,"routine-calendar"],
] as const;
type Totals = Record<typeof resources[number][0], number>;

export function Resources({base}:{base:string}) {
  const admin = base === "/dashboard/admin";
  const [counts, set] = useState<Totals>();
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (admin) return;
    let live = true;
    fail(false);
    api<Totals>("/study/discovery/home", undefined, true).then(value => {
      if (live) set(value);
    }).catch(() => { if (live) fail(true); });
    return () => { live = false; };
  }, [admin, attempt]);
  return (
    <section id="features" className="my-14 scroll-mt-24 phone:my-9">
      <p className="text-xs font-bold tracking-widest text-indigo-700 dark:text-indigo-300">
        {admin ? "ADMIN WORKSPACE" : "STUDENT RESOURCES"}
      </p>
      <h2 className="mt-1 font-display text-[26px] font-extrabold tracking-tight">
        {admin ? "Manage academics" : "Your study tools"}
      </h2>
      {failed && <p role="alert" className="mt-3">Counts unavailable. <button className="underline" onClick={()=>retry(i=>i+1)}>Retry</button></p>}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {resources.map(([key,title,detail,Icon,tab])=>(
          <a key={key} href={base+"?tab="+tab}
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-400 hover:shadow-md dark:border-slate-700 dark:bg-[#172039]">
            <div className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-700 group-even:bg-teal-50 group-even:text-teal-800">
                <Icon size={22}/>
              </span>
              <h3 className="font-display font-bold">{title}</h3>
              <ArrowUpRight size={18} className="ml-auto shrink-0 text-indigo-500"/>
            </div>
            <div className="mt-4 flex items-baseline gap-2 text-sm text-slate-600 dark:text-slate-300">
              {admin ? "Manage →" : <><strong className="text-2xl text-indigo-700 dark:text-indigo-300">
                {counts ? counts[key] : failed ? "—" : <span aria-label="Loading" className="inline-block h-5 w-9 rounded bg-slate-200 motion-safe:animate-pulse"/>}
              </strong>{detail}</>}
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

export function Account({user, closeNav}:{user:Member;closeNav:()=>void}) {
  const [open,toggle] = useState(false);
  const [busy,wait] = useState(false);
  const [error,say] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const base = dashboard(user);
  useEffect(()=>{
    if (!open) return;
    function outside(e:Event) {
      if (!root.current?.contains(e.target as Node)) toggle(false);
    }
    document.addEventListener("pointerdown",outside);
    document.addEventListener("focusin",outside);
    return ()=>{
      document.removeEventListener("pointerdown",outside);
      document.removeEventListener("focusin",outside);
    };
  },[open]);
  async function logout(){
    if (busy) return;
    wait(true); say("");
    try {
      await api("/auth/sign-out",{});
      location.replace("/");
    } catch { say("Sign out failed. Please try again."); wait(false); }
  }
  const row = "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-indigo-50 dark:hover:bg-slate-700";
  return <div ref={root} className="relative" onKeyDown={e=>{
    if(e.key==="Escape" && open){toggle(false);button.current?.focus();}
  }}>
    <button ref={button} aria-label="Account menu" aria-expanded={open} aria-controls="home-account"
      className="flex min-h-11 items-center gap-2 rounded-full border border-slate-200 p-1 pr-2 dark:border-slate-600"
      onClick={()=>{closeNav();toggle(!open);}}>
      {user.avatar ? <img src={user.avatar} alt="" className="size-9 rounded-full object-cover"/> :
        <span className="grid size-9 place-items-center rounded-full bg-indigo-600 font-bold text-white">
          {Array.from(user.name.trim())[0]?.toUpperCase() || "S"}
        </span>}
      <span className="hidden max-w-24 truncate sm:block">{user.name.split(" ")[0]}</span>
      <ChevronDown size={15}/>
    </button>
    {open && <div id="home-account" className="absolute right-0 top-full z-40 mt-2 max-h-[75dvh] w-60 max-w-[74vw] overflow-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-600 dark:bg-[#172039]">
      <div className="mb-1 border-b border-slate-200 px-3 py-3 dark:border-slate-700">
        <strong className="block truncate text-sm">{user.name}</strong>
        <p className="mt-1 text-xs font-medium capitalize opacity-75">{user.role} · {user.status}</p>
      </div>
      {base ? <>
        <a href={base} className={row}><LayoutDashboard size={17}/>Dashboard</a>
        <a href={base+"?tab=profile"} className={row}><User size={17}/>Profile</a>
        <a href={base+"?tab=settings"} className={row}><Settings size={17}/>Settings</a>
      </> : <a href="/account" className={row}><User size={17}/>Account status</a>}
      <button onClick={logout} disabled={busy} className={row+" text-rose-600 dark:text-rose-300"}>
        <LogOut size={17}/>{busy ? "Signing out…" : "Sign out"}
      </button>
      {error && <p className="px-3 py-2 text-xs" role="alert">{error}</p>}
    </div>}
  </div>;
}

export function Footer({brand,base}:{brand:ReactNode;base:string}) {
  const link = "flex w-fit items-center gap-1.5 py-1.5 hover:text-indigo-700 dark:hover:text-indigo-300";
  const head = "mb-2 text-sm font-bold text-slate-900 dark:text-white";
  return <footer className="mt-12 border-t border-slate-200 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-10 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
    <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.55fr_1fr_1.2fr_1fr]">
      <div>{brand}<p className="mt-4 max-w-60 leading-6">Courses, notes and academic updates for HSTU CSE 24.</p></div>
      <div><h3 className={head}>Quick links</h3>
        <a className={link} href="#home">Home</a><a className={link} href="#catalog">Courses</a>
        <a className={link} href="#join">How it works</a><a className={link} href="#faq">FAQ</a>
      </div>
      <div><h3 className={head}>Academics</h3>
        {base ? resources.map(([key,title,,,tab])=><a className={link} key={key} href={base+"?tab="+tab}>{title}</a>) :
          <><a className={link} href="#catalog">Course catalogue</a><a className={link} href="/account">Student access</a></>}
      </div>
      <div><h3 className={head}>Connect with Harun</h3>
        {Object.entries(social).filter(([,url])=>url).map(([label,url])=>
          <a key={label} href={url} rel="noopener noreferrer" target={label==="Email"?undefined:"_blank"} className={link}>
            {label==="Email"?<Mail size={15}/>:<ArrowUpRight size={15}/>}{label}
          </a>)}
      </div>
    </div>
    <div className={"mt-9 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-slate-200 pt-5 text-xs dark:border-slate-700" +
      (base === "/dashboard" ? " pr-16 sm:pr-52" : "")}>
      <span>© {new Date().getFullYear()} StudyMate · HSTU CSE 24</span>
      <span>Designed &amp; developed by Harun</span><a className={link} href="#home">Back to top ↑</a>
    </div>
  </footer>;
}
