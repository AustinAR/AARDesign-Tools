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
function controls(){
 $('modes').innerHTML=['Plan','Section','3D','Temperature'].map(m=>btn(m,m,m===mode)).join('')
 $('controls').innerHTML=mode==='3D'? [['Orbit',angle,-180,180],['Elevation',tilt,-60,60],['Explode',gap,0,100]].map(([s,v,a,b])=>`<label>${s}<input aria-label="${s}" type="range" min="${a}" max="${b}" value="${v}"></label>`).join('')+btn('Reset','reset'):''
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
 return `<article><h2>${i?'B':'A'} · ${esc(p.name)}</h2>
 ${r.u?draw(p,'Section','print'+i):''}${schedule(p,r)}<p>${rating(p)}</p>
 ${i===active?$('warnings').innerHTML:''}</article>`
 }).join('')
})

function update(){
 const p=current(),r=envelopeResult(p),l=p.layers[idx],a=layer(l.k)
 for(const [key,off] of Object.entries({up:idx===0,down:idx===p.layers.length-1,remove:p.layers.length===1,dup:p.layers.length===50}))$('editor').querySelector('[data-action="'+key+'"]').disabled=off
 $('add').disabled=p.layers.length===50
 $('origin').textContent=l.value===null?'Enter a documented property.':l.k>=6||l.name!==a.name||l.value!==a.value||l.fixed!==a.fixed?'User-defined property':l.k===5?'Example R for a 50 mm unventilated wall cavity only.':'Indicative · SEAI NEAP example 1'
 $('layers').innerHTML=p.layers.map((b,i)=>`<button class="layer" aria-pressed="${idx===i}" data-action="layer${i}"><i style="background:${library[b.k][3]}"></i><span>${i+1} · ${esc(b.name)}${b.frame!==undefined?' · framed':''}</span><span>${b.d??'—'} mm</span><small>R ${r.rs?.[i].toFixed(3)??'—'}</small></button>`).join('')
 $('evidence').innerHTML=rating(p)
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
 $('warnings').innerHTML=notes.map(n=>'<p>'+n+'</p>').join('')
 $('metrics').innerHTML=r.u?[[r.u.toFixed(3),'W/m²K · '+(r.u<=p.target?'Within target':'Above target')],[+r.thickness.toFixed(2),'mm overall'],[Math.min(r.temperatures[0],r.timberFace??Infinity).toFixed(1)+'°',frame?'Coldest inside face °C':'Inside face °C'],[r.dew.toFixed(1)+'°','Room dew point °C']].map(([n,t])=>`<div><b>${n}</b><small>${t}</small></div>`).join(''):'Result unavailable'
 $('schedule').innerHTML=schedule(p,r)
 $('compare').textContent=compare?'Close comparison':'Compare options'
 $('te').querySelector('button[onclick]').textContent=compare?'Print both options':'Print report'
 const depth=requiredDepth(p,idx)
 $('solve').textContent=!r.u||l.fixed?'':depth===null?'No supported solution up to 1,000 mm.':'Target thickness for this layer · '+depth+' mm (whole mm, minimum 1).'
 $('compare').setAttribute('aria-pressed',compare)
 $('comparison').innerHTML=compare?projects.map((o,i)=>{
 const v=envelopeResult(o)
 return `<article><strong>${i?'B':'A'} · ${esc(o.name)}</strong>${draw(o,'Section',i?'b':'a')}${v.u?`<b>${v.u.toFixed(3)} W/m²K · ${+v.thickness.toFixed(2)} mm</b><br>R ${v.R.toFixed(3)} · Target ${o.target}<br>${v.timberFace===null?"Inside":"Coldest internal"} face ${Math.min(v.temperatures[0],v.timberFace??Infinity).toFixed(1)} °C`:'Incomplete'}<br>${rating(o)}<br>${o.layers.map(b=>esc(b.name)+(b.frame!=null?' ('+b.frame+'% timber)':'')+' '+(b.d??'—')+' mm').join(' / ')}</article>`
 }).join(''):''
 paint()
}
function paint(){$('drawing').innerHTML=draw(current(),mode,'main')}

function draw(p,m,id){
 const ls=p.layers,ds=ls.map(b=>b.d||1),total=ds.reduce((a,b)=>a+b),sel=id==='main'?idx:-1
 const patterns=['M0 0L16 16','M0 8C0 0 7 0 8 8S16 16 16 8M0 8C0 16 7 16 8 8S16 0 16 8','M0 3H16M0 8H16M0 13H16M3 3L8 8M8 8L3 13','M0 0H16M0 8H16M8 0V8M0 8V16','M2 0C9 7 -3 9 2 16M9 0Q16 8 9 16M7 5Q11 8 7 11Z','M4 4h1M12 12h1','M0 16L16 0','M0 4H16M0 12H16']
 if(m==='Plan')patterns[3]='M0 0H16M0 8H16'
 let s='<defs>'+library.map((a,k)=>`<pattern id="${id+k}" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="${a[3]}"/><path d="${patterns[k]}" stroke="${k===3?'#fff9':'#20384355'}" fill="none"/></pattern>`).join('')+'</defs>'
 const style=i=>`data-i="${i}" fill="url(#${id+ls[i].k})" stroke="${sel===i?'#068f94':'#243f4c'}" stroke-width="${sel===i?3:0.8}"`
 const label=(x,y,t)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="15" fill="currentColor">${esc(t)}</text>`
 let h=310
 if(m==='3D'){
 h=390
 const a=angle*Math.PI/180,b=tilt*Math.PI/180,c=Math.cos(a),d=Math.sin(a),e=Math.cos(b),f=Math.sin(b)
 const project=([x,y,z])=>[x*c-y*d,(x*d+y*c)*f-z*e,(x*d+y*c)*e+z*f]
 const faces=[],points=[]
 let x=0
 ds.forEach((v,i)=>{
 const size=Math.max(400,total*1.15),height=size*(1-.52*i/ls.length)
 const xyz=Array.from({length:8},(_,j)=>{
 const u=x+(j&1?v:0),w=j&2?size:0,z=j&4?height:0
 return project(p.type>0&&p.type<4?[z,w,p.type===3?-u:u]:[u,w,z])
 })
 x+=v+gap;points.push(...xyz)
 const axis=[1,2,4].map(j=>xyz[j][2]-xyz[0][2])
 ;[[0,2,6,4],[0,1,5,4],[0,1,3,2]].forEach((face,k)=>{
 const q=face.map(j=>xyz[j+(axis[k]>0?1<<k:0)])
 faces.push({i,q,k})
 })
 })
 const range=k=>{const t=points.map(q=>q[k]);return [Math.min(...t),Math.max(...t)]}
 const [x0,x1]=range(0),[y0,y1]=range(1),scale=Math.min(520/(x1-x0),316/(y1-y0))
 faces.sort((l,r)=>(l.i-r.i)*(p.type>0&&p.type<4?(p.type===3?-f:f):d*e))
 for(const {q,i,k} of faces){
 const pts=q.map(([u,v])=>[280+(u-(x0+x1)/2)*scale,181+(v-(y0+y1)/2)*scale].join(',')).join(' ')
 s+=`<polygon points="${pts}" ${style(i)}><title>${esc(ls[i].name)}</title></polygon><polygon points="${pts}" pointer-events="none" fill="${['#19374716','#19374742','#ffffff32'][k]}"/>`
 }
 s+=label(280,370,'Drag to orbit · Stepped cutaway · Gap '+gap+' mm')
 }else if(m==='Plan'&&p.type>0&&p.type<4){
 const ordered=ls.map((_,i)=>i)
 if(p.type===3)ordered.reverse()
 ordered.forEach((i,j)=>{
 const width=460*(1-j/ls.length)
 s+=`<rect x="50" y="40" width="${width}" height="220" ${style(i)}/>`+label(50+width-230/ls.length,280,i+1)
 })
 s+=label(280,23,'Plan · stepped exposure by layer')
 }else{
 const horizontal=m==='Section'&&p.type>0&&p.type<4
 const r=envelopeResult(p),temp=m==='Temperature'&&r.u
 let x=0,curve=[]
 const coord=t=>224-164*(t-Math.min(p.inside,p.outside))/(Math.abs(p.inside-p.outside)||1)
 if(temp)curve.push([50,coord(r.temperatures[0])])
 ds.forEach((v,i)=>{
 const u=x/total,w=v/total
 const pos=horizontal?`x="80" y="${45+210*(p.type===3?u:1-u-w)}" width="400" height="${210*w}"`:`x="${50+460*u}" y="45" width="${460*w}" height="210"`
 s+=`<rect ${pos} ${style(i)} opacity="${temp?.45:1}"><title>${esc(ls[i].name)}</title></rect>`
 if(w>.078&&!horizontal)s+=label(50+460*(u+w/2),282,v)
 x+=v
 if(temp)curve.push([50+460*x/total,coord(r.temperatures[i+1])])
 })
 if(m==='Temperature'&&!temp)return '<p>Complete the inputs to plot temperatures.</p>'
 if(temp&&r.timberFace!==null){
 const t=timberPath(p).temperatures
 const points=curve.map(([u],i)=>u+','+coord(t[i])).join(' ')
 s+='<polyline pointer-events="none" fill="none" stroke="#197ab4" stroke-dasharray="7 4" stroke-width="4" points="'+points+'"/>'
 h=345
 s+=label(280,323,'Solid red · clear path     /     Dashed blue · timber')
 }
 if(temp)s+=`<polyline pointer-events="none" fill="none" stroke="#c33d27" stroke-width="4" points="${curve.join(' ')}"/>`+label(26,coord(r.temperatures[0]),r.temperatures[0].toFixed(1))+label(534,coord(r.temperatures.at(-1)),r.temperatures.at(-1).toFixed(1))
 s+=label(280,27,horizontal?(p.type===3?'Inside above':'Inside below'):'Inside → '+(p.type===4?'adjacent room':'outside'))+label(280,304,'↤  '+(ds.every((v,i)=>ls[i].d>0)?+total.toFixed(2)+' mm':'Check dimensions')+'  ↦')
 }
 return `<svg viewBox="0 0 560 ${h}" role="img" aria-label="${m} drawing of ${esc(p.name)}" style="touch-action:${m==='3D'?'none':'auto'}">${s}</svg>`
}
$('te').oninput=e=>{
 const t=e.target,k=t.dataset.key,p=current()
 if(t.type==='range'){[angle,tilt,gap]=[...$('controls').querySelectorAll('input')].map(x=>+x.value);paint();return}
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
 else if(['Plan','Section','3D','Temperature'].includes(a))mode=a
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
 if(!drag||mode!=='3D')return
 angle=((drag.angle+e.clientX-drag.x)%360+540)%360-180
 tilt=Math.min(60,Math.max(-60,drag.tilt+drag.y-e.clientY))
 paint();controls()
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


