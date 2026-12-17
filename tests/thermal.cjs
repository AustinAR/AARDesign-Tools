const calc=require('../assets/thermal-engine.js'),assert=require('node:assert/strict')
const p={si:.13,se:.04,target:.2,inside:20,outside:0,rh:50,layers:[{d:100,value:.04}]}
const r=calc(p)
assert.equal(r.R,2.67)
assert.ok(Math.abs(r.dew-9.25)<.05)
assert.ok(Math.abs(r.temperatures.at(-1)-20*.04/r.R)<1e-10)
assert.equal(calc({...p,rh:101}).u,undefined)
assert.equal(calc({...p,layers:[{d:10,value:0}]}).u,undefined)
assert.equal(calc({...p,layers:[{d:1,value:2.5,fixed:true}]}).u,r.u)
// SEAI NEAP Guidance v1, example 1, before air gap correction.
const example={...p,layers:[{d:13,value:.25},{d:150,value:.04,frame:15,timber:.13},{d:12,value:.13},{fixed:true,d:50,value:.18},{d:102,value:.77}]}
const v=calc(example)
assert.equal(v.upper.toFixed(3),'3.591')
assert.equal(v.lower.toFixed(3),'3.431')
assert.equal((v.u+.0073).toFixed(3),'0.292')
assert.ok(v.timberFace<v.temperatures[0])
const depth=calc.requiredDepth(example,1)
assert.ok(depth>150)
example.layers[1].d=depth
assert.ok(calc(example).u<=example.target)
example.layers[1].d--
assert.ok(calc(example).u>example.target)
example.layers[1].frame=100
assert.equal(calc(example).u,undefined)
