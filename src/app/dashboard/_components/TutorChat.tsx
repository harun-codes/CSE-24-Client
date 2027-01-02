"use client";
import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Minus,
  Send,
  History,
  Plus,
  Trash2,
  ArrowUpRight,
  LoaderCircle,
} from "lucide-react";
import { api } from "@/lib/auth-api";
import { bank } from "./QuestionGallery";
import AcademicDocumentViewer, { type Preview } from "./AcademicDocumentViewer";

const path = "/study/discovery/tutor";
const labels = {
  course: "Courses",
  material: "Lecture PDFs",
  question: "Past questions",
  assignment: "Assignments",
  exam: "Exams",
  notice: "Latest notices",
  routine: "Class routine",
  calendar: "Calendar",
  all: "All resources",
};
type Kind = keyof typeof labels;
type Plan = { kind: Kind; query: string; when: string; lang: string };
type Row = {
  id: string;
  kind: Kind;
  title: string;
  subtitle?: string;
  at?: number;
  path?: string;
  version?: number;
  folderId?: string;
};
type Reply = {
  rows: Row[];
  page: number;
  total: number;
  plan: Plan;
  error?: string;
  left: number;
};
type Turn = { q: string; plan: Plan; data?: Reply };
type Chat = { id: string; turns: Turn[] };
type Status = { uid: string; left: number; enabled: boolean };
const pill =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold hover:border-indigo-500 disabled:opacity-50 dark:border-slate-700";
const types = Object.keys(labels) as Kind[];
const fmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
function heading(r: Reply) {
  const n = r.total,
    l = r.plan.lang;
  if (l === "bn")
    return n
      ? n + "টি ফলাফল পাওয়া গেছে।"
      : "কিছু পাওয়া যায়নি। কোর্স কোড দিয়ে খুঁজে দেখো।";
  if (l === "banglish")
    return n
      ? n + " ta result peyechi."
      : "Kichu paini. Course code diye dekho.";
  return n
    ? n + " matching resource" + (n === 1 ? "" : "s")
    : "No matches. Try a course code or a shorter keyword.";
}
function read(key: string): Chat[] {
  try {
    const list = JSON.parse(localStorage.getItem(key) || "[]");
    if (!Array.isArray(list)) return [];
    return list
      .slice(0, 12)
      .filter(
        (c) =>
          typeof c?.id === "string" && Array.isArray(c.turns) && c.turns.length,
      )
      .map((c) => ({
        id: c.id,
        turns: c.turns.slice(-12).map((t: Turn) => {
          if (
            typeof t.q !== "string" ||
            !types.includes(t.plan.kind) ||
            typeof t.plan.query !== "string" ||
            typeof t.plan.when !== "string" ||
            typeof t.plan.lang !== "string"
          )
            throw Error();
          return {
            q: t.q,
            plan: {
              kind: t.plan.kind,
              query: t.plan.query,
              when: t.plan.when,
              lang: t.plan.lang,
            },
          };
        }),
      }));
  } catch {
    return [];
  }
}

export function HomeTutor() {
  const [student, setStudent] = useState<{_id:string; name:string}>();
  useEffect(() => {
    let version = 0;
    function refresh() {
      const check = ++version;
      api<{_id:string; name:string; role:string; status:string}>("/me", undefined, true)
        .then(user => {
          if (version === check) setStudent(user?.role === "student" && user.status === "approved" && user._id ? user : undefined);
        })
        .catch(() => { if (version === check) setStudent(undefined); });
    }
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      ++version;
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  if (!student) return null;
  return <TutorChat key={student._id} home name={student.name || "Student"}
    browse={target => location.assign("/dashboard#study-chat/" + target)} />;
}

export default function TutorChat({
  name,
  browse,
  home = false,
}: {
  home?: boolean;
  name: string;
  browse: (id: string) => void;
}) {
  const [open, toggle] = useState(false),
    [history, view] = useState(false),
    [busy, wait] = useState(false);
  const [status, update] = useState<Status>(),
    [chats, set] = useState<Chat[]>([]),
    [current, choose] = useState("");
  const [msg, say] = useState(""),
    [warning, warn] = useState(""),
    [q, type] = useState(""),
    [agree, consent] = useState(false);
  const [ai, mode] = useState(false),
    [file, preview] = useState<Preview>();
  const [retry, again] = useState<{ q: string; plan?: Plan; page: number }>();
  const pendingSearch = useRef<AbortController | null>(null);
  useEffect(() => () => pendingSearch.current?.abort(), [open]);
  const panel = useRef<HTMLElement>(null);
  const [reload, reconnect] = useState(0);
  useEffect(() => {
    const viewport = window.visualViewport;
    const box = panel.current;
    if (!open || !viewport || !box) return;
    const resize = () => {
      const small = window.matchMedia("(max-width: 639px)").matches;
      box.style.height = small ? viewport.height + "px" : "";
      box.style.top = small ? viewport.offsetTop + "px" : "";
    };
    resize();
    viewport.addEventListener("resize", resize);
    viewport.addEventListener("scroll", resize);
    return () => {
      viewport.removeEventListener("resize", resize);
      viewport.removeEventListener("scroll", resize);
    };
  }, [open]);
  const feed = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) panel.current?.querySelector<HTMLButtonElement>('button[aria-label="Minimize chat"]')?.focus({preventScroll:true});
    else if (wasOpen.current) launcher.current?.focus({preventScroll:true});
    wasOpen.current = open;
  }, [open]);
  const lock = useRef(false),
    owner = useRef("");
  const turns = chats.find((c) => c.id === current)?.turns || [];
  const last = turns.at(-1);
  const key = (id: string) => "study-tutor-23:" + id;
  useEffect(() => {
    if (!open) return;
    let live = true;
    api<Status>(path, undefined, true)
      .then((s) => {
        if (!live) return;
        if (owner.current !== s.uid) {
          const saved = read(key(s.uid));
          owner.current = s.uid;
          set(saved);
          choose("");
          type("");
          consent(false);
          again(undefined);
        }
        update(s);
      })
      .catch(() => {
        if (live) {
          update(undefined);
          say("Could not connect to StudyMate. Check your connection and try again.");
        }
      });
    return () => {
      live = false;
    };
  }, [open, reload]);
  useEffect(() => {
    const box = feed.current;
    if (!open || !box) return;
    if (!status || history || (!last && !busy && !msg)) { box.scrollTop = 0; return; }
    if (busy || msg) { box.scrollTop = box.scrollHeight; return; }
    const article = box.querySelector("article:last-of-type");
    if (article) box.scrollTop += article.getBoundingClientRect().top - box.getBoundingClientRect().top - 12;
  }, [open, status, history, last, busy, msg]);
  useEffect(() => {
    if (!open) return;
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape" && !document.querySelector("dialog[open]"))
        toggle(false);
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [open]);
  function save(list: Chat[]) {
    const keep = list.slice(0, 12);
    set(keep);
    try {
      localStorage.setItem(
        key(owner.current),
        JSON.stringify(
          keep.map((c) => ({
            id: c.id,
            turns: c.turns.map(({ q, plan }) => ({ q, plan })),
          })),
        ),
      );
      warn("");
    } catch {
      warn("History could not be saved on this device.");
    }
  }
  function switchTo(id = "") {
    choose(id);
    view(false);
    type("");
    say("");
    again(undefined);
    consent(false);
  }
  const confirmBox = useRef<HTMLDialogElement>(null);
  const [pendingDelete, setPendingDelete] = useState("");
  function remove(id: string) {
    setPendingDelete(id);
    confirmBox.current?.showModal();
  }
  function deleteChat() {
    const id = pendingDelete;
    confirmBox.current?.close();
    if (!id || busy) return;
    save(chats.filter((c) => c.id !== id));
    if (current === id) switchTo();
  }
  async function visit(row: Row) {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    say("");
    again(undefined);
    try {
      if (row.kind === "material") {
        const m = row.path?.match(
          /^\/study\/materials\/([a-f0-9]{24})\/([^/:?#]+)$/i,
        );
        if (!m) throw Error();
        browse(["course", m[1], m[2], row.id].join(":"));
      } else if (row.kind === "course") browse("course:" + row.id);
      else if (
        row.kind === "question" ||
        row.kind === "routine" ||
        row.kind === "calendar"
      ) {
        let response: Response;
        if (row.kind === "question")
          response = await bank("/" + row.folderId + "/files/" + row.id);
        else {
          const base = (
            process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
          ).replace(/\/+$/, "");
          const { rows } = await api<{
            rows: { _id: string; version: string }[];
          }>("/academic-documents", undefined, true);
          const doc = rows.find((d) => d._id === row.kind);
          if (!doc) throw Error();
          const { token } = await api<{ token: string }>("/auth/token");
          response = await fetch(
            base +
              "/academic-documents/" +
              row.kind +
              "/file?version=" +
              encodeURIComponent(doc.version),
            {
              credentials: "include",
              cache: "no-store",
              headers: { Authorization: "Bearer " + token },
              signal: AbortSignal.timeout(30000),
            },
          );
        }
        if (!response.ok) throw Error();
        const blob = await response.blob();
        if (
          !blob.size ||
          ![
            "application/pdf",
            "image/png",
            "image/webp",
            "image/jpeg",
          ].includes(blob.type)
        )
          throw Error();
        preview({
          name: row.kind === "question" ? row.title : row.subtitle || row.title,
          title: row.title,
          blob,
        });
      } else {
        if (!row.version) throw Error();
        const h = "#notice/" + row.id + "/" + row.version;
        if (home) location.assign("/dashboard" + h);
        else if (location.hash === h) window.dispatchEvent(new Event("hashchange"));
        else location.hash = h;
      }
      toggle(false);
    } catch {
      say("Unable to open. Refresh the search or check your access.");
    } finally {
      lock.current = false;
      pendingSearch.current = null;
      wait(false);
    }
  }
  async function send(question: string, plan?: Plan, page = 0) {
    if (!status || lock.current || !question.trim() || (!plan && !agree))
      return;
    const who = status.uid;
    const request = plan ? new AbortController() : null;
    pendingSearch.current = request;
    const previous = last?.plan;
    lock.current = true;
    wait(true);
    say("");
    again(undefined);
    consent(false);
    try {
      const data = await api<Reply>(
        path,
        plan ? { plan, page } : { message: question, previous, consent: true },
        true, "POST", request?.signal,
      );
      if (request?.signal.aborted || owner.current !== who) return;
      if (typeof data.left === "number") update({ ...status, left: data.left });
      if (data.error) throw Error(data.error);
      const id = current || crypto.randomUUID();
      const item = { q: question, plan: data.plan, data };
      save([
        { id, turns: [...turns, item].slice(-12) },
        ...chats.filter((c) => c.id !== id),
      ]);
      choose(id);
      type("");
    } catch (e) {
      say(e instanceof Error ? e.message : "Try again.");
      if (request?.signal.aborted) { say(""); return; }
      again({ q: question, plan, page });
    } finally {
      lock.current = false;
      pendingSearch.current = null;
      wait(false);
    }
  }
  function quick(
    kind: Kind,
    query = "",
    when = ["assignment", "exam"].includes(kind) ? "upcoming" : "any",
  ) {
    void send(labels[kind] + (query ? " · " + query : ""), {
      kind,
      query,
      when,
      lang: last?.plan.lang || "en",
    });
  }
  // Keep a longer Gemini draft intact when switching to quick search.
  const tooLong = q.length > (ai ? 500 : 100);
  function submit() {
    if (tooLong) return;
    const input = q.trim();
    const command = input.toLowerCase().normalize("NFC").replace(/\s+/g, " ");
    const action = /^(?:open|ওপেন|খোলো|খুলে দাও) (.+)$/.exec(command)?.[1]
      ?? /^(.+?) (?:open|ওপেন|খোলো|খুলে দাও)$/.exec(command)?.[1];
    const token = (action ?? command).replace(/(?: নম্বর)?টা$| নম্বর$/u, "");
    const index = /^[1-6১-৬]$/.test(token)
      ? "123456১২৩৪৫৬".indexOf(token) % 6
      : ["first", "second", "third", "fourth", "fifth", "sixth"].findIndex(
          (word, i) => word === token ||
            ["প্রথম", "দ্বিতীয়", "তৃতীয়", "চতুর্থ", "পঞ্চম", "ষষ্ঠ"][i].normalize("NFC") === token,
        );
    const target = last?.data?.rows[index];
    if (target && (action || /^[1-6১-৬]$/.test(command))) {
      type("");
      void visit(target);
      return;
    }
    if (ai && status?.left === 0) {
      say("Daily AI limit reached. Turn off Gemini to use free search.");
      return;
    }
    if (ai) void send(input);
    else quick("all", input);
  }
  const disabled = busy || !status;
  return (
    <>
      {file && (
        <AcademicDocumentViewer file={file} close={() => preview(undefined)} />
      )}
      <dialog
        ref={confirmBox}
        onClose={() => setPendingDelete("")}
        onKeyDown={e => e.stopPropagation()}
        onClick={e => { if (e.target === e.currentTarget) confirmBox.current?.close(); }}
        aria-labelledby="sm-chat-delete-title"
        aria-describedby="sm-chat-delete-detail"
        className="m-auto w-[min(380px,92vw)] rounded-3xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/55 backdrop:backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
      >
        <div className="p-6">
          <div className="mb-4 flex items-center gap-3 text-sm font-semibold text-indigo-600 dark:text-indigo-300">
            <Sparkles size={20}/> StudyMate AI
          </div>
          <h2 className="text-xl font-bold" id="sm-chat-delete-title">Delete this conversation?</h2>
          <p id="sm-chat-delete-detail" className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
            This removes the chat history from this device. You can’t undo this.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" autoFocus className={pill} onClick={() => confirmBox.current?.close()}>Cancel</button>
            <button type="button" disabled={busy || !pendingDelete} onClick={deleteChat}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700">
              <Trash2 size={16}/> Delete chat
            </button>
          </div>
        </div>
      </dialog>
      {!open ? (
        <button
          ref={launcher}
          aria-label="Open StudyMate AI"
          onClick={() => {
            say("");
            update(undefined);
            view(false);
            toggle(true);
          }}
          className={(home ? "bottom-[calc(1rem+env(safe-area-inset-bottom))] " : "bottom-[calc(var(--study-nav-height,76px)+12px)] ") + "fixed right-4 z-40 flex items-center gap-2 rounded-full bg-indigo-600 p-4 font-bold text-white shadow-xl motion-safe:transition hover:bg-indigo-700 sm:right-6 lg:bottom-6"}
        >
          <Sparkles size={22} />
          <span className="hidden sm:inline">StudyMate AI</span>
        </button>
      ) : (
        <section
          ref={panel}
          aria-label="StudyMate AI"
          className="motion-safe:animate-[tutorEnter_.2s_ease-out] fixed inset-0 z-[90] flex h-dvh flex-col overflow-hidden bg-white text-sm text-slate-900 shadow-2xl dark:bg-slate-900 dark:text-slate-100 sm:inset-auto sm:right-5 sm:bottom-5 sm:h-[min(720px,90dvh)] sm:w-[430px] sm:rounded-3xl sm:border sm:border-indigo-300"
        >
          <style>
            {
              "@keyframes tutorEnter{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}"
            }
          </style>
          <header className="flex items-center gap-3 bg-gradient-to-r from-indigo-700 to-violet-600 px-4 pb-2 pt-[max(.5rem,env(safe-area-inset-top))] sm:py-4 text-white">
            <Sparkles />
            <div className="flex-1">
              <strong className="text-lg">StudyMate AI</strong>
              <p className="text-xs [@media(max-height:480px)]:hidden">Your personal academic assistant</p>
            </div>
            <button
              aria-label="Minimize chat"
              className="rounded-lg p-2 hover:bg-white/20"
              onClick={() => toggle(false)}
            >
              <Minus />
            </button>
          </header>
          {status && <nav className="flex flex-wrap gap-2 border-b border-slate-200 p-2 dark:border-slate-700">
            <button
              className={pill}
              disabled={disabled}
              onClick={() => switchTo()}
            >
              <Plus size={15} />
              New chat
            </button>
            <button
              className={pill}
              disabled={disabled}
              onClick={() => view(!history)}
            >
              <History size={15} />
              {history ? "Back" : "History (" + chats.length + ")"}
            </button>
            {current && !history && (
              <button
                className={pill}
                disabled={disabled}
                onClick={() => remove(current)}
              >
                Clear
              </button>
            )}
          </nav>}
          {status && warning && <p role="alert">{warning}</p>}
          <div ref={feed} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-slate-50 p-4 dark:bg-slate-950">
            {!status ? (
              <div role="status" className="space-y-3 p-3 text-center">
                <p>{msg || "Connecting to StudyMate…"}</p>
                {msg && <button className={pill} onClick={() => {
                  say("");
                  reconnect(n => n + 1);
                }}>Try again</button>}
              </div>
            ) : history ? (
              <>
                <h3 className="font-bold">On this device · last 12 chats</h3>
                {!chats.length && <p>No saved searches yet.</p>}
                {chats.map((c) => (
                  <div className="flex gap-2" key={c.id}>
                    <button
                      className={pill + " min-w-0 flex-1"}
                      onClick={() => switchTo(c.id)}
                    >
                      <span className="truncate">{c.turns[0].q}</span>
                    </button>
                    <button
                      className={pill}
                      aria-label="Delete chat"
                      onClick={() => remove(c.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </>
            ) : (
              <>
                {!last && (
                  <div>
                    <h3 className="mb-1 wrap-anywhere text-xl font-bold">
                      Hello, {name.split(" ")[0]}!
                    </h3>
                    <p>What would you like to find today?</p>
                    <p className="mt-2 text-xs">বাংলা · English · Banglish</p>
                  </div>
                )}
                {turns.map(({ q, plan, data }, i) => (
                  <article key={i} className="space-y-2">
                    <p className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-sm bg-indigo-600 px-4 py-2 break-words text-white">
                      {q}
                    </p>
                    {!data ? (
                      <button
                        className={pill}
                        disabled={disabled}
                        onClick={() => void send(q, plan)}
                      >
                        Refresh results · free
                      </button>
                    ) : (
                      <>
                        <p className="font-medium">{heading(data)}</p>
                        <p className="text-xs opacity-75">
                          {labels[plan.kind]} · {plan.query || "All"} ·{" "}
                          {plan.when}
                        </p>
                        {data.rows.map((row, j) => (
                          <button
                            key={row.kind + row.id + j}
                            disabled={disabled}
                            onClick={() => void visit(row)}
                            className="block w-full rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-sm hover:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
                          >
                            <span className="flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                              {j + 1} ·{" "}
                              {row.kind === "material"
                                ? "Open PDF"
                                : "Open · " + labels[row.kind]}
                              <ArrowUpRight size={16} />
                            </span>
                            <strong className="my-1 block break-words">
                              {row.title}
                            </strong>
                            <span className="block break-words text-xs opacity-80">
                              {row.subtitle}
                            </span>
                            {row.at && (
                              <span className="mt-1 block text-xs">
                                {row.kind === "assignment" ? "Due · " : ""}
                                {fmt.format(row.at)} · Dhaka
                              </span>
                            )}
                          </button>
                        ))}
                        {data.page * 6 + 6 < data.total && (
                          <button
                            disabled={disabled}
                            className={pill}
                            onClick={() => void send(q, plan, data.page + 1)}
                          >
                            More results
                          </button>
                        )}
                      </>
                    )}
                  </article>
                ))}
                {last?.data && (
                  <button className={pill} disabled={disabled}
                    onClick={() => void send(last.q, last.plan, last.data?.page ?? 0)}>
                    Refresh results · free
                  </button>
                )}
                {last && (
                  <div className="flex flex-wrap gap-2">
                    {(["material", "question", "assignment", "exam"] as Kind[])
                      .filter((k) => k !== last.plan.kind)
                      .map((k) => (
                        <button
                          key={k}
                          disabled={disabled}
                          className={pill}
                          onClick={() => quick(k, last.plan.query)}
                        >
                          {labels[k]} {last.plan.query}
                        </button>
                      ))}
                    <button
                      disabled={disabled}
                      className={pill}
                      onClick={() => quick(last.plan.kind, "", "any")}
                    >
                      Remove filters
                    </button>
                  </div>
                )}
                <details open={!last}>
                  <summary className="cursor-pointer font-semibold">
                    Quick searches · no AI usage
                  </summary>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {types.slice(0, 8).map((k) => (
                      <button
                        key={k}
                        className={pill}
                        disabled={disabled}
                        onClick={() => quick(k)}
                      >
                        {labels[k]}
                      </button>
                    ))}
                  </div>
                </details>
                <div role="status">
                  {busy && (
                    <span className="flex gap-2">
                      <LoaderCircle className="motion-safe:animate-spin" size={18} />
                      {pendingSearch.current ? "Waiting for results · no AI usage" : "Searching with Gemini…"}
                    </span>
                  )}
                  {msg && <p>{msg}</p>}
                  {retry && (
                    <button
                      className={pill}
                      disabled={disabled}
                      onClick={() => {
                        if (retry.plan)
                          void send(retry.q, retry.plan, retry.page);
                        else {
                          type(retry.q);
                          mode(true);
                          consent(false);
                          say("Review and send again.");
                          again(undefined);
                        }
                      }}
                    >
                      Retry
                    </button>
                  )}
                </div>

              </>
            )}
          </div>
          {status && !history && (
            <footer className="space-y-2 border-t border-slate-200 p-3 pb-[max(.75rem,env(safe-area-inset-bottom))] dark:border-slate-700">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs">
                <label>
                  <input
                    type="checkbox"
                    disabled={disabled || !status?.enabled}
                    checked={ai}
                    onChange={(e) => {
                      mode(e.target.checked);
                      consent(false);
                    }}
                  />{" "}
                  Gemini search
                </label>
                <span>
                  {status ? status.left + " AI left · shared with PDFs" : "Connecting…"}
                </span>
              </div>
              {ai && (
                <label className="block text-xs">
                  <input
                    type="checkbox"
                    disabled={disabled}
                    checked={agree}
                    onChange={(e) => consent(e.target.checked)}
                  />{" "}
                  I’m 18+. Share this question and previous filters{" "}
                  {last
                    ? "(" +
                      [last.plan.kind, last.plan.query, last.plan.when].join(
                        " ",
                      ) +
                      ")"
                    : ""}{" "}
                  with Gemini. Google may review them. No private data. Uses 1
                  attempt.
                </label>
              )}
              <div className="flex gap-2">
                <textarea
                  className="min-h-11 min-w-0 flex-1 resize-none [field-sizing:content] max-h-24 rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-base"
                  aria-label="Search message"
                  enterKeyHint="send"
                  rows={1}
                  maxLength={ai ? 500 : 100}
                  placeholder={
                    ai
                      ? "পরীক্ষা খুঁজে দাও"
                      : "Course code or keyword"
                  }
                  disabled={disabled}
                  value={q}
                  onChange={(e) => {
                    type(e.target.value);
                    consent(false);
                  }}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing
                    ) {
                      e.preventDefault();
                      if (q.trim() && (!ai || agree)) submit();
                    }
                  }}
                />
                <button
                  aria-label="Send message"
                  className="rounded-xl bg-indigo-600 px-4 text-white disabled:opacity-40"
                  disabled={disabled || tooLong || !q.trim() || (ai && !agree)}
                  onClick={submit}
                >
                  <Send size={19} />
                </button>
              </div>
              <p className="flex justify-between text-xs opacity-75">
                {tooLong ? (
                  <span role="alert">Shorten to 100 characters or turn Gemini back on.</span>
                ) : <span>Saved locally · Verify details in the source.</span>}
                <span>
                  {q.length}/{ai ? 500 : 100}
                </span>
              </p>
            </footer>
          )}
        </section>
      )}
    </>
  );
}
