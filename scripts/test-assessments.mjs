import {build} from "esbuild";
import assert from "node:assert/strict";
import bank from "../app/questions.json" with {type:"json"};
import data from "../app/data.json" with {type:"json"};
const module=await build({entryPoints:["app/assessment.ts"],bundle:true,format:"esm",write:false,platform:"node"});
const {makeTest,gradeTest}=await import("data:text/javascript;base64,"+Buffer.from(module.outputFiles[0].contents).toString("base64"));
const allSkills=new Set(data.roles.flatMap(r=>r.skills));
assert.equal(Object.keys(bank).length,allSkills.size);
for(const skill of allSkills){
  assert.equal(bank[skill].length,3)
  for(const row of bank[skill]){
    assert.equal(row.length,5)
    assert.ok(row.every(x=>x.trim()))
    assert.equal(new Set(row.slice(1,4)).size,3)
  }
}
let count=0
for(const role of data.roles){
  for(const focus of ["",...role.skills]){
    const test=makeTest(role.name,focus)
    assert.equal(test.questions.length,15)
    assert.equal(new Set(test.questions.map(q=>q.prompt)).size,15)
    assert.equal(new Set(test.questions.map(q=>q.skill)).size,10)
    const right=test.questions.map((q,i)=>{
      const row=bank[q.skill][Math.floor(i/5)]
      assert.ok(role.skills.includes(q.skill))
      assert.equal(row[0],q.prompt)
      assert.deepEqual(Object.keys(q).sort(),["choices","prompt","skill"])
      assert.deepEqual(q.choices.slice().sort(),row.slice(1,4).sort())
      return q.choices.indexOf(row[1])
    })
    for(let l=0;l<3;l++){
      const block=test.questions.slice(l*5,l*5+5)
      assert.equal(new Set(block.map(q=>q.skill)).size,5)
      if(focus)assert.ok(block.some(q=>q.skill===focus))
    }
    for(let n=0;n<=15;n++){
      const result=gradeTest(test,right.map((v,i)=>i<n?v:(v+1)%3))
      assert.equal(result.correct,n)
      assert.equal(result.score,Math.round(100*n/15))
      assert.deepEqual(result.levels,[0,5,10].map(x=>Math.max(0,Math.min(5,n-x))))
    }
    for(const bad of [null,[],[...right,0],right.slice(1),Array(15).fill(-1),Array(15).fill("1"),Array(15).fill(3)])assert.equal(gradeTest(test,bad),null)
    count++
  }
  assert.equal(makeTest(role.name,"unknown"),null)
}
console.log(count,"career and focus combinations passed, with 16 scores each")
