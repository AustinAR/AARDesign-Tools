const test=require('node:test')
const assert=require('node:assert/strict')
const {embodiedCarbon:calc}=require('../assets/thermal-engine.js')
const wall={netArea:20,layers:[
 {k:8,d:12.5,carbon:{unit:'area',depth:12.5,factor:1.16,source:'Board'}},
 {k:1,d:100,frame:15,carbon:{unit:'kg',density:40,factor:2,source:'example'},woodCarbon:{unit:'volume',factor:-20,source:'example'}},
 {k:5,d:50}]}
test('per-area, mass, volume, framing share, air and net wall area',()=>{
 const r=calc(wall)
 assert.equal(r.rows.length,3)
 assert.ok(Math.abs(r.total-(1.16+6.8-.3)*20)<1e-9)
})
test('missing source, missing timber and stale board depth prevent totals',()=>{
 for(const change of [l=>l[0].d=15,l=>delete l[1].woodCarbon,l=>l[1].carbon.source='',l=>l[1].carbon.density=null,l=>l[1].frame=110]){
  const p=structuredClone(wall);change(p.layers)
  assert.equal(calc(p).total,null);assert.equal(calc(p).intensity,null)
 }
})
test('ancillaries, explicit zero and empty net area',()=>{
 const p={...wall,netArea:null,extrasEnabled:true}
 assert.equal(calc(p).intensity,null)
 p.extras={unit:'area',factor:0,depth:1,source:'included'}
 assert.equal(calc(p).intensity,calc(wall).intensity)
 assert.equal(calc(p).total,null)
})
