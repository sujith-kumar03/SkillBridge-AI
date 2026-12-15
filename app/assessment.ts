import bank from "./questions.json";
import data from "./data.json";

export type Question = {skill:string; prompt:string; choices:string[]};
export type Attempt = {id:string; focus:string; questions:Question[]};
export type Result = {
  focus:string; date:string; correct:number; score:number; levels:number[];
  review: {skill:string; prompt:string; answer:string; expected:string; why:string}[];
};
function shuffle<T>(values:T[]) {
  const copy = [...values];
  for (let i=copy.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}

export function makeTest(roleName:string, focus:string): Attempt | null {
  const role=data.roles.find(r=>r.name===roleName);
  if (!role || typeof focus!=="string" || (focus!=="" && !role.skills.includes(focus))) return null;
  const pool=shuffle(role.skills.filter(s=>s!==focus));
  const count=focus?4:5;
  const questions: Question[]=[];
  for (let level=0;level<3;level++) {
    const topics=Array.from({length:count},(_,i)=>pool[(level*count+i)%pool.length]);
    if(focus) topics.push(focus);
    for(const skill of shuffle(topics)){
      const [prompt,right,b,c]=bank[skill as keyof typeof bank][level];
      questions.push({skill,prompt,choices:shuffle([right,b,c])});
    }
  }
  return {id:crypto.randomUUID(),focus,questions};
}

export function gradeTest(attempt:Attempt,answers:unknown):Result|null {
  if(!Array.isArray(answers)||answers.length!==15||attempt.questions.length!==15||
    !Array.from(answers).every(a=>Number.isInteger(a)&&a>=0&&a<3)) return null;
  const levels=[0,0,0];
  const review=attempt.questions.map((q,i)=>{
    const level=Math.floor(i/5);
    const [,expected,,,why]=bank[q.skill as keyof typeof bank][level];
    const answer=q.choices[answers[i]];
    if(answer===expected) levels[level]++;
    return {skill:q.skill,prompt:q.prompt,answer,expected,why};
  });
  const correct=levels.reduce((a,b)=>a+b,0);
  return {focus:attempt.focus,date:new Date().toISOString().slice(0,10),correct,score:Math.round(100*correct/15),levels,review};
}
