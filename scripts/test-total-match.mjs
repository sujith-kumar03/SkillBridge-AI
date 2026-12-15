import {totalMatch} from "../app/total-match.ts";
import assert from "node:assert/strict";
assert.equal(totalMatch(90,80),85);
assert.equal(totalMatch(90,73),81.5);
assert.equal(totalMatch(90,0),45);
assert.equal(totalMatch(90),null);
assert.equal(totalMatch(90,null),null);
for(let r=0;r<=100;r+=10){
  for(let c=0;c<=15;c++){
    const t=Math.round(100*c/15);
    const total=totalMatch(r,t);
    assert.equal(total*2,r+t);
    assert.ok(total>=0&&total<=100);
  }
}
console.log("All total match checks passed");
