const test = require('node:test')
const assert = require('node:assert/strict')
const calculate = require('../assets/thermal-engine.js')

// SEAI NEAP Guidance Document v1, Example 1, pp. 42–43
// https://www.seai.ie/sites/default/files/ber/support-for-ber-assessors/neap/NEAP-Guidance-Document.pdf#page=42
const wall = {
  inside:20, outside:0, rh:55, si:0.13, se:0.04, target:0.18,
  layers:[
    {d:13,value:0.25}, {d:150,value:0.04,frame:15,timber:0.13},
    {d:12,value:0.13}, {d:50,value:0.18,fixed:true}, {d:102,value:0.77}
  ]
}
test('SEAI timber wall, separating the published air-gap correction',()=>{
  const r=calculate(wall)
  assert.equal(r.thickness,327)
  assert.equal(r.upper.toFixed(3),'3.591')
  assert.equal(r.lower.toFixed(3),'3.431')
  assert.equal(r.u.toFixed(3),'0.285')
  assert.equal((r.u+0.0073).toFixed(3),'0.292')
})
test('timber path gives the colder internal face under winter conditions',()=>{
  const r=calculate(wall)
  assert.equal(r.timberFace.toFixed(2),'18.54')
  assert.equal(r.temperatures[0].toFixed(2),'19.41')
  assert.equal(r.dew.toFixed(2),'10.68')
  assert.equal(calculate({...wall,rh:0}).u,undefined)
})
test('whole-mm target is met and one millimetre less fails',()=>{
  const d=calculate.requiredDepth(wall,1)
  const data=structuredClone(wall)
  data.layers[1].d=d
  assert.ok(calculate(data).u<=wall.target)
  data.layers[1].d--
  assert.ok(calculate(data).u>wall.target)
})
