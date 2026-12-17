const calc=require('../assets/thermal-engine.js'),assert=require('node:assert/strict')
const p={si:.13,se:.04,target:.2,inside:20,outside:0,rh:50,layers:[{d:100,value:.04}]}
const r=calc(p)
assert.equal(r.R,2.67)
assert.ok(Math.abs(r.dew-9.25)<.05)
assert.ok(Math.abs(r.temperatures.at(-1)-20*.04/r.R)<1e-10)
assert.equal(calc({...p,rh:101}).u,undefined)
assert.equal(calc({...p,layers:[{d:10,value:0}]}).u,undefined)
assert.equal(calc({...p,layers:[{d:1,value:2.5,fixed:true}]}).u,r.u)
