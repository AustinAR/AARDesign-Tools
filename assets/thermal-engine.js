function envelopeResult(p){
  if(p.layers.some(l=>l.k===13))return {steel:true}
  const valid=x=>Number.isFinite(x)&&x>0
  const rs=p.layers.map(l=>l.fixed?l.value:l.d/1000/l.value)
  const thickness=p.layers.reduce((s,l)=>s+l.d,0)
  if(!p.layers.length||!p.layers.every(l=>valid(l.d)&&valid(l.value))||
    ![...rs,p.si,p.se,p.target].every(valid)||![p.inside,p.outside,p.rh].every(Number.isFinite)||
    p.rh<=0||p.rh>100||Math.abs(p.inside)>60||Math.abs(p.outside)>60)return {}
  if(p.fixings&&(!valid(p.chi)||!valid(p.density)))return {invalidFixings:true}
  const correction=p.fixings?p.chi*p.density:0
  if(!Number.isFinite(correction))return {invalidFixings:true}
  const plain=p.si+p.se+rs.reduce((a,b)=>a+b,0)
  // One full-depth timber path. Keep the temperature profile on the clear path.
  const bridged=p.layers.filter(l=>l.frame!==undefined)
  let upper=plain,lower=plain,timberFace=null
  if(bridged.length){
    const l=bridged[0],i=p.layers.indexOf(l),f=l.frame/100
    if(bridged.length!==1||l.fixed||!valid(l.frame)||f>=1||!valid(l.timber))return {}
    const common=plain-rs[i],wood=l.d/1000/l.timber
    upper=1/((1-f)/plain+f/(common+wood))
    lower=common+1/((1-f)/rs[i]+f/wood)
    timberFace=p.inside-p.si*(p.inside-p.outside)/(common+wood)
    if(upper/lower>1.5)return {outsideScope:true}
  }
  const R=(upper+lower)/2
  const flow=(p.inside-p.outside)/plain
  const temperatures=[p.inside-flow*p.si]
  for(const r of rs)temperatures.push(temperatures.at(-1)-flow*r)
  const g=Math.log(p.rh/100)+17.62*p.inside/(243.12+p.inside)
  const dew=243.12*g/(17.62-g)
  return {rs,R,upper,lower,plain,timberFace,baseU:1/R,correction,u:1/R+correction,thickness,temperatures,dew}
}
if(typeof module!=='undefined')module.exports=envelopeResult

function requiredDepth(p,i){
  const layer=p.layers[i]
  if(layer.fixed||!envelopeResult(p).u)return null
  function meets(d){
    const layers=p.layers.map((l,j)=>i===j?{...l,d}:l)
    return envelopeResult({...p,layers}).u<=p.target
  }
  // Stop at a project-scale search limit. Unsupported candidates never pass.
  if(!meets(1000))return null
  let low=1,high=1000
  while(low<high){
    const mid=Math.floor((low+high)/2)
    if(meets(mid))high=mid
    else low=mid+1
  }
  return low
}
if(typeof module!=='undefined')module.exports.requiredDepth=requiredDepth


// Diffusion-only interface model. Coordinates run from inside to outside.
// Pa, m equivalent air thickness, kg/m². Positive flux adds stored water.
function saturationPa(t){
  return 610.5*Math.exp(t>=0?17.269*t/(237.3+t):21.875*t/(265.5+t))
}
function diffusion(p,wood=false){
  if(!envelopeResult(p).u)return {error:'Complete the thermal inputs first.'}
  if(p.layers.length<2)return {error:'Add another layer to check an internal interface.'}
  if(!(p.externalRH>0&&p.externalRH<=100))return {error:'Enter the relative humidity on the other side.'}
  const sd=p.layers.map(l=>wood&&l.frame!==undefined?l.woodMu*l.d/1000:
    l.vapourMode==='mu'?l.vapour*l.d/1000:l.vapour)
  const bad=sd.findIndex(v=>!Number.isFinite(v)||v<1e-6||v>1e6)
  if(bad>=0)return {error:'Layer '+(bad+1)+' needs '+(wood&&p.layers[bad].frame!==undefined?'a timber μ':'vapour data')+' giving sd between 0.000001 and 1,000,000 m.'}
  const layers=wood?p.layers.map(l=>l.frame===undefined?l:{...l,frame:undefined,value:l.timber}):p.layers
  const t=envelopeResult({...p,layers}).temperatures
  const x=[0]
  sd.forEach(v=>x.push(x.at(-1)+v))
  const sat=t.map(saturationPa)
  const pi=saturationPa(p.inside)*p.rh/100,pe=saturationPa(p.outside)*p.externalRH/100
  const dry=x.map(v=>pi+(pe-pi)*v/x.at(-1))
  const excess=dry.map((v,i)=>v-sat[i])
  return {x,t,sat,dry,excess,sd,pi,pe}
}

// Slopes of the pressure profile must increase at condensing planes.
// Build a lower convex envelope between consecutive wet interfaces.
// Existing water pins local pressure at saturation until it dries.
function diffusionRates(profile,water){
  const {x,sat,pi,pe}=profile,n=x.length-1
  const y=[pi,...sat.slice(1,-1),pe]
  const slope=(a,b)=>(y[b]-y[a])/(x[b]-x[a])
  const nodes=[0]
  let start=0
  for(let i=1;i<=n;i++){
    while(nodes.length>start+1&&slope(nodes.at(-2),nodes.at(-1))>=slope(nodes.at(-1),i))nodes.pop()
    nodes.push(i)
    if(water[i]>0)start=nodes.length-1
  }
  const rates=x.map(()=>0)
  for(let i=1;i<nodes.length-1;i++){
    const j=nodes[i]
    rates[j]=2e-10*(slope(j,nodes[i+1])-slope(nodes[i-1],j))
  }
  return rates
}
function moistureYear(p,wood=false){
  if(p.months?.length!==12)return {error:'Enter twelve monthly conditions.'}
  const profiles=p.months.map(([inside,rh,outside,externalRH])=>diffusion({...p,inside,rh,outside,externalRH},wood))
  const invalid=profiles.findIndex(v=>v.error)
  if(invalid>=0)return {error:'Month '+(invalid+1)+' · '+profiles[invalid].error}
  const dry=profiles.map(v=>v.excess.slice(1,-1).every(e=>e<=0))
  let first=dry.findIndex((v,i)=>!v&&dry[(i+11)%12])
  if(first<0)first=0
  const water=profiles[0].x.map(()=>0),rows=[]
  let peak=0
  for(let j=0;j<12;j++){
    const i=(first+j)%12,profile=profiles[i]
    let seconds=[31,28,31,30,31,30,31,31,30,31,30,31][i]*86400
    let added=0,lost=0
    // Re-solve when a previously wet plane dries partway through a month.
    for(let step=0;seconds>1e-6&&step<=water.length;step++){
      const rates=diffusionRates(profile,water)
      let dt=seconds
      rates.forEach((rate,k)=>{if(rate<0&&water[k]>0)dt=Math.min(dt,-water[k]/rate)})
      rates.forEach((rate,k)=>{
        const after=water[k]+rate*dt
        const next=after<1e-12?0:after
        added+=Math.max(0,next-water[k])
        lost+=Math.max(0,water[k]-next)
        water[k]=next
      })
      peak=Math.max(peak,water.reduce((a,b)=>a+b,0))
      seconds-=dt
    }
    if(seconds>1e-6)return {error:'Monthly balance did not converge.'}
    rows.push({i,added,lost,total:water.reduce((a,b)=>a+b,0),water:[...water],
      surface:profile.excess[0]>=0||profile.excess.at(-1)>=0})
  }
  return {rows,first,peak,residual:rows.at(-1).total,continuous:!dry.some(Boolean)}
}
function dwellingLimit(type,context){
  const table=context==='new'?[.26,.16,.16,.18]:context==='addition'?[.18,.15,.15,.18]:[]
  return table[type]??null
}
if(typeof module!=='undefined')Object.assign(module.exports,{saturationPa,diffusion,diffusionRates,moistureYear,dwellingLimit})

// Product-stage GWP-total per square metre of the assembly.
function embodiedCarbon(p){
 const rows=[]
 function add(label,c,d,share){
  let issue='',qty=null
  if(!(d>0&&share>0&&share<=1))issue='Check geometry'
  else if(!Number.isFinite(c?.factor))issue='Missing factor'
  else if(!c.source?.trim())issue='Add source'
  else if(c.unit==='kg'&&!(c.density>0))issue='Add density'
  else if(c.unit==='area'&&c.depth!==d)issue='Recheck depth'
  else if(c.unit==='kg')qty=share*d/1000*c.density
  else if(c.unit==='volume')qty=share*d/1000
  else if(c.unit==='area')qty=share
  else issue='Check unit'
  const result=qty===null?null:qty*c.factor
  if(!issue&&!Number.isFinite(result))issue='Check input'
  rows.push({label,c,qty,share,issue,result:issue?null:result})
 }
 p.layers.forEach((l,i)=>{
  const framed=l.frame!==undefined,f=framed?l.frame/100:0
  if(l.k!==5)add((i+1)+'. '+l.name,l.carbon,l.d,1-f)
  if(framed)add((i+1)+'. Timber',l.woodCarbon,l.d,f)
 })
 if(p.extrasEnabled)add('Ancillaries',p.extras,1,1)
 const known=rows.filter(r=>r.result!==null)
 const subtotal=known.reduce((sum,r)=>sum+r.result,0)
 const complete=known.length>0&&known.length===rows.length&&Number.isFinite(subtotal)
 const intensity=complete?subtotal:null
 const total=complete&&p.netArea>0&&Number.isFinite(p.netArea*subtotal)?p.netArea*subtotal:null
 return {rows,count:known.length,subtotal,intensity,total}
}
if(typeof module!=='undefined')module.exports.embodiedCarbon=embodiedCarbon

// Dry-start point check. Subdivide the thermal profile without changing monthly storage.
function glaserPoint(p,wood=false){
 const base=diffusion(p,wood)
 if(base.error)return base
 const {pi,pe}=base,x=[0],t=[base.t[0]],depth=[0],position=['Inside face']
 for(const [i,l] of p.layers.entries()){
  const r=l.fixed?l.value:l.d/1000/(wood&&l.frame!==undefined?l.timber:l.value)
  const count=Math.max(1,Math.ceil(r/.25)),start=depth.at(-1)
  if(!Number.isFinite(count)||count+x.length>4096)return {error:'Check layer resistance. Too many Glaser subdivisions.'}
  for(let j=1;j<=count;j++){
   const f=j/count,next=j===count?base.x[i+1]:base.x[i]+base.sd[i]*f
   if(!(next>x.at(-1)))return {error:'Check the range of sd values.'}
   x.push(next)
   t.push(base.t[i]+(base.t[i+1]-base.t[i])*f)
   depth.push(start+l.d*f)
   position.push((j===count?'After ':'Within ')+(i+1))
  }
 }
 position[position.length-1]='Other face'
 const sat=t.map(saturationPa),dry=x.map(s=>pi+(pe-pi)*s/x.at(-1))
 const daily=diffusionRates({x,sat,pi,pe},[]).map(r=>r*86400*1000)
 // Reconstruct the constrained line between active condensation planes.
 const pressure=[pi]
 let a=0
 for(let b=1;b<x.length;b++){
  if(!daily[b]&&b<x.length-1)continue
  const end=b===x.length-1?pe:sat[b]
  for(let i=a+1;i<b;i++)pressure.push(pressure[a]+(end-pressure[a])*(x[i]-x[a])/(x[b]-x[a]))
  pressure.push(end)
  a=b
 }
 return {x,t,depth,position,pi,pe,sat,dry,pressure,daily,total:daily.reduce((a,b)=>a+b,0)}
}
if(typeof module!=='undefined')module.exports.glaserPoint=glaserPoint
