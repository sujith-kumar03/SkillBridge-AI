import data from "./data.json";

export type Project = { title: string; skills: string[] };

export function extractSkills(raw: string) {
  const names = Object.keys(data.lookup)
    .sort((a, b) => b.length - a.length)
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const matches = raw
    .toLowerCase()
    .replace(/\s+/g, " ")
    .matchAll(
      new RegExp("(?<![a-z0-9])(" + names.join("|") + ")(?![a-z0-9])", "g"),
    );
  return [
    ...new Set(
      Array.from(matches)
        .filter(
          (m) =>
            !/(?:\bno(?: experience (?:in|with))?|without|never used|want to learn|interested in learning) $/.test(
              m.input.slice(Math.max(0, m.index - 45), m.index),
            ),
        )
        .map((m) => data.lookup[m[1] as keyof typeof data.lookup]),
    ),
  ];
}

type PDFItem = {str?:string; hasEOL?:boolean; transform?:number[]; width?:number; height?:number};
export function pdfLines(items: PDFItem[]) {
  const lines:string[]=[];
  let line="", previous:PDFItem|undefined;
  for(const item of items){
    if(typeof item.str!=="string") continue;
    const t=item.transform, last=previous?.transform;
    if(t && last && Math.abs(t[5]-last[5])>Math.max(3,(previous?.height||10)*0.55)){
      lines.push(line); line="";
    }
    if(line && item.str && (!t || !last || t[4]-last[4]-(previous?.width||0)>1)) line+=" ";
    line+=item.str;
    previous=item;
    if(item.hasEOL){lines.push(line);line="";previous=undefined}
  }
  return [...lines,line].join("\n");
}

const heading=/^(?:(?:selected|key|academic|personal|major|mini|technical|college|final[ -]year|professional|relevant|notable|recent|software|engineering|research|featured|university|capstone|portfolio|team|individual|course|side|and|&|ai\/ml)\s+)*projects?(?:\s+(?:experience|details|work|undertaken|portfolio|completed))?\s*[:–—-]?\s*$/i;
const stop=/^(?:(?:technical|core|key|soft|professional|personal|work|academic|additional|relevant|other|career|industry|extra[- ]curricular|co[- ]curricular|volunteer)\s+)*(?:skills?|skills? summary|technologies|education|qualifications?|employment|experience|history|internships?|training|certificates?|certifications?|courses?|achievements?|awards?|languages?(?: known)?|interests?|hobbies|summary|publications?|papers?|patents?|activities|leadership|positions of responsibility|declaration|references?|contact|profile|objective|details|information|strengths?|accomplishments|coursework|volunteering|honou?rs?)\s*(?:$|:)/i;
const explicit=/^(?:project(?:\s*(?:title|name|#?\d+))?|(?:major|mini|academic|final[ -]year|personal|capstone) project)\s*[:–—.-]\s*(.+)$/i;
const description=/^(?:built|created|worked|used|developed|designed|implemented|deployed|trained|developing|designed|integrated|responsible|achieved|utilized|managed|analysed|analyzed|automated|improved|performed|applied|leveraged|conducted|using|to|and|with|for|a|an|the|this|features?|tech(?:nology)? stack|tech(?:nologies)?|tools?|description|stack|role|duration|team size|frameworks?|libraries|objective of|https?)(?:\b|:)/i;
export function analyzeText(raw:string){
  const skills=extractSkills(raw);
  const blocks:{title:string; lines:string[]}[]=[];
  let inside=false;
  let current:typeof blocks[number]|undefined;
  for(const original of raw.split(/[\n\r\f]+/)){
    let line=original.replace(/\s+/g," ").trim().replace(/^[•▪◦●◆►*➢❖–—-]+\s*/,"");
    if(!line) continue;
    const section=line.match(/^(.{0,65}?projects?)\s*:\s*(.+)$/i);
    let start=false;
    if(section&&heading.test(section[1])){inside=true;start=true;line=section[2]}
    if(heading.test(line)){inside=true;current=undefined;continue}
    const named=line.match(explicit);
    if(named){inside=true;start=true;line=named[1]}
    if(!inside) continue;
    if(current && /^technologies\s*:/i.test(line)){
      current.lines.push(line);continue
    }
    if(!start&&stop.test(line)&&!/^skills? (?:used|applied)/i.test(line)&&!/^technologies (?:used|applied)/i.test(line)){inside=false;current=undefined;continue}
    if(/^(?:page\s*)?\d+(?:\s*of\s*\d+)?$/i.test(line)) continue;
    if(/^project\s*#?\d+\s*:?$/i.test(line)){current=undefined;continue}
    const numbered=/^\d{1,2}[.)]\s+/.test(line);
    line=line.replace(/^\d{1,2}[.)]\s+/,"");
    const title=line.split(/\s+[|–—-]\s+|:\s+|\s+\(?(?:19|20)\d{2}\b/)[0].trim();
    const looksLikeTitle=title.length<=125 && title.split(" ").length<=15 &&
      !description.test(line) && !Object.hasOwn(data.lookup,title.toLowerCase()) && !/[.,;]$/.test(title) && !/[,|]/.test(title) &&
      (title!==line || /^[A-Z\d]/.test(title) && (title===title.toUpperCase() || /\s[A-Z]/.test(title) || !title.includes(" ")));
    if(!current || start || numbered || (looksLikeTitle && (current.lines.length>1 || /[:|–—]| - /.test(current.lines[0])))){
      current={title:(!start && description.test(line)?"Project "+(blocks.length+1):title||"Project "+(blocks.length+1)).slice(0,125),lines:[]};
      blocks.push(current);
    }
    current.lines.push(line);
  }
  const projects=blocks.slice(0,30).map(b=>({title:b.title,skills:extractSkills(b.lines.join("\n"))}));
  return {skills,projects};
}

export function projectMatch(projects:Project[], required:string[], reviewed:string[]){
  const canonical=(s:string)=>Object.hasOwn(data.lookup,s.toLowerCase())?data.lookup[s.toLowerCase() as keyof typeof data.lookup]:s;
  const known=new Set(reviewed.map(canonical));
  const score=(n:number)=>required.length?Math.round(100*n/required.length):0;
  const items=projects.map(p=>{
    const skills=[...new Set(p.skills.map(canonical).filter(s=>known.has(s)))];
    const matched=required.filter(s=>skills.includes(s));
    return {title:p.title,skills,matched,score:score(matched.length)};
  });
  const matched=required.filter(s=>items.some(p=>p.matched.includes(s)));
  return {items,matched,score:score(matched.length),missing:required.filter(s=>!matched.includes(s))};
}
