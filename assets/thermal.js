(()=>{
'use strict'
const $=id=>document.getElementById(id),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const library=[
 ['Plasterboard',13,.25,'#dfdbcd'],['Mineral wool',150,.04,'#ecc16b'],['Plywood',12,.13,'#c58e57'],['Facing brick',102,.77,'#bd7056'],['Timber',47,.13,'#e2b980'],['Air space',50,.18,'#c2e0ea'],['Custom',20,null,'#a3b9b6'],['Vapour control layer',.25,null,'#418889']]
function layer(k){const [name,d,value]=library[k];return {k,name,d,value,fixed:k===5||k===7}}
const types=['Wall','Pitched roof','Flat roof','Exposed floor','Partition']
const presets=['Brick & wool','Roof lining','Flat roof lining','Exposed floor','Internal partition']
function make(type){
 const ids=[[0,1,5,3],[0,1,2],[0,1,2],[2,1,2],[0,1,0]][type]
 return {name:presets[type],type,layers:ids.map(layer),si:type===1||type===2?.10:type===3?null:.13,se:type===4?.13:.04,target:.18,inside:20,outside:type===4?15:0,rh:55,source:'',rw:null,signature:''}
}
let projects=[make(0),make(0)],active=0,idx=1,mode='3D',angle=34,tilt=24,gap=25,compare=false
projects[1].layers[1].d=200
const current=()=>projects[active],sig=p=>JSON.stringify([p.type,p.layers])
const btn=(name,id,on=false)=>`<button data-action="${id}" aria-pressed="${on}">${name}</button>`
const field=(label,key,obj,kind='number')=>`<label>${label}<input type="${kind}" step="any" data-key="${key}" value="${esc(obj[key]??'')}"></label>`
const fields=(o,arr)=>'<div class="fields">'+arr.map(a=>field(a[0],a[1],o,a[2])).join('')+'</div>'
$('preset').innerHTML='<option value="">Load preset…</option>'+presets.map((s,i)=>`<option value="${i}">${types[i]} · ${s}</option>`).join('')
$('preset').onchange=e=>{
 if(e.target.value!==''&&confirm('Replace this option with the example build-up?')){projects[active]=make(+e.target.value);idx=0}
 e.target.value='';render()
}
function render(){
 const p=current(),l=p.layers[idx]
 $('tabs').innerHTML=btn('Option A','A',!active)+btn('Option B','B',!!active)+btn('Copy to '+(active?'A':'B'),'copy')
 $('settings').innerHTML=fields(p,[['Reference','name','text'],['Target W/m²K','target']])
 $('order').textContent=types[p.type]+' · Inside → '+(p.type===4?'adjacent room':'outside')
 $('editor').innerHTML=`<div class="bar"><strong>Layer ${idx+1}</strong><div>${btn('↑ Up','up')}${btn('↓ Down','down')}${btn('Duplicate','dup')}${btn('Remove','remove')}</div></div>
 <div class="fields"><label>Material<select id="material">${library.map(([n],i)=>`<option value="${i}" ${i===l.k?'selected':''}>${n}</option>`).join('')}</select></label>
 ${field('Label','name',l,'text')}</div>
 <div class="fields">${field('Depth mm','d',l)}<label>Property<select id="property"><option>λ · W/mK</option><option ${l.fixed?'selected':''}>R · m²K/W</option></select></label>${field(l.fixed?'Resistance':'Conductivity','value',l)}</div>
 <small id="origin"></small>
 ${l.frame!==undefined?fields(l,[['Timber area %','frame'],['Timber λ W/mK','timber']])+btn('Remove framing','unframe'):!l.fixed&&!p.layers.some(v=>v.frame!==undefined)?btn('Add timber bridging','frame'):''}<p id="solve"></p>`
 $('material').onchange=e=>{p.layers[idx]=layer(+e.target.value);render()}
 $('property').onchange=e=>{l.fixed=!!e.target.selectedIndex;delete l.frame;delete l.timber;l.value=null;render()}
 $('climate').innerHTML=fields(p,[['Inside °C','inside'],['Other side °C','outside'],['Inside RH %','rh'],['Rsi m²K/W','si'],['Rse m²K/W','se']])
 $('sound').innerHTML=fields(p,[['System ID / source','source','text'],['Rw dB','rw']])+btn('Record for this build-up','record')+'<p id="evidence"></p>'
 controls();update()
}
const advanced=document.createElement('details')
advanced.innerHTML='<summary>Advanced view controls</summary>'
$('controls').before(advanced)
advanced.append($('controls'))
$('drawing').insertAdjacentHTML('afterend','<div id="model-key"></div>')
$('modes').previousElementSibling.textContent='3D build-up'
function controls(){
 $('modes').innerHTML=btn('Temperature','Temperature',mode==='Temperature')
 $('controls').innerHTML=[['Orbit',angle,-180,180],['Elevation',tilt,-60,60],...(mode==='3D'?[['Layer gap',gap,0,100]]:[])].map(([s,v,a,b])=>`<label>${s}<input aria-label="${s}" type="range" min="${a}" max="${b}" value="${v}"></label>`).join('')+btn('Reset view','reset')
}
function rating(p){return !p.source.trim()||!(p.rw>0)?'Rw unrecorded':p.signature===sig(p)?'Referenced Rw '+p.rw+' dB · '+esc(p.source):'Rw requires recheck'}
// Reuse the one-dimensional engine for the separate path through solid timber.
function timberPath(p){
 return envelopeResult({...p,layers:p.layers.map(l=>l.frame===undefined?l:
   {...l,frame:undefined,value:l.timber})})
}
function schedule(p,r){
 if(!r.u)return '<p>Complete the build-up and conditions to see the calculation.</p>'
 const wood=r.timberFace===null?null:timberPath(p)
 const face=Math.min(r.temperatures[0],r.timberFace??Infinity)
 const margin=face-r.dew
 const temp=t=>t.toFixed(1)
 const row=(name,d,property,res,i)=>`<tr><th scope="row">${name}</th><td>${d}</td><td>${property}</td><td>${res.toFixed(3)}</td><td>${temp(r.temperatures[i])}</td>${wood?'<td>'+temp(wood.temperatures[i])+'</td>':''}</tr>`
 return `<p>${types[p.type]} · ${p.inside} °C at ${p.rh}% RH inside · ${p.outside} °C ${p.type===4?'in adjacent room':'outside'}</p>
 <div class="sheet" tabindex="0" role="region" aria-label="Layer calculations"><table>
 <thead><tr><th scope="col">Inside first</th><th>mm</th><th>λ</th><th>R</th><th>Clear °C</th>${wood?'<th>Timber °C</th>':''}</tr></thead>
 <tbody>${row('Inside face','—','—',p.si,0)}
 ${p.layers.map((l,i)=>row((i+1)+'. '+esc(l.name),l.d,l.fixed?'Fixed R':l.value,r.rs[i],i+1)).join('')}
 </tbody></table></div>
 <p>Temperatures at the far face of each layer. λ in W/mK and clear path R in m²K/W. Far surface resistance ${p.se} m²K/W.</p>
 ${wood?'<p>'+p.layers.map((l,i)=>l.frame===undefined?'':'Layer '+(i+1)+' · '+l.frame+'% timber at λ '+l.timber+' · timber layer R '+wood.rs[i].toFixed(3)).join('')+'. Upper and lower R limits '+r.upper.toFixed(3)+' and '+r.lower.toFixed(3)+'.</p>':''}
 <p><strong>Total R ${r.R.toFixed(3)} m²K/W · U ${r.u.toFixed(3)} W/m²K</strong><br>Design target ${p.target} W/m²K · ${r.u<=p.target?'Within':'Above'} target</p>
 <p>Room dew point ${temp(r.dew)} °C · ${wood?'Coldest modelled':'Internal'} face ${temp(face)} °C · ${Math.abs(margin)<.05?'within 0.05 °C of':temp(Math.abs(margin))+' °C '+(margin>0?'above':'below')} dew point. ${margin<=0?'<strong>Potential surface condensation.</strong>':''}</p>
 <small>Steady-state estimate. U = 1 / total R, using the mean of the resistance limits for framing. Surface check only. No corrections for insulation gaps or fixings. Moisture within layers, local junctions and air leakage are unassessed.</small>`
}
const breakdown=document.createElement('details')
breakdown.innerHTML='<summary>Layer temperatures &amp; calculation</summary><div id="schedule"></div>'
$('warnings').after(breakdown)
const report=document.createElement('div')
report.id='thermal-report'
report.hidden=true
$('te').append(report)
window.addEventListener('beforeprint',()=>{
 report.innerHTML=projects.map((p,i)=>{
 if(!compare&&i!==active)return ''
 const r=envelopeResult(p)
 return `<article><div class="report-head"><b>AARDesigns · Thermal Envelope</b><span>Preliminary design · Option ${i?'B':'A'}</span></div>
 <h2>${esc(p.name)||types[p.type]}</h2>
 ${p.layers.every(l=>l.d>0)?`<div class="print-pair"><figure>${model(p,'axon'+i)}<figcaption>Exploded 3D · illustrative</figcaption></figure><figure>${section(p,'detail'+i)}<figcaption>Assembled section · mm · NTS</figcaption></figure></div>`:''}${schedule(p,r)}<p>${rating(p)}</p>
 ${warnings(p,r).map(n=>'<p>'+n+'</p>').join('')}
 <p><strong>Preliminary estimates only.</strong> Verify material data and build-up with manufacturers. No formal condensation or compliance assessment.</p></article>`
 }).join('')
})

function update(){
 const p=current(),r=envelopeResult(p),l=p.layers[idx],a=layer(l.k)
 for(const [key,off] of Object.entries({up:idx===0,down:idx===p.layers.length-1,remove:p.layers.length===1,dup:p.layers.length===50}))$('editor').querySelector('[data-action="'+key+'"]').disabled=off
 $('add').disabled=p.layers.length===50
 $('origin').textContent=l.value===null?'Enter a documented property.':l.k>=6||l.name!==a.name||l.value!==a.value||l.fixed!==a.fixed?'User-defined property':l.k===5?'Example R for a 50 mm unventilated wall cavity only.':'Indicative · SEAI NEAP example 1'
 $('layers').innerHTML=p.layers.map((b,i)=>`<button class="layer" aria-pressed="${idx===i}" data-action="layer${i}"><i style="background:${library[b.k][3]}"></i><span>${i+1} · ${esc(b.name)}${b.frame!==undefined?' · framed':''}</span><span>${b.d??'—'} mm</span><small>R ${r.rs?.[i].toFixed(3)??'—'}</small></button>`).join('')
 $('evidence').innerHTML=rating(p)
 const notes=warnings(p,r)
 $('warnings').innerHTML=notes.map(n=>'<p>'+n+'</p>').join('')
 const frame=p.layers.find(v=>v.frame!==undefined)
 $('metrics').innerHTML=r.u?[[r.u.toFixed(3),'W/m²K · '+(r.u<=p.target?'Within target':'Above target')],[+r.thickness.toFixed(2),'mm overall'],[Math.min(r.temperatures[0],r.timberFace??Infinity).toFixed(1)+'°',frame?'Coldest inside face °C':'Inside face °C'],[r.dew.toFixed(1)+'°','Room dew point °C']].map(([n,t])=>`<div><b>${n}</b><small>${t}</small></div>`).join(''):'Result unavailable'
 $('schedule').innerHTML=schedule(p,r)
 $('compare').textContent=compare?'Close comparison':'Compare options'
 $('te').querySelector('button[onclick]').textContent=compare?'Print / PDF · both options':'Print / PDF'
 const depth=requiredDepth(p,idx)
 $('solve').textContent=!r.u||l.fixed?'':depth===null?'No supported solution up to 1,000 mm.':'Target thickness for this layer · '+depth+' mm (whole mm, minimum 1).'
 $('compare').setAttribute('aria-pressed',compare)
 $('comparison').innerHTML=compare?projects.map((o,i)=>{
 const v=envelopeResult(o)
 return `<article><strong>${i?'B':'A'} · ${esc(o.name)}</strong>${model(o,i?'b':'a')}${v.u?`<b>${v.u.toFixed(3)} W/m²K · ${+v.thickness.toFixed(2)} mm</b><br>R ${v.R.toFixed(3)} · Target ${o.target}<br>${v.timberFace===null?"Inside":"Coldest internal"} face ${Math.min(v.temperatures[0],v.timberFace??Infinity).toFixed(1)} °C`:'Incomplete'}<br>${rating(o)}<br>${o.layers.map(b=>esc(b.name)+(b.frame!=null?' ('+b.frame+'% timber)':'')+' '+(b.d??'—')+' mm').join(' / ')}</article>`
 }).join(''):''
 paint()
}
function warnings(p,r){
 const notes=[]
 const frame=p.layers.find(v=>v.frame!==undefined)
 if(frame){
  notes.push('One repeating timber layer · '+(frame.frame??'—')+'% at λ '+(frame.timber??'—')+'. Check the fraction including additional framing. Temperature view shows the clear and timber paths.')
  if(r.u)notes.push('R upper '+r.upper.toFixed(3)+' · lower '+r.lower.toFixed(3)+' m²K/W. Clear U '+(1/r.plain).toFixed(3)+' W/m²K. Timber path inside face '+r.timberFace.toFixed(1)+' °C (1D estimate).')
  else notes.push(r.outsideScope?'Resistance limits too far apart for this estimate.':'Check one λ layer only, 0 < timber area < 100% and positive timber λ.')
 }
 if(!r.u)notes.push('Enter positive depths, properties, target and surface resistances. Use −60 to 60 °C and RH above 0 through 100%.')
 if(p.layers.some((b,i)=>b.k===7&&i>p.layers.findIndex(v=>v.k===1)&&p.layers.some(v=>v.k===1)))notes.push('Vapour control sits beyond insulation. Check the moisture strategy.')
 if(p.layers.some(b=>b.k===5&&(b.d!==50||p.type!==0)&&b.value===.18&&b.fixed))notes.push('Example cavity R retained outside its original conditions. Replace with a documented value before using this estimate.')
 if(p.layers.some(b=>b.k===5))notes.push('Confirm cavity orientation, resistance and ventilation. Ventilated cavities are unsupported.')
 if(!frame&&p.layers.some(b=>b.k===1))notes.push('Check studs, ties and joists for cold bridges. Insulation is treated as continuous.')
 if(p.type===1||p.type===2)notes.push('Roof sketch only. Check ventilation, water protection and vapour control.')
 if(r.u&&Math.min(r.temperatures[0],r.timberFace??Infinity)<=r.dew)notes.unshift('Potential internal surface condensation at these conditions.')
 return notes
}
function paint(){
 const p=current(),thermal=mode==='Temperature',r=thermal?envelopeResult(p):null
 const preview=$('drawing')
 preview.innerHTML=model(p,'main',thermal)
 let info='Drag to orbit · Select a layer to edit'
 if(thermal){
  info='Complete the inputs to see the temperature paths.'
  if(r.u){
   const row=(name,ts)=>`<div class="path-key"><b>${name}</b><span>${ts[idx].toFixed(1)} °C → ${ts[idx+1].toFixed(1)} °C</span></div>`
   info=`<strong>${idx+1} · ${esc(p.layers[idx].name)}</strong> · inside to ${p.type===4?'adjacent room':'outside'}
   ${row('Solid · clear path',r.temperatures)}${r.timberFace===null?'':row('Dashed · timber',timberPath(p).temperatures)}
   <div class="scale-key">${Math.min(p.inside,p.outside)} °C<i></i>${Math.max(p.inside,p.outside)} °C</div>
   <small>Labels show clear-path surfaces · Select a layer for its temperatures</small>`
  }
 }
 $('model-key').innerHTML=info
}

// Tiles are measured in millimetres in each face's local coordinate system.
// SVG transforms the hatch and its containing rectangle together.
const tiles=[
 [36,36,'M4 6h3m15 13h3M9 29h2M28 3h1'],
 [40,32,'M0 16C0 -2 16 -2 20 16S40 34 40 16M0 16C0 34 16 34 20 16S40 -2 40 16'],
 [48,18,'M0 1H48M0 9H48M6 1l8 8-8 8m24-16 8 8-8 8'],
 [225,150,'M0 0H225M0 75H225M0 150H225M112.5 0V75M0 75V150M225 75V150'],
 [78,96,'M8 0C27 46 -4 59 8 96M34 0Q55 50 34 96M32 28Q48 54 32 68Q19 52 32 28M61 0Q78 40 61 96'],
 [32,32,'M8 8h2M24 24h2'],[36,36,'M0 36L36 0'],[24,24,'M0 4H24M0 12H24']
]
function hatches(id,scale=1){
 // The cut end shows bed joints. The upper and lower bed faces show
 // perpendicular joints in the corresponding course of running bond.
 const brickFaces=[
  [225,75,'M0 0H225M0 75H225'],
  [225,225,'M0 112.5H225'],
  [225,225,'M0 0H225M0 225H225']
 ]
 return '<defs>'+tiles.concat(brickFaces).map(([w,h,path],k)=>{
  const brick=k===3||k>=8
  const stroke=brick?'#ebd9c4':'#243b4655'
  return `<pattern id="${id}-m${k}" patternUnits="userSpaceOnUse" width="${w}" height="${h}" patternTransform="scale(${scale})"><rect width="${w}" height="${h}" fill="${library[brick?3:k][3]}"/><path stroke="${stroke}" stroke-width="${brick?7:1.7}" fill="none" d="${path}"/></pattern>`
 }).join('')+'</defs>'
}
function model(p,id,thermal=false){
 const live=id==='main',flat=p.type>0&&p.type<4
 const ls=p.layers
 if(ls.some(l=>!(l.d>0)))return '<p>Enter a positive depth for every layer.</p>'
 const total=ls.reduce((sum,l)=>sum+l.d,0),size=Math.max(400,total*1.15)
 const spacing=thermal?0:live?gap:Math.min(34,220/ls.length)
 const a=(live?angle:32)*Math.PI/180,b=(live?tilt:26)*Math.PI/180
 const c=Math.cos(a),d=Math.sin(a),e=Math.cos(b),f=Math.sin(b)
 function project(u,w,z){
  const [x,y,h]=flat?[z,w,p.type===3?-u:u]:[u,w,z]
  return [x*c-y*d,(x*d+y*c)*f-h*e,(x*d+y*c)*e+h*f]
 }
 const faces=[],points=[],edges=[0]
 let x=0
 ls.forEach((l,i)=>{
  const height=size*(thermal?1:1-.52*i/ls.length)
  const lengths=[l.d,size,height]
  const corners=Array.from({length:8},(_,j)=>project(x+(j&1?l.d:0),j&2?size:0,j&4?height:0))
  points.push(...corners)
  // Each visible face starts at its physical origin. Local axes never
  // reverse when the camera passes an edge.
  ;[[1,2],[0,2],[0,1]].forEach(([u,v],k)=>{
   const base=corners[1<<k][2]>corners[0][2]?1<<k:0
   faces.push({i,k,base,height,o:corners[base],a:corners[base|(1<<u)],b:corners[base|(1<<v)],w:lengths[u],h:lengths[v]})
  })
  x+=l.d
  edges.push(x)
  x+=spacing
 })
 const range=k=>{const t=points.map(q=>q[k]);return [Math.min(...t),Math.max(...t)]}
 const [x0,x1]=range(0),[y0,y1]=range(1)
 const scale=Math.min(504/(x1-x0),332/(y1-y0))
 const screen=([u,v])=>[280+(u-(x0+x1)/2)*scale,190+(v-(y0+y1)/2)*scale]
 faces.sort((l,r)=>(l.i-r.i)*(flat?(p.type===3?-f:f):d*e))
 let s=hatches(id)+'<g opacity="'+(thermal ? .56 : 1)+'">'
 for(const {i,k,base,height,o,a,b,w,h} of faces){
  const axis=(q,n)=>[(q[0]-o[0])*scale/n,(q[1]-o[1])*scale/n]
  const [xx,xy]=axis(a,w),[yx,yy]=axis(b,h)
  if(Math.abs(xx*yy-xy*yx)<scale*scale*1e-6)continue
  const matrix=[xx,xy,yx,yy,...screen(o)].join(' ')
  const selected=live&&idx===i
  let tile=ls[i].k
  if(tile===3&&k===1)tile=8
  if(tile===3&&k===2)tile=base&&Math.floor((height-.001)/75)%2?10:9
  s+=`<g transform="matrix(${matrix})">
   <rect data-i="${i}" width="${w}" height="${h}" fill="url(#${id}-m${tile})"><title>${esc(ls[i].name)} · ${ls[i].d} mm</title></rect>
   <rect pointer-events="none" width="${w}" height="${h}" fill="${['#12384910','#12384942','#ffffff36'][k]}" stroke="${selected?'#007f80':'#213848'}" stroke-width="${selected?2.5:.85}" vector-effect="non-scaling-stroke"/>
  </g>`
 }
 s+='</g>'
 if(thermal){
  const r=envelopeResult(p)
  if(r.u){
   const cold=Math.min(p.inside,p.outside),span=Math.abs(p.inside-p.outside)
   function path(ts,offset,dashed){
    const coords=edges.map(u=>screen(project(u,size*.5,size*.5)))
    const [x,y]=coords[0],last=coords.at(-1),dx=last[0]-x,dy=last[1]-y,len=Math.hypot(dx,dy)
    if(len<36)return dashed?'':'<text x="280" y="365" font-size="18" text-anchor="middle" fill="currentColor">Rotate to see the path through the layers</text>'
    const pts=coords.map(([u,v])=>[u-offset*dy/len,v+offset*dx/len])
    const colour=t=>{
     const q=span?(t-cold)/span:.5
     const palette=[[34,94,184],[29,154,149],[221,78,38]]
     const j=q<.5?0:1
     const rgb=palette[j].map((v,i)=>Math.round(v+(palette[j+1][i]-v)*(2*q-j)))
     return 'rgb('+rgb.join(',')+')'
    }
    const key=id+(dashed?'-frame':'-clear')
    const line=pts.map(q=>q.join(',')).join(' ')
    const stops=ts.map((t,i)=>({u:edges[i],t}))
    for(let i=1;i<ts.length;i++){
     const mid=cold+span/2
     if((ts[i-1]-mid)*(ts[i]-mid)<0)stops.push({u:edges[i-1]+ls[i-1].d*(mid-ts[i-1])/(ts[i]-ts[i-1]),t:mid})
    }
    const labels=dashed?'':[0,pts.length-1].map(i=>{
     const [u,v]=pts[i],end=i===0?-1:1
     const label=i===0?'Inside':p.type===4?'Adjacent':'Outside'
     const tx=Math.max(66,Math.min(494,u+end*dx/len*74))
     const ty=Math.max(25,Math.min(355,v+end*dy/len*56))
     return `<path d="M${u} ${v} L${tx} ${ty}" stroke="#183545" stroke-width="1.5"/>
      <g transform="translate(${tx} ${ty})"><rect x="-55" y="-21" width="110" height="42" rx="7" fill="#163647"/>
      <text text-anchor="middle" fill="white" font-size="16" y="-4">${label}</text>
      <text text-anchor="middle" fill="white" font-weight="bold" font-size="18" y="15">${ts[i].toFixed(1)} °C</text></g>`
    }).join('')
    return `<g pointer-events="none">${labels}<defs><linearGradient id="${key}" gradientUnits="userSpaceOnUse" x1="${pts[0][0]}" y1="${pts[0][1]}" x2="${pts.at(-1)[0]}" y2="${pts.at(-1)[1]}">
    ${stops.sort((a,b)=>a.u-b.u).map(q=>`<stop offset="${q.u/total}" stop-color="${colour(q.t)}"/>`).join('')}</linearGradient></defs>
    <polyline points="${line}" fill="none" stroke="white" stroke-width="10"/>
    <polyline points="${line}" fill="none" stroke="url(#${key})" stroke-width="6" ${dashed?'stroke-dasharray="10 5"':''}/>
    ${pts.map(([u,v],i)=>`<circle cx="${u}" cy="${v}" r="${i===idx||i===idx+1?7:4}" fill="${colour(ts[i])}" stroke="white" stroke-width="2"/>`).join('')}</g>`
   }
   s+=path(r.temperatures,r.timberFace===null?0:-13,false)
   if(r.timberFace!==null)s+=path(timberPath(p).temperatures,13,true)
  }
 }
 return `<svg viewBox="0 0 560 380" role="img" aria-label="3D ${thermal?'temperature paths through':'cutaway of'} ${esc(p.name)}">${s}</svg>`
}
// The section is always assembled, independent of the preview camera.
function section(p,id){
 const horizontal=p.type>0&&p.type<4
 const total=p.layers.reduce((s,l)=>s+l.d,0),scale=(horizontal?268:424)/total
 const mark=(x,y,t)=>`<text x="${x}" y="${y}" fill="#173747" text-anchor="middle" font-size="19">${esc(t)}</text>`
 const other=p.type===4?'Adjacent':'Outside',floor=p.type===3
 let s=hatches(id,scale),x=0
 p.layers.forEach((l,i)=>{
  const w=l.d*scale
  const u=horizontal?122:68+x,v=horizontal?56+(floor?x:268-x-w):85
  s+=`<g transform="translate(${u} ${v})"><rect width="${horizontal?312:w}" height="${horizontal?w:210}" fill="url(#${id}-m${l.k===3?8:l.k})" stroke="#183545" stroke-width="1.3"/></g>`
  if(p.layers.length<=(horizontal?10:15)){
   const q=(i+.5)/p.layers.length
   const [a,b,c,d]=horizontal?[434,v+w/2,466,56+268*(floor?q:1-q)]:[u+w/2,85,68+424*q,49]
   s+=`<path stroke="#183545" stroke-width="1.6" fill="none" d="M${a} ${b}L${c} ${d}"/><circle cx="${c}" cy="${d}" r="13" fill="white" stroke="#183545"/>`+mark(c,d+6,i+1)
   // Retain the numbered key alone when dimensions would collide.
   if(String(l.d).length<=5&&(horizontal||p.layers.length<=6)){
    s+=horizontal?mark(515,d+6,l.d):mark(c,23,l.d)
   }
  }
  x+=w
 })
 const dim=+total.toFixed(3)+' mm'
 s+=horizontal?mark(278,36,floor?'Inside':other)+mark(278,356,floor?other:'Inside')+
 `<path d="M112 56H58m14 0v268m-14 0h54M65 63l14-14M65 331l14-14" fill="none" stroke="#183545" stroke-width="2"/><g transform="translate(58 190) rotate(-90)">${mark(0,0,dim)}</g>`:
 mark(68,322,'Inside')+mark(492,322,other)+mark(280,334,dim)+
 '<path d="M68 329v30m0-15h424m0-15v30M61 351l14-14M485 351l14-14" fill="none" stroke="#183545" stroke-width="2"/>'
 return `<svg viewBox="0 0 560 380" role="img" aria-label="Assembled section">${s}</svg>`
}
$('te').oninput=e=>{
 const t=e.target,k=t.dataset.key,p=current()
 if(t.type==='range'){
  const sliders=$('controls').querySelectorAll('input')
  angle=+sliders[0].value
  tilt=+sliders[1].value
  if(sliders[2])gap=+sliders[2].value
  paint()
  return
 }
 if(!k)return
 const obj=t.closest('#editor')?p.layers[idx]:p
 obj[k]=t.type==='number'?(t.value===''?null:+t.value):t.value
 if(obj===p&&(k==='rw'||k==='source'))p.signature=''
 update()
}
$('te').addEventListener('click',e=>{
 const b=e.target.closest('[data-action]'),a=b?.dataset.action
 if(!a)return
 const p=current(),ls=p.layers
 if(a==='A'||a==='B'){active=+(a==='B');idx=0}
 else if(a==='copy'){if(confirm('Replace the other option with this build-up?'))projects[1-active]=structuredClone(p)}
 else if(a.startsWith('layer'))idx=+a.slice(5)
 else if(a==='remove'&&ls.length>1){ls.splice(idx,1);idx=Math.min(idx,ls.length-1)}
 else if(a==='dup'&&ls.length<50){const copy=structuredClone(ls[idx]);delete copy.frame;delete copy.timber;ls.splice(idx+1,0,copy);idx++}
 else if(a==='up'||a==='down'){const j=idx+(a==='up'?-1:1);if(ls[j]){[ls[idx],ls[j]]=[ls[j],ls[idx]];idx=j}}
 else if(a==='frame'){ls[idx].frame=15;ls[idx].timber=.13}
 else if(a==='unframe'){delete ls[idx].frame;delete ls[idx].timber}
 else if(a==='record')p.signature=sig(p)
 else if(a==='reset'){angle=34;tilt=24;gap=25}
 else if(a==='Temperature')mode=mode==='3D'?'Temperature':'3D'
 render();$('te').querySelector('[data-action="'+a+'"]')?.focus({preventScroll:true})
})
$('add').onclick=()=>{if(current().layers.length<50){current().layers.push(layer(6));idx=current().layers.length-1;render();$('material').focus()}}
$('compare').onclick=()=>{compare=!compare;update()}
let drag
const canvas=$('drawing')
canvas.onpointerdown=e=>{
 drag={x:e.clientX,y:e.clientY,i:e.target.dataset.i,angle,tilt}
 canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 if(!drag||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)return
 angle=((drag.angle+e.clientX-drag.x)%360+540)%360-180
 tilt=Math.min(60,Math.max(-60,drag.tilt+drag.y-e.clientY))
 paint()
 $('controls').querySelectorAll('input').forEach((t,i)=>t.value=[angle,tilt,gap][i])
}
canvas.onpointerup=e=>{
 if(drag&&drag.i!==undefined&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5){idx=+drag.i;render()}
 drag=null
}
canvas.onpointercancel=()=>drag=null
$('save').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,projects},null,2)],{type:'application/json'}))
 a.download='Thermal-Envelope.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
$('open').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 e.target.value=''
 const num=x=>x===null||Number.isFinite(x)&&Math.abs(x)<=1e6
 const str=x=>typeof x==='string'&&x.length<=10000
 try{
 if(file.size>1000000)throw Error()
 const data=JSON.parse(await file.text())
 if(data.version!==1||!Array.isArray(data.projects)||data.projects.length!==2||!data.projects.every(p=>
 Number.isInteger(p.type)&&types[p.type]&&[p.name,p.source,p.signature].every(str)&&[p.si,p.se,p.inside,p.outside,p.target,p.rh,p.rw].every(num)&&Array.isArray(p.layers)&&p.layers.length&&p.layers.length<=50&&p.layers.every(l=>Number.isInteger(l.k)&&library[l.k]&&str(l.name)&&num(l.d)&&num(l.value)&&typeof l.fixed==='boolean'&&(l.frame===undefined||(num(l.frame)&&num(l.timber))))))throw Error()
 if(!confirm('Replace both current options with this file?'))return
 projects=data.projects;active=idx=0;render();$('message').textContent='Opened both options. Check imported values and references.'
 }catch{$('message').textContent='Unable to open this file. Choose a Thermal Envelope v1 JSON project under 1 MB.'}
}
render()
})()


