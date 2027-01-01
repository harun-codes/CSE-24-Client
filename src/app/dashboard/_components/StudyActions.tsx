"use client";

import {useState} from "react";

export const actions = {
  ask: "Ask AI",
  summary: "Summary",
  explain: "Explain",
  topics: "Key topics",
  quiz: "Practice MCQ",
  plan: "Revision plan",
};
export type Mode = keyof typeof actions;
export function promptFor(mode:Mode, language:string, minutes:number, question:string) {
  if(mode==="ask") return question.trim();
  const tasks = {
    summary:"Summarize the main idea and up to 5 short bullet points. Preserve technical terms and formulas.",
    explain:"Explain step by step for a beginner. Define the central term and use an example only if supported by the source.",
    topics:"List up to 5 important concepts and one short self-check question for each. Do not predict exam frequency.",
    plan:"Make a timed "+minutes+"-minute revision plan on this material. Include reading, active recall and a self-test. Minutes must total "+minutes+".",
    quiz:"Make 3 short distinct MCQs, fewer if limited evidence. Plain text, one line per MCQ, exactly 7 pipe-separated fields: question|choice1|choice2|choice3|choice4|correct uppercase letter A-D|brief reason. No labels, header, markdown or other pipes. One correct option per question. If no evidence say so.",
  };
  return "Answer in "+language+". Use only this preview. "+tasks[mode];
}

const letters="ABCD";
export function parseQuiz(raw:string) {
  const lines=raw.trim().split(/\r?\n/).filter(l=>l.trim());
  if(!lines.length || lines.length>3) return [];
  const rows=lines.map(line=>line.split("|").map(x=>x.trim()));
  if(rows.some(r=>r.length!==7 || r.some(v=>!v) || !/^[A-D]$/.test(r[5]) ||
    new Set(r.slice(1,5).map(x=>x.toLowerCase())).size!==4)) return [];
  return rows;
}

export function Practice({raw}:{raw:string}){
  const rows=parseQuiz(raw);
  const [picks,set]=useState<Record<number,string>>({});
  const done=rows.every((_,i)=>!!picks[i]);
  if(!rows.length) return <div className="whitespace-pre-wrap break-words">
    <p className="font-semibold">Interactive scoring unavailable. Check the response against the page.</p>
    {raw}
  </div>;
  return <div className="grid gap-4">
    {rows.map(([question,a,b,c,d,key,why],i)=>
      <fieldset key={i} className="min-w-0 space-y-2">
        <legend className="font-semibold">{i+1}. {question}</legend>
        {[a,b,c,d].map((option,j)=>
          <button type="button" key={j} aria-pressed={picks[i]===letters[j]} disabled={!!picks[i]}
            className={"block w-full rounded-lg border p-2 text-left break-words "+
              (!picks[i]?"hover:border-indigo-500":key===letters[j]?"border-emerald-500 bg-emerald-500/10":picks[i]===letters[j]?"border-red-500 bg-red-500/10":"opacity-70")}
            onClick={()=>set(old=>({...old,[i]:letters[j]}))}>{letters[j]}. {option}</button>)}
        {picks[i] && <p role="status">{picks[i]===key?"Correct!":"Correct answer: "+key+"."} {why}</p>}
      </fieldset>)}
    {done && <div className="flex flex-wrap items-center justify-between gap-2">
      <strong>Score {rows.filter((r,i)=>r[5]===picks[i]).length}/{rows.length}</strong>
      <button type="button" className="rounded-lg border px-3 py-2" onClick={()=>set({})}>Retry · no AI request</button>
    </div>}
  </div>;
}
