import assert from 'node:assert/strict';
import {build} from 'esbuild';
import data from '../app/data.json' with {type:'json'};
const compiled=await build({stdin:{contents:'export * from "./app/projects";export * from "./app/engine"',resolveDir:process.cwd()},platform:'node',format:'esm',bundle:true,write:false})
const {analyzeText,projectMatch,pdfLines,input,analyze}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].contents).toString('base64'));
const lines=['Technical Skills: Excel, Statistics','Academic Projects','Churn Predictor','Built with Python, Pandas and sklearn.','Sales Dashboard','Used Python, SQL and Power BI.','Education','Machine Learning'];
const raw=pdfLines(lines.map((str,i)=>({str,transform:[1,0,0,1,10,800-i*15],height:11})))
const result=analyzeText(raw);
assert.deepEqual(result.projects.map(p=>p.title),['Churn Predictor','Sales Dashboard']);
assert.deepEqual(result.projects.map(p=>p.skills),[['Python','Pandas','Scikit-learn'],['Python','SQL','Power BI']])
const role=data.roles[0];
const match=projectMatch(result.projects,role.skills,result.skills)
assert.equal(match.score,30);
assert.deepEqual(match.items.map(p=>p.score),[30,10])
assert.equal(projectMatch(result.projects,data.roles[2].skills,result.skills).score,40)
assert.equal(projectMatch(result.projects,role.skills,result.skills.filter(s=>s!=='Python')).score,20)
assert.equal(analyzeText('Skills: SQL, Python\nEducation\nExcel').projects.length,0)
assert.equal(analyzeText('Project 1: Sales | SQL\nProject 2: Demo | Pandas').projects.length,2)
assert.equal(analyzeText('Projects: Weather Dashboard\nBuilt with Python\nCertifications\nExcel').projects.length,1)
assert.equal(analyzeText('Projects\n1. Weather App\nUsed Git.\n2. Forecast Tool\nUsed Python.').projects.length,2)
const base={role:role.name,level:'Beginner',weeks:6,hours:2,detected:result.skills.length,skills:result.skills};
const p=analyze(input.parse({...base,projects:result.projects}))
assert.equal(p.score,50)
assert.equal(p.score,analyze(input.parse(base)).score);
assert.deepEqual(p.projects,result.projects)
assert.ok(!JSON.stringify(p.projects).includes('Built with'))
console.log("Project extraction, role switches, duplicate removal, manual review, persistence and original coverage passed")
