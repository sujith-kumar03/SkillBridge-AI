import assert from 'node:assert/strict'
import {rankCareers, topMatches} from '../app/career-fit.ts'
import data from '../app/data.json' with {type:'json'}
const best = skills => topMatches(rankCareers(data.roles,skills))
for(const role of data.roles) {
  const matches = best(role.skills)
  assert.equal(matches.length,1)
  assert.equal(matches[0].name,role.name)
  assert.equal(matches[0].value,100)
}
assert.deepEqual(best([]),[])
assert.deepEqual(best(['Unlisted']),[])
assert.deepEqual(best(['Python','Python']),best(['Python']))
assert.ok(best(['Python']).length>1)
assert.equal(best(['Excel','Power BI','DAX','SQL','Data Visualization'])[0].name,'Data Analyst')
const custom = [{name:'A',skills:['X','Y','Z']},{name:'B',skills:['X']}]
assert.equal(topMatches(rankCareers(custom,['X']))[0].name,'B')
console.log('Passed all role profiles, ties, no matches, duplicates, partial and unequal skill lists')
