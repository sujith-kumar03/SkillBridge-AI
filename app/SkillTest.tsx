"use client";
import {useState,useRef} from "react";
import {Check, ClipboardCheck} from "lucide-react";
import {totalMatch} from "./total-match";
import type {Attempt,Result} from "./assessment";

const stages=["Easy","Medium","Hard"];
type Props={
  resumeScore:number; role:string; skills:string[]; matched:string[]; attempt?:Attempt; result?:Result;
  busy:boolean; onAction:(action:string,body:object)=>Promise<void>;
};

export function TotalMatch({resume,test}:{resume:number; test?:number}){
  const total = totalMatch(resume,test);
  if (total === null) return null;
  return (
    <div className="upload-result my-4 flex-wrap justify-between gap-3">
      <div>
        <strong>Total Skill Match</strong>
        <div className="text-sm text-[var(--muted)] mt-1">
          Equal weight · Resume {resume}% and test {test}%
        </div>
      </div>
      <strong className="text-3xl tabular-nums">{total}%</strong>
    </div>
  );
}

function Outcome({result,resumeScore}:{result:Result;resumeScore:number}){
  const weak=[...new Set(result.review.filter(x=>x.answer!==x.expected).map(x=>x.skill))];
  const focused=result.review.filter(x=>x.skill===result.focus);
  return <div aria-live="polite">
    <h3>{result.score}% test-based skill match</h3>
    <p>{result.correct} of 15 correct · {result.date} · Each question counts equally.</p>
    <TotalMatch resume={resumeScore} test={result.score}/>
    <div className="row">
      {stages.map((level,i)=><span className="tag" key={level}>{level} {result.levels[i]}/5</span>)}
    </div>
    {!!focused.length && <p><strong>{result.focus}</strong> · {focused.filter(x=>x.answer===x.expected).length} of {focused.length} focus questions correct</p>}
    {weak.length ? <p>Review these topics next — {weak.join(", ")}.</p>:<p>All answers correct. Try the roadmap project to put these skills into practice.</p>}
    <details>
      <summary>Review all 15 answers</summary>
      {result.review.map((x,i)=><article key={i} className="my-5 border-t border-[var(--line)] pt-4">
        <strong className={x.answer===x.expected?"text-[var(--accent)]":"text-[var(--copper)]"}>
          {i+1}. {stages[Math.floor(i/5)]} · {x.skill} · {x.answer===x.expected?"Correct":"Incorrect"}
        </strong>
        <p>{x.prompt}</p>
        <div>Your answer — {x.answer}</div>
        {x.answer!==x.expected && <div>Correct answer — {x.expected}</div>}
        <p>{x.why}</p>
      </article>)}
    </details>
  </div>
}

function Questions({test,busy,onAction}:{test:Attempt;busy:boolean;onAction:Props["onAction"]}){
  const storageKey="skillbridge-attempt-"+test.id;
  const [answers,setAnswers]=useState<number[]>(()=>{
    try{
      const cached=JSON.parse(sessionStorage.getItem(storageKey)||"null");
      if(Array.isArray(cached)&&cached.length===15&&cached.every(x=>[-1,0,1,2].includes(x)))return cached;
    }catch{}
    return Array(15).fill(-1);
  });
  const [index,go]=useState(()=>answers.includes(-1)?answers.indexOf(-1):14);
  const panel=useRef<HTMLDivElement>(null);
  function move(n:number){
    go(n);
    panel.current?.scrollIntoView({block:"nearest"});
  }
  const answered=answers.filter(x=>x!==-1).length;
  const q=test.questions[index];
  return <div ref={panel}>
    <div className="row justify-between">
      <span className="tag">{stages[Math.floor(index/5)]} · {q.skill}</span>
      <strong>Question {index+1} of 15</strong>
    </div>
    <progress aria-label="Questions answered" max={15} value={answered}/>
    <fieldset key={index} disabled={busy} className="min-w-0">
      <legend className="py-4 text-lg font-semibold" aria-live="polite">{q.prompt}</legend>
      {q.choices.map((choice,i)=><label key={i} className="flex cursor-pointer items-center gap-3 rounded-xl p-3 mb-2"
        style={{background:answers[index]===i?"#34bea51a":"var(--bg)",border:"1px solid "+(answers[index]===i?"var(--accent)":"var(--line)")}}>
        <input type="radio" name="answer" checked={answers[index]===i} style={{width:18,height:18,padding:0,margin:0,flexShrink:0,accentColor:"var(--accent)"}}
          onChange={()=>{
            const next=[...answers];next[index]=i;setAnswers(next);
            try{sessionStorage.setItem(storageKey,JSON.stringify(next))}catch{}
          }}/>
        <span>{choice}</span>
      </label>)}
    </fieldset>
    <div className="row">
      <button type="button" className="alt" disabled={!index||busy} onClick={()=>move(index-1)}>Previous</button>
      {index<14?<button type="button" disabled={busy||answers[index]<0} onClick={()=>move(index+1)}>Next question</button>:
        <button type="button" disabled={busy||answered!==15} onClick={()=>onAction("submit-test",{attemptId:test.id,answers})}><Check/>Submit test</button>}
      <span>{answered}/15 answered</span>
    </div>
    <p>Answers stay in this tab until submission. Return here in the same tab to continue.</p>
  </div>
}

export default function SkillTest({resumeScore,role,skills,matched,attempt,result,busy,onAction}:Props){
  const [focus,select]=useState(result?.focus||"");
  return <section className="my-6 rounded-2xl border border-[var(--line)] p-4 sm:p-6" aria-label="Career skill test">
    <span className="badge"><ClipboardCheck size={18}/> {role} skill test</span>
    {attempt ? <>
      <p>{attempt.focus?"Focus skill · "+attempt.focus:"Balanced career test"} · 5 easy, 5 medium, 5 hard</p>
      <Questions key={attempt.id} test={attempt} busy={busy} onAction={onAction}/>
    </> : <>
      {result && <Outcome result={result} resumeScore={resumeScore}/>}
      <h3>{result?"Try another test":"Check your knowledge"}</h3>
      <p>15 questions · 5 easy, 5 medium, 5 hard. Your test match is the percentage you answer correctly. It measures knowledge of these questions separately from resume coverage.</p>
      <label>Skill focus
        <select value={focus} disabled={busy} onChange={e=>select(e.target.value)}>
          <option value="">Balanced career test</option>
          {!!matched.length&&<optgroup label="Matched skills">{matched.map(x=><option key={x}>{x}</option>)}</optgroup>}
          {skills.some(x=>!matched.includes(x))&&<optgroup label="Other role skills">{skills.filter(x=>!matched.includes(x)).map(x=><option key={x}>{x}</option>)}</optgroup>}
        </select>
      </label>
      <p>{focus?"One "+focus+" question at each level, plus 12 questions on the other role skills.":"The test covers all ten skills for this career."}</p>
      {result && <p>Submitting a retake replaces your last result. Your roadmap progress stays the same.</p>}
      <button disabled={busy} onClick={()=>onAction("start-test",{focus})}>{result?"Retake test":"Start skill test"}</button>
    </>}
  </section>
}
