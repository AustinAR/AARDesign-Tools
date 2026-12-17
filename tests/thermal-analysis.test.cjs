const test=require('node:test')
const assert=require('node:assert/strict')
const calc=require('../assets/thermal-engine.js')
const {diffusion,diffusionRates,moistureYear,saturationPa,dwellingLimit}=calc
const close=(x,y,eps=1e-8)=>assert.ok(Math.abs(x-y)<eps,x+' differs from '+y)
const wall={si:.13,se:.04,inside:20,outside:0,rh:60,externalRH:80,target:.23,
  layers:[{d:120,value:.04,vapourMode:'mu',vapour:1},{d:12,value:.13,vapour:2}]}
test('point correction in W/m²K and target sizing use the same U',()=>{
 const fixed={...wall,fixings:true,chi:.002,density:5}
 close(calc(fixed).u-calc(wall).u,.01)
 assert.ok(calc.requiredDepth(fixed,0)>calc.requiredDepth(wall,0))
 assert.deepEqual(calc(fixed).temperatures,calc(wall).temperatures)
 assert.equal(calc({...fixed,chi:null}).u,undefined)
 assert.equal(calc({...fixed,density:-1}).u,undefined)
})
test('England AD L1 tables 4.1 and 4.2 omit partitions',()=>{
 assert.deepEqual([0,1,2,3,4].map(i=>dwellingLimit(i,'new')),[.26,.16,.16,.18,null])
 assert.deepEqual([0,1,2,3,4].map(i=>dwellingLimit(i,'addition')),[.18,.15,.15,.18,null])
 assert.equal(dwellingLimit(0,''),null)
})
test('saturation over water and ice, sd conversion and dry interpolation',()=>{
 close(saturationPa(0),610.5)
 close(saturationPa(20),2337,2)
 close(saturationPa(-10),259.5,1)
 const v=diffusion(wall)
 close(v.x[1],.12)
 close(v.x[2],2.12)
 close(v.dry[1],(v.pi*2+v.pe*.12)/2.12)
 assert.ok(v.excess[1]>0)
 assert.ok(diffusion({...wall,externalRH:null}).error)
 assert.ok(diffusion({...wall,layers:[wall.layers[0],{d:10,value:.5}]}).error)
})
test('single condensing interface agrees with direct in minus out flux',()=>{
 const v=diffusion(wall),rates=diffusionRates(v,[0,0,0])
 close(rates[1],2e-10*((v.pi-v.sat[1])/.12-(v.sat[1]-v.pe)/2),1e-15)
})
test('multiple wet planes, inactive nodes and evaporation',()=>{
 const v={x:[0,1,2,3,4],sat:[2000,1100,1500,550,800],pi:1800,pe:500}
 const dry=diffusionRates(v,[0,0,0,0,0])
 close(dry[1],425*2e-10,1e-16)
 close(dry[2],0)
 close(dry[3],225*2e-10,1e-16)
 assert.ok(diffusionRates(v,[0,0,.1,0,0])[2]<0)
})
test('seasonal balance conserves water and cannot evaporate more than deposited',()=>{
 const months=Array.from({length:12},(_,i)=>i===10?[20,60,0,80]:[20,35,20,35])
 const year=moistureYear({...wall,months})
 assert.equal(year.first,10)
 assert.ok(year.peak>0)
 assert.equal(year.residual,0)
 close(year.rows.reduce((a,r)=>a+r.added-r.lost,0),0)
 const winter=moistureYear({...wall,months:months.map(()=>months[10])})
 assert.ok(winter.continuous)
 const flux=diffusionRates(diffusion(wall),[0,0,0])[1]
 close(winter.residual,flux*365*86400)
 assert.ok(moistureYear({...wall,months:months.slice(1)}).error)
 assert.equal(moistureYear({...wall,months:months.map(()=>months[0])}).peak,0)
})
test('timber requires separate diffusion data and steel has no generic U',()=>{
 const p=structuredClone(wall)
 Object.assign(p.layers[0],{frame:15,timber:.13})
 assert.ok(diffusion(p,true).error)
 p.layers[0].woodMu=50
 close(diffusion(p,true).sd[0],6)
 close(diffusion(p,true).t[0],calc(p).timberFace)
 p.layers[0].k=13
 assert.equal(calc(p).u,undefined)
})
test('Glaser point flux agrees with a single plane hand balance',()=>{
 const v=calc.glaserPoint({...wall,rh:55,externalRH:85,layers:[
  {d:12.5,value:.19,vapour:.125},{d:100,value:.034,vapour:.1},{d:12,value:.13,vapour:.96}]})
 const j=v.depth.indexOf(112.5)
 assert.equal(v.daily.filter(Boolean).length,1)
 close(v.pressure[j],v.sat[j])
 close(v.total,.01728*((v.pi-v.sat[j])/.225-(v.sat[j]-v.pe)/.96))
 close(v.total,46.679,.0005)
})
test('Glaser subdivisions detect internal planes and conserve flux in either direction',()=>{
 const p={...wall,rh:95,externalRH:95,layers:[{d:100,value:.04,vapour:1},{d:1,value:.2,vapour:.01}]}
 const v=calc.glaserPoint(p)
 assert.ok(v.daily.some((r,i)=>r>0&&v.position[i]==='Within 1'))
 assert.ok(v.pressure.slice(1,-1).every((r,i)=>r<=v.sat[i+1]+1e-8))
 const reverse=calc.glaserPoint({...p,si:p.se,se:p.si,inside:0,outside:20,layers:p.layers.slice().reverse()})
 close(reverse.total,v.total)
 const dry=calc.glaserPoint({...p,outside:20,rh:40})
 close(dry.total,0)
 dry.pressure.forEach((r,i)=>close(r,dry.dry[i]))
 assert.ok(calc.glaserPoint({...wall,externalRH:null}).error)
})
