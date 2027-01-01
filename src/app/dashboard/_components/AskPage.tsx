"use client";

import { useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { api } from "@/lib/auth-api";

type Result = { answer?:string; title?:string; page?:number; remaining?:number; error?:string };
type Source = { page:number; text?:string; image?:string };
const btn="rounded-lg bg-indigo-600 px-3 py-2 text-white disabled:opacity-50";

export default function AskPage({doc,path,page,jump}:{
  doc:PDFDocumentProxy; path:string; page:number; jump:(n:number)=>void;
}) {
  const [source,setSource]=useState<Source>();
  const [q,setQ]=useState("");
  const [busy,setBusy]=useState(false);
  const [ok,agree]=useState(false);
  const [msg,say]=useState("");
  const [result,show]=useState<Result>();
  const [left,count]=useState<number>();
  const [part,select]=useState(0);
  const lock=useRef(false);
  const chunks=Math.ceil((source?.text?.length || 0)/4000);
  const text=source?.text?.slice(part*4000,(part+1)*4000);
  const valid=source && source.page===page && (source.image || text?.trim());

  async function prepare(asImage:boolean) {
    if(lock.current) return;
    lock.current=true;
    setBusy(true); agree(false); setSource(undefined); say(""); select(0); show(undefined);
    try {
      const p=await doc.getPage(page);
      if(!asImage){
        const tokens=await p.getTextContent();
        const content=tokens.items.map(i=>"str" in i?i.str:"").join(" ").replace(/\s+/g," ").trim();
        if(!content) return say("No text detected. Try Page image.");
        setSource({page,text:content});
      }else{
        const base=p.getViewport({scale:1});
        const viewport=p.getViewport({scale:1400/Math.max(base.width,base.height)});
        const canvas=document.createElement("canvas");
        canvas.width=Math.max(1,Math.round(viewport.width));
        canvas.height=Math.max(1,Math.round(viewport.height));
        const ctx=canvas.getContext("2d");
        if(!ctx) throw Error();
        await p.render({canvas,canvasContext:ctx,viewport}).promise;
        for(const quality of [0.85,0.65,0.45]){
          const image=canvas.toDataURL("image/jpeg",quality).split(",")[1];
          if(image && image.length<=1000000) return setSource({page,image});
        }
        say("Image too large. Try text.");
      }
    } catch { say("Could not read the page. Try again."); }
    finally { lock.current=false; setBusy(false); }
  }

  async function ask(){
    if(!valid || !ok || lock.current || !q.trim()) return;
    const id=new URL(path,location.origin).searchParams.get("pdf");
    if(!id) return say("Open a published PDF from Materials.");
    lock.current=true; setBusy(true); agree(false); show(undefined); say("Waiting for Gemini…");
    try{
      const r=await api<Result>("/study/ask",{id,page,text,image:source.image,question:q.trim(),consent:true},true);
      show(r); say(r.error || "");
      if(typeof r.remaining==="number") count(r.remaining);
    }catch(e){say(e instanceof Error?e.message:"Request failed.");}
    finally{lock.current=false; setBusy(false);}
  }

  return <details className="max-h-[42dvh] shrink-0 overflow-auto border-b border-indigo-200 bg-white px-3 text-sm text-slate-900 dark:bg-slate-900 dark:text-white">
    <summary className="cursor-pointer py-2 font-semibold text-indigo-600 dark:text-indigo-300">
      Ask AI · Page {page} · {left===undefined?"10 attempts/day":left+" remaining"}
    </summary>
    <div className="grid gap-3 pb-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} disabled={busy} onClick={()=>prepare(false)}>Page text</button>
        <button type="button" className={btn} disabled={busy} onClick={()=>prepare(true)}>Page image</button>
      </div>
      {valid && <>
        {chunks>1 && <select className="rounded border bg-transparent p-2" aria-label="Excerpt" disabled={busy} value={part}
          onChange={e=>{select(Number(e.target.value));agree(false);show(undefined);}}>
          {Array.from({length:chunks},(_,i)=><option key={i} value={i}>Part {i+1} of {chunks}</option>)}
        </select>}
        {source.image
          ? <img src={"data:image/jpeg;base64,"+source.image} alt="Preview sent to Gemini" className="mx-auto max-w-full"/>
          : <p className="max-h-32 overflow-auto whitespace-pre-wrap break-words rounded border p-2">{text}</p>}
        <textarea disabled={busy} value={q} maxLength={400} rows={2} className="w-full rounded border bg-transparent p-2"
          placeholder="বাংলা বা English-এ প্রশ্ন করো" aria-label="Question"
          onChange={e=>{setQ(e.target.value);agree(false);}}/>
        <label><input type="checkbox" checked={ok} disabled={busy} onChange={e=>agree(e.target.checked)}/> I am 18+ and authorized to share this preview and question with Google Gemini. No personal, confidential or sensitive data. Google may review and use them to improve products.</label>
        <button type="button" className={btn} disabled={busy || !ok || !q.trim()} onClick={ask}>Ask Gemini</button>
      </>}
      <div role="status">{msg}</div>
      {result?.answer && result.page && <article className="space-y-2">
        <p className="whitespace-pre-wrap break-words">{result.answer}</p>
        <button type="button" className="text-indigo-600 underline dark:text-indigo-300" onClick={()=>jump(result.page!)}>
          {result.title} · Page {result.page}
        </button>
        <p>AI can make mistakes. Verify against the original page.</p>
      </article>}
    </div>
  </details>;
}
