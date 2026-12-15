import {projectMatch, type Project} from "./projects";
import {Plus, X} from "lucide-react";

type Props = {
  projects: Project[];
  role: {name:string; skills:string[]};
  reviewed:string[];
  onChange?:(projects:Project[])=>void;
};
export default function ProjectMatch({projects,role,reviewed,onChange}:Props){
  if(!projects.length&&!onChange)return null;
  const report=projectMatch(projects,role.skills,reviewed);
  function update(i:number,patch:Partial<Project>){
    onChange?.(projects.map((p,j)=>i===j?{...p,...patch}:p));
  }
  return <section className="my-6 rounded-2xl border border-[var(--line)] p-4 sm:p-6" aria-label="Project analysis">
    <span className="badge">Project analysis · {role.name}</span>
    {projects.length>0 ? <>
      <h3 aria-live="polite">{report.score}% project skill match</h3>
      <p>{report.matched.length} of {role.skills.length} required skills appear in your reviewed projects. Repeated skills count once.</p>
      <progress aria-label="Project skill coverage" max={100} value={report.score}/>
      {projects.map((p,i)=>{
        const item=report.items[i];
        return <article key={i} className="mt-4 border-t border-[var(--line)] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <strong>{p.title || "Project "+(i+1)}</strong>
            <span className="tag">{item.score}% match</span>
          </div>
          <p>{item.matched.length?"Matched · "+item.matched.join(", "):"No matching role skills detected in this project."}</p>
          {item.skills.some(s=>!item.matched.includes(s))&&<p>Other skills · {item.skills.filter(s=>!item.matched.includes(s)).join(", ")}</p>}
          {onChange&&<details>
            <summary>Edit project</summary>
            <label>Project title<input maxLength={125} value={p.title} onChange={e=>update(i,{title:e.target.value})}/></label>
            <p>Select the skills you used in this project. Add any missing ones to the reviewed skills above.</p>
            <div className="row">
              {reviewed.map(s=><button key={s} type="button" aria-pressed={p.skills.includes(s)}
                className={p.skills.includes(s)?"good":"alt"} onClick={()=>update(i,{skills:p.skills.includes(s)?p.skills.filter(x=>x!==s):[...p.skills,s]})}>{s}</button>)}
            </div>
            <button type="button" className="alt" onClick={()=>onChange(projects.filter((_,j)=>j!==i))}><X/> Remove project</button>
          </details>}
        </article>
      })}
      {report.missing.length>0&&<p>Skills to demonstrate in a project · {report.missing.join(", ")}</p>}
      <p>This percentage measures skills mentioned in projects. They already count toward your resume match and add no extra weight to the total.</p>
    </>:<p>No projects identified. Add a project and select the skills you used to see your match.</p>}
    {onChange&&<>
      {projects.length<30&&<button className="alt" type="button" onClick={()=>onChange([...projects,{title:"Project "+(projects.length+1),skills:[]}])}><Plus/> Add project</button>}
      <p>Review project titles and skills before saving. Only these project details are saved with the plan.</p>
    </>}
  </section>
}
