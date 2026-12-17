(()=>{
'use strict'
const $=id=>document.getElementById(id),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const library=[
 ['Plasterboard',13,.25,'#dfdbcd'],['Mineral wool',150,.04,'#ecc16b'],['Plywood',12,.13,'#c58e57'],['Facing brick',102,.77,'#bd7056'],['Timber',47,.13,'#e2b980'],['Air space',50,.18,'#c2e0ea'],['Custom',20,null,'#a3b9b6'],['Vapour control layer',.25,null,'#418889'],
 ['Gyproc WallBoard',12.5,.19,'#dfdbcd',0,1],
 ['ROCKWOOL RW3',100,.034,'#ecc16b',1,2],
 ['High-density EPS',100,.035,'#e5e5ec',6,3],
 ['Dense concrete block',100,1.13,'#adb4b7',6,4],
 ['PIR core · PL4000',60,.022,'#edd5a5',6,5],
 ['Steel stud zone · acoustic only',50,null,'#aabac4',5],
 ['Wood fibre',80,null,'#d6b088',4],
 ['Foam glass',100,null,'#7b8995',6],
 ['Breather membrane',.5,null,'#77aaa4',7],
 ['Render',15,null,'#c2bdb6',0],
 ['Screed',65,null,'#9da8a9',6],
 ['OSB',12,null,'#d9af82',2]]
const hatch=k=>library[k][4]??k
const isInsulation=l=>[1,9,10,12,14,15].includes(l.k)
function layer(k){const [name,d,value]=library[k];return {k,name,d,value,fixed:[5,7,13,16].includes(k),...(k===8?{vapourMode:'mu',vapour:10}:k===9?{vapourMode:'mu',vapour:1}:k===5?{vapourMode:'sd',vapour:.01}:{})}}
const types=['Wall','Pitched roof','Flat roof','Exposed floor','Partition']
const presets=['Brick & wool','Roof lining','Flat roof lining','Exposed floor','Internal partition']
function make(type){
 const ids=[[0,1,5,3],[0,1,2],[0,1,2],[2,1,2],[0,1,0]][type]
 return {name:presets[type],type,layers:ids.map(layer),si:type===1||type===2?.10:type===3?.17:.13,se:type===4?.13:.04,target:.18,inside:20,outside:type===4?15:0,rh:55,source:'',rw:null,signature:''}
}
let projects=[make(0),make(0)],active=0,idx=1,mode='3D',angle=34,tilt=24,gap=25,compare=false
projects[1].layers[1].d=200
const current=()=>projects[active],sig=p=>JSON.stringify([p.type,p.layers.map(({vapourMode,vapour,woodMu,carbon,woodCarbon,...l})=>l),...(p.fixings?[p.chi,p.density]:[])])
const btn=(name,id,on=false)=>`<button data-action="${id}" aria-pressed="${on}">${name}</button>`
const field=(label,key,obj,kind='number')=>`<label>${label}<input type="${kind}" step="any" data-key="${key}" value="${esc(obj[key]??'')}"></label>`
const fields=(o,arr)=>'<div class="fields">'+arr.map(a=>field(a[0],a[1],o,a[2])).join('')+'</div>'
$('preset').innerHTML='<option value="">Load preset…</option>'+presets.map((s,i)=>`<option value="${i}">${types[i]} · ${s}</option>`).join('')
$('preset').innerHTML+='<option value="demo">Moisture · illustrative year</option>'
$('preset').onchange=e=>{
 if(e.target.value!==''&&confirm('Replace this option with the example build-up?')){projects[active]=e.target.value==='demo'?demo():make(+e.target.value);idx=0}
 const illustrative=e.target.value==='demo'&&current().example
 e.target.value='';render()
 if(illustrative){$('humidity').parentElement.open=true;$('annual').parentElement.open=true}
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
 ${l.frame!==undefined?fields(l,[['Timber area %','frame'],['Timber λ W/mK','timber']])+btn('Remove framing','unframe'):l.k!==13&&!l.fixed&&!p.layers.some(v=>v.frame!==undefined)?btn('Add timber bridging','frame'):''}<p id="solve"></p>`
 if(l.k===13){
  $('property').disabled=true
  $('editor').querySelector('[data-key="value"]').disabled=true
 }
 $('material').onchange=e=>{p.layers[idx]=layer(+e.target.value);render()}
 $('property').onchange=e=>{l.fixed=!!e.target.selectedIndex;delete l.woodCarbon;delete l.frame;delete l.timber;l.value=null;render()}
 $('climate').innerHTML=fields(p,[['Inside °C','inside'],['Other side °C','outside'],['Inside RH %','rh'],['Rsi m²K/W','si'],['Rse m²K/W','se']])
 $('sound').innerHTML=fields(p,[['System ID / source','source','text'],['Rw dB','rw']])+btn('Record for this build-up','record')+'<p id="evidence"></p>'
 renderChecks(p);carbonForm(p);controls();update()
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
// Optional assessments. Project values stay separate from published references.
const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const papers=[
 'https://www.seai.ie/sites/default/files/ber/support-for-ber-assessors/neap/NEAP-Guidance-Document.pdf#page=42',
 'https://www.british-gypsum.com/documents/declaration-performance-dop/british-gypsum-dop-board118-gyproc-wallboard.pdf',
 'https://www.rockwool.com/uk/products/rw3/',
 'https://www.seai.ie/sites/default/files/ber/support-for-ber-assessors/members/members-area/technical-support-domestic/building-fabric/DEAP-Manual.pdf#page=231',
 'https://www.seai.ie/sites/default/files/2026-05/NEAP-Survey-Guide-V3.0.pdf#page=98',
 'https://celotex.co.uk/assets/tds-ne-insuk0005b-en-celotex-pl4000.pdf'
]
const link=(url,label)=>`<a href="${url}" target="_blank" rel="noopener">${label} ↗</a>`
const partL='https://assets.publishing.service.gov.uk/media/662a2e3e55e1582b6ca7e592/Approved_Document_L__Conservation_of_fuel_and_power__Volume_1_Dwellings__2021_edition_incorporating_2023_amendments.pdf#page=34'
const book='https://www.british-gypsum.com/Specification/White-Book-Specification-Selector/internal-partitions-walls/gypwall-single-frame/'
const systems=[
 ['A206001',1,12.5,75,34,2500],['A206002',1,15,80,36,2800],['A206003',2,12.5,100,42,3400]
]
const systemURL=id=>book+id.toLowerCase()+'-en'
function loadSystem(n){
 const [id,count,d,total,rw]=systems[n]
 const o=make(4)
 const boards=()=>Array.from({length:count},()=>({...layer(8),d}))
 o.layers=[...boards(),{...layer(13),d:total-2*count*d},...boards()]
 o.name='GypWall · '+id+' (EN)'
 o.source=id+' (EN) · 48 S 50 studs at 600 mm centres · nominal 50 mm zone · '+systemURL(id)
 o.rw=rw
 o.signature=sig(o)
 return o
}
function demo(){
 const p=make(0)
 p.name='Example only · lined insulation'
 p.layers=[layer(8),layer(9),{...layer(2),vapourMode:'mu',vapour:80}]
 p.externalRH=85
 p.months=[2,3,6,9,13,16,18,17,14,10,6,3].map((t,i)=>[20,55,t,[86,84,80,76,72,70,70,72,76,81,85,87][i]])
 p.climateSource='Illustrative year · invented monthly means'
 p.example=true
 return p
}
const sheet=(label,head,body)=>`<div class="sheet" tabindex="0" role="region" aria-label="${label}"><table><thead><tr>${head.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead><tbody>${body}</tbody></table></div>`
const line=(title,values)=>'<tr><th scope="row">'+title+'</th>'+values.map(v=>'<td>'+v+'</td>').join('')+'</tr>'
const options=(list,selected)=>list.map(([id,name])=>`<option value="${id}" ${id===selected?'selected':''}>${name}</option>`).join('')
const choice=(label,id,list,value)=>`<label>${label}<select id="${id}">${options(list,value)}</select></label>`
function extraPanel(anchor,key,title){
 const box=document.createElement('details')
 box.innerHTML=`<summary>${title}</summary><div class="assessment" id="${key}"></div>`
 anchor.after(box)
 return box
}
function releaseDeclaration(c){
 if(c?.source&&Object.values(declarations).some(([,url])=>c.source.endsWith(url))){
  c.source=''
  return true
 }
 return false
}
const carbonUnits={area:'m²',volume:'m³',kg:'kg'}
const declarations={
 12.5:[1.16,'https://www.british-gypsum.com/documents/environmental-product-declaration-epd/british-gypsum-epd-gyproc-wallboard-12.5mm.pdf'],
 15:[1.26,'https://www.british-gypsum.com/download-documents/environmental-product-declaration-epd/british-gypsum-epd-gyproc-wallboard-15mm.pdf']
}
const fmtC=n=>n===0?'0':Math.abs(n)<.01?n.toPrecision(3):n.toLocaleString('en-GB',{maximumFractionDigits:3})
const hasCarbon=p=>p.netArea!=null||p.extrasEnabled||p.layers.some(l=>l.carbon||l.woodCarbon)
function carbonFields(label,c,key,d,board){
 const unit=c?.unit||'area'
 const input=(title,prop,type='number')=>`<label>${title}<input data-carbon="${key}" data-value="${prop}" type="${type}" ${type==='number'?'step="any"':'maxlength="300"'} value="${esc(c?.[prop]??'')}"></label>`
 return `<fieldset><legend>${esc(label)}</legend><div class="fields">
 ${key==='extras'?'':`<label>Declared unit<select data-carbon="${key}" data-value="unit">${options([['area','m² at this depth'],['volume','m³ of product'],['kg','kg of product']],unit)}</select></label>`}
 ${input('kg CO₂e / '+carbonUnits[unit],'factor')}
 ${unit==='kg'?input('Density kg/m³','density'):''}
 </div>${input('EPD or estimate reference','source','text')}
 ${board?`<p>${link(board[1],'Gyproc WallBoard '+d+' mm EPD')} · ${board[0]} kg CO₂e/m²</p><button type="button" data-carbon="${key}" data-command="epd">Use this EPD</button>`:''}
 ${unit==='area'&&c?.factor!=null&&c.depth!==d?`<button type="button" data-carbon="${key}" data-command="depth">Confirm factor at ${d} mm</button>`:''}
 </fieldset>`
}
function carbonForm(p){
 $('carbon').innerHTML=`<p>Enter each product’s A1–A3 <strong>GWP-total</strong> from comparable EN 15804+A2 environmental product declarations (EPDs). Cite each source and label estimates.</p>
 ${fields(p,[['Net area excluding openings · m² (optional)','netArea']])}
 <div id="carbon-result" aria-live="polite"></div>
 ${p.layers.map((l,i)=>{
 const board=l.k===8&&l.name===library[8][0]?declarations[l.d]:null
 return (l.k===5?'':carbonFields((i+1)+' · '+l.name,l.carbon,i+'-carbon',l.d,board))+
 (l.frame!==undefined?carbonFields((i+1)+' · Timber framing',l.woodCarbon,i+'-woodCarbon',l.d):'')
 }).join('')}
 ${btn(p.extrasEnabled?'Exclude ancillaries':'Add mortar, fixings or other items','extras',!!p.extrasEnabled)}
 ${p.extrasEnabled?carbonFields('Combined allowance per m²',p.extras,'extras',1):''}
 <p>For kg, quantity = depth in metres × density. For m³, use depth in metres. For m², use one layer at its declared depth. Quantities are multiplied by the occupied area fraction, including timber. Air spaces have no product quantity.</p>
 <small>Product stage only. Excludes transport to site, installation, waste, use, end of life and module D. Check product scope, expiry and equivalent performance before comparing.</small>`
}
function carbonSummary(p,full=false){
 const r=embodiedCarbon(p)
 if(!r.rows.length)return '<p>No material layers.</p>'
 const stat=r.intensity===null?`Incomplete · ${r.count}/${r.rows.length} entries${r.count?' · subtotal '+fmtC(r.subtotal)+' kg CO₂e/m²':''}`:
 `${fmtC(r.intensity)} kg CO₂e/m²${r.total===null?'':' · '+fmtC(r.total)+' kg CO₂e for '+p.netArea+' m²'}`
 let out=`<p><strong>A1–A3 · ${stat}</strong></p>`
 if(!full)return out+'<small>'+(p.extrasEnabled?'Includes ancillary allowance':'No separate ancillary allowance')+'</small><br>'
 if(p.netArea!=null&&!(p.netArea>0))out+='<p>Enter a positive net area or leave it blank.</p>'
 const peak=Math.max(0,...r.rows.map(q=>Math.abs(q.result||0)))
 out+=sheet('Embodied carbon',['Component','Qty / m²','Factor','kg CO₂e/m²'],r.rows.map(q=>{
  const u=carbonUnits[q.c?.unit]||''
  const bar=peak&&q.result?`<i class="carbon-bar" style="width:${Math.abs(q.result)/peak*100}%"></i>`:''
  return line(esc(q.label)+bar,[q.qty===null?'—':fmtC(q.qty)+' '+u,q.c?.factor==null?'—':q.c.factor+' / '+u,q.issue||fmtC(q.result)])
 }).join(''))
 return out+`<small>${p.extrasEnabled?'Includes the entered ancillary allowance.':'Mortar, ties, fixings and other ancillaries excluded unless in the declared product.'} Negative factors can include temporary biogenic storage. A1–A3 excludes later life stages.</small>`
}
function carbonReport(p){
 if(!hasCarbon(p))return ''
 return `<div class="carbon-print"><h2>${esc(p.name)} · Embodied carbon</h2><p>Product stage GWP-total · A1–A3 · user-selected factors</p>
 ${carbonSummary(p,true)}<h3>Sources and assumptions</h3>
 ${embodiedCarbon(p).rows.map(q=>`<p><b>${esc(q.label)}</b> · ${esc(q.c?.source||'No reference')}${q.c?.unit==='kg'?' · '+(q.c.density??'—')+' kg/m³':''}${q.share<1?' · '+fmtC(q.share*100)+'% area':''}</p>`).join('')}</div>`
}
function carbonInput(t){
 const key=t.dataset.carbon,p=current(),[n,prop]=key.split('-'),l=key==='extras'?p:p.layers[+n]
 const field=prop||'extras',depth=prop?l.d:1
 const c=l[field]??={unit:'area'}
 const name=t.dataset.value
 if(t.dataset.command==='epd'){
  const board=declarations[depth]
  l[field]={unit:'area',factor:board[0],depth,source:'British Gypsum · Gyproc WallBoard '+depth+' mm · '+board[1]}
 }else if(t.dataset.command==='depth'){releaseDeclaration(c);c.depth=depth}
 else if(name==='unit')l[field]={unit:t.value}
 else if(name==='source')c.source=t.value
 else if(name==='factor'||name==='density'){
  c[name]=t.value===''?null:Number(t.value)
  if(name==='factor'){
   if(releaseDeclaration(c))t.closest('fieldset').querySelector('[data-value=source]').value=''
   c.depth=depth
  }
 }
 if(t.dataset.command||name==='unit'){
  carbonForm(p)
  $('carbon').querySelector('[data-carbon="'+key+'"][data-value="'+(name==='unit'?'unit':'factor')+'"]')?.focus({preventScroll:true})
 }
 update()
}
function validCarbon(c){
 if(c===undefined)return true
 return !!c&&typeof c.unit==='string'&&Object.hasOwn(carbonUnits,c.unit)&&
 [c.factor,c.depth,c.density].every(v=>v==null||Number.isFinite(v))&&
 (c.source===undefined||typeof c.source==='string'&&c.source.length<=1000)
}

function installChecks(){
 const limit=extraPanel(breakdown,'limits','Design target & England Part L')
 const carbon=extraPanel(limit,'carbon','Embodied carbon · A1–A3')
 const fix=extraPanel(carbon,'fix','Mechanical fixings')
 const humidity=extraPanel(fix,'humidity','Glaser point calculation · vapour pressure')
 extraPanel(humidity,'annual','Monthly condensation & drying')
 $('sound').insertAdjacentHTML('beforebegin',`<div class="assessment"><h3>GypWall Single Frame</h3>
 <p>Gyproc WallBoard each side of Gypframe 48 S 50 studs at 600 mm centres. Review all manufacturer details before specifying. Import replaces this option with a schematic acoustic reference. Steel bridging is outside the thermal model.</p>
 ${systems.map(([id,c,d,total,rw,height],i)=>`<div class="system"><div>${link(systemURL(id),id+' (EN)')} · <b>Rw ${rw} dB</b><small>${c} × ${d} mm each side · ${total} mm overall · max ${height} mm</small></div><button type="button" data-action="book${i}">Load ${id}</button></div>`).join('')}
 <small>Use Save JSON to download both options. Ratings apply solely to the tested systems. A changed build-up needs new evidence.</small></div>`)
}
function monthlyInputs(p){
 if(!p.months)return btn('Enter monthly conditions','year')
 const labels=['Inside °C','Inside RH %','Other °C','Other RH %']
 return '<p>Enter values directly or paste 12 rows × 4 columns from a spreadsheet into January’s first cell. Use °C and RH percentages, without headers.</p><small id="pasteStatus" role="status"></small>'+fields(p,[['Climate source / location','climateSource','text']])+sheet('Monthly mean climate',['Month',...labels],p.months.map((row,i)=>line(months[i],row.map((v,j)=>`<input type="number" step="any" aria-label="${months[i]} ${labels[j]}" data-month="${i}" data-col="${j}" value="${v??''}">`))).join(''))+btn('Remove monthly data','clearYear')
}
function renderChecks(p){

 $('limits').innerHTML=p.type===4?'<p>Internal partitions are outside these external fabric tables.</p>':
 choice('England · dwellings only','regime',[['','Project target only'],['new','New dwelling · Table 4.1'],['addition','New element in existing dwelling · Table 4.2']],p.regime||'')+
 '<div id="benchmark"></div><p>2021 edition with 2023 amendments. Check table notes, area weighting and exceptions. Excludes renovations of retained elements, party walls and ground floors. The 2026 edition takes effect from 24 March 2027, or 24 September 2027 for higher-risk building work, subject to transition.</p>'+
 link(partL,'Approved Document L, vol. 1')+' · '+link('https://www.gov.uk/government/publications/approved-document-l-2026','2026 edition')
 if($('regime'))$('regime').onchange=e=>{p.regime=e.target.value;update()}
 $('fix').innerHTML=`<p>Use a documented point transmittance χ for one fixing in this exact assembly. Multiply by the number per square metre. Do not count a correction twice.</p>
 ${btn(p.fixings?'Remove fixing correction':'Include fixing correction','fixings',!!p.fixings)}
 ${p.fixings?fields(p,[['χ per fixing · W/K','chi'],['Fixings / m²','density'],['Reference','fixSource','text']]):''}
 <div id="adjustment"></div>${link('https://www.eota.eu/sites/default/files/uploads/Technical%20reports/eota-tr-025-point-thermal-transmittance-of-plastic-anchors-for-etics-2016.pdf#page=5','EOTA TR 025 · eq. 2.1, ETICS anchors')}`
 $('humidity').innerHTML=`<p>Enter the other side’s RH and each layer’s diffusion resistance below. Use μ for a homogeneous material or sd in metres for the complete layer. Check facings and membranes separately.</p>
 ${fields(p,[['Other side RH %','externalRH']])}
 ${p.layers.map((l,i)=>`<div class="vapour-row"><strong>${i+1} · ${esc(l.name)}</strong><div class="fields">
 ${choice('Property','vap'+i,[['sd','sd · m'],['mu','μ · factor']],l.vapourMode||'sd')}
 <label>Value<input type="number" step="any" data-vapour="vapour" data-layer="${i}" value="${l.vapour??''}"></label>
 ${l.frame===undefined?'':'<label>Timber μ<input type="number" step="any" data-vapour="woodMu" data-layer="'+i+'" value="'+(l.woodMu??'')+'"></label>'}</div></div>`).join('')}
 <div id="profile"></div>
 ${link('https://www.iso.org/standard/51615.html','ISO 13788:2012 · scope and limitations')}`
 p.layers.forEach((l,i)=>$('vap'+i).onchange=e=>{l.vapourMode=e.target.value;l.vapour=null;render();$('vap'+i).focus()})
 $('annual').innerHTML=`<p>Use project monthly means from January to December. The example in Load preset uses an invented climate. Complete the Glaser vapour properties above first.</p>
 ${monthlyInputs(p)}<div id="balance"></div>
 <p>Simplified diffusion screen inspired by ISO 13788 §6. Starts dry at the first dry-to-wet transition, otherwise January. At wet boundaries pressure is capped at saturation. Monthly flux uses the difference in adjacent pressure slopes × 2 × 10⁻¹⁰ kg/(m·s·Pa). Drying stops at zero stored mass. February has 28 days.</p>
 <p>No wind-driven rain, air movement, capillary transport, moisture buffering, ventilated cavities or changing material properties. Use a project-specific assessment for moisture-sensitive construction. No BS 5250 or ISO compliance determination.</p>`
}
$('te').addEventListener('paste',e=>{
 if(e.target.dataset.month!=='0'||e.target.dataset.col!=='0')return
 const raw=e.clipboardData.getData('text/plain').trim()
 if(!raw.includes('\n'))return
 e.preventDefault()
 const rows=raw.split(/\r?\n/).map(row=>row.split(/[\t,;]/).map(v=>v.trim()?Number(v):NaN))
 if(rows.length!==12||rows.some(row=>row.length!==4||row.some((v,i)=>!Number.isFinite(v)||(i%2?v<=0||v>100:Math.abs(v)>60)))){
  $('pasteStatus').textContent='No changes. Use 12 rows with inside °C, inside RH %, other °C and other RH %.'
  return
 }
 if(!confirm('Replace all twelve months for this option?'))return
 current().months=rows
 current().climateSource=''
 render()
 $('pasteStatus').textContent='Loaded 12 months. Record the climate source below.'
})
function comparisonText(p,r){
 const cap=dwellingLimit(p.type,p.regime)
 if(!cap)return ''
 return `<p>England · AD L1 2021/2023 · Table ${p.regime==='new'?'4.1':'4.2'} · ${types[p.type]}<br><strong>${cap.toFixed(2)} W/m²K</strong> · ${r.u?(r.u<=cap?'At or below':'Above')+' the fabric reference':'Awaiting valid inputs'}. Single element only. Check area weighting, exceptions and transitions.</p>`
}
function adjustmentText(p,r){
 if(!p.fixings)return ''
 if(!r.u)return '<p>Complete thermal inputs and enter positive fixing values.</p>'
 return `<p>Base U ${r.baseU.toFixed(4)} + ΔU ${r.correction.toFixed(4)} = <b>${r.u.toFixed(4)} W/m²K</b><br>${p.chi} W/K × ${p.density} /m² · ${esc(p.fixSource||'Source missing')}</p><small>Applies to U and target sizing only. Verify χ after any change in thickness. No local fixing temperatures are modelled.</small>`
}
function dewOrFrost(pa){
 const g=Math.log(pa/610.5)
 return pa>=610.5?237.3*g/(17.269-g):265.5*g/(21.875-g)
}
function pressurePlot(v){
 const max=Math.max(...v.dry,...v.sat)
 const coord=(i,y)=>[38+430*v.x[i]/v.x.at(-1),164-138*y/max]
 const series=(values,colour,dash)=>`<polyline fill="none" stroke="${colour}" stroke-width="3" stroke-dasharray="${dash}" points="${values.map((n,i)=>coord(i,n).join(',')).join(' ')}"/>`
 return `<svg viewBox="0 0 510 198" role="img" aria-label="Dry, Glaser and saturation pressures against cumulative sd">
 <path d="M38 22V164H468" fill="none" stroke="currentColor"/>
 <g font-size="15" fill="currentColor"><text x="38" y="17">${Math.ceil(max)} Pa</text><text x="18" y="168">0</text><text x="38" y="187">Inside</text><text x="468" y="187" text-anchor="end">Total sd ${+v.x.at(-1).toPrecision(5)} m</text></g>
 ${series(v.dry,'#168d9a','none')}${series(v.sat,'#cd6634','7 4')}${series(v.pressure,'#9870cd','2 4')}
 ${v.daily.map((n,i)=>{if(!n)return '';const [x,y]=coord(i,n);return `<circle cx="${x}" cy="${y}" r="4" fill="#d35240"/>`}).join('')}</svg>
 <small>Solid · dry pressure / Dashed · saturation / Dotted · Glaser pressure / Red dots · condensation. Dry and Glaser lines coincide without deposition.</small>`
}
const glaserNote=`<p><strong>Steady-state Glaser point check · BS EN ISO 13788:2012 §6</strong><br>Single set of conditions, initially dry. Thermal subdivisions ≤ 0.25 m²K/W. Pressure varies linearly with cumulative sd between active planes. Deposition equals incoming minus outgoing diffusion flux using δₐ = 2 × 10⁻¹⁰ kg/(m·s·Pa). No annual pass/fail, air leakage, rain, liquid transport or moisture storage. Check unventilated air spaces use sd = 0.01 m.</p>`
function moistureOutput(p,annual=false){
 if(annual&&!p.months)return ''
 const framed=p.layers.some(l=>l.frame!==undefined)
 return (annual?'':glaserNote)+(framed?[false,true]:[false]).map(wood=>{
  const title=wood?'Timber path':'Clear path'
  const v=annual?moistureYear(p,wood):glaserPoint(p,wood)
  if(v.error)return '<p>'+title+' · '+v.error+'</p>'
  if(annual){
   const grams=x=>x>0&&x<.00005?'&lt;0.1':(x*1000).toFixed(1)
   const wet=v.rows.filter(q=>q.added>0)
   const result=v.continuous?'Possible condensation in every month':v.residual>0?'Water remains after 12 months':v.peak>0?'Condensation followed by drying':'No interstitial accumulation modelled'
   const faces=v.rows.filter(q=>q.surface).map(q=>months[q.i])
   return `<h3>${title} · ${result}</h3><p>${esc(p.climateSource||'Climate source missing')} · Start ${months[v.first]} · ${wet.length} months with deposition. Peak ${grams(v.peak)} g/m² · Remaining ${grams(v.residual)} g/m².</p>
   ${faces.length?'<p>Surface saturation possible in '+faces.join(', ')+'. Surface water is excluded from the balance.</p>':''}
   ${sheet(title+' · g/m²',['Month','Added','Dried','Stored','After layer'],v.rows.map(q=>line(months[q.i],[grams(q.added),grams(q.lost),grams(q.total),q.water.map((n,i)=>n>0?i:null).filter(Boolean).join(', ')||'—'])).join(''))}
   <small>All quantities in g/m². Layer numbers identify water remaining at month end. Drying later does not rule out damage during wet periods.</small>`
  }
  const rate=n=>n>0&&n<.001?'&lt;0.001':n.toFixed(3)
  const planes=v.daily.filter(n=>n>0).length
  const surface=v.pi>=v.sat[0]||v.pe>=v.sat.at(-1)
  const rows=v.x.map((sd,i)=>{
   if(v.position[i].startsWith('Within')&&!v.daily[i])return ''
   return line(v.position[i],[+v.depth[i].toFixed(3),+sd.toPrecision(5),v.t[i].toFixed(2),dewOrFrost(v.dry[i]).toFixed(2),Math.round(v.dry[i]),Math.round(v.sat[i]),Math.round(v.pressure[i]),v.daily[i]?rate(v.daily[i]):'—'])
  }).join('')
  return `<h3>${title} · ${planes?planes+' condensing plane'+(planes===1?'':'s')+' · '+rate(v.total)+' g/m²/day':'No interstitial deposition calculated'}</h3>
  <p>Inside ${p.inside} °C · ${p.rh}% RH (${Math.round(v.pi)} Pa) → Other side ${p.outside} °C · ${p.externalRH}% RH (${Math.round(v.pe)} Pa). ${surface?'<strong>Surface saturation possible. Surface water excluded.</strong>':''}</p>
  ${pressurePlot(v)}
  ${sheet('Glaser point calculation',['Position','mm','Σsd m','°C','Dew °C','Dry Pa','Sat. Pa','Glaser Pa','g/m²/day'],rows)}
  <small>Depth from inside. Layer numbers follow the construction schedule. All faces and active planes shown. Dew or frost point uses dry pressure. Rates assume unchanged conditions.</small>`
 }).join('')
}
function refreshChecks(p,r){
 $('carbon-result').innerHTML=carbonSummary(p,true)
 const {intensity}=embodiedCarbon(p)
 $('carbon').parentElement.querySelector('summary').textContent='Embodied carbon · A1–A3'+(intensity===null?'':' · '+fmtC(intensity)+' kg CO₂e/m²')
 if($('benchmark'))$('benchmark').innerHTML=comparisonText(p,r)+(p.regime?btn('Use as design target','useLimit'):'')
 $('adjustment').innerHTML=adjustmentText(p,r)
 $('profile').innerHTML=moistureOutput(p)
 $('balance').innerHTML=moistureOutput(p,true)
}
function moisturePrint(p){
 if(!p.months&&p.externalRH==null)return ''
 return `<div class="moisture-print"><h2>${esc(p.name)} · Moisture screening</h2>
 <p>Preliminary moisture assessment. The monthly balance starts dry and allows stored water to evaporate. No rain, air leakage, moisture buffering or liquid transport. No formal condensation assessment.</p>
 ${p.externalRH==null?'':moistureOutput(p)}
 ${p.months?'<h3>Monthly means</h3>'+sheet('Climate',['Month','Inside °C','RH %','Other °C','RH %'],p.months.map((row,i)=>line(months[i],row.map(v=>v??'—'))).join(''))+moistureOutput(p,true):''}</div>`
}

function rating(p){
 if(!p.source.trim()||!(p.rw>0))return 'Rw unrecorded'
 if(p.signature!==sig(p))return 'Rw requires recheck'
 const ref=systems.find(([id])=>p.source.endsWith(systemURL(id)))
 const source=ref?esc(p.source.slice(0,-systemURL(ref[0]).length))+link(systemURL(ref[0]),'White Book'):esc(p.source)
 return 'Referenced Rw '+p.rw+' dB · '+source
}
// Reuse the one-dimensional engine for the separate path through solid timber.
function timberPath(p){
 return envelopeResult({...p,layers:p.layers.map(l=>l.frame===undefined?l:
   {...l,frame:undefined,value:l.timber})})
}
function schedule(p,r){
 if(r.steel)return '<p>Acoustic reference only. No thermal estimate for steel studs.</p>'+sheet('Partition',['Layer','Depth mm'],p.layers.map((l,i)=>line((i+1)+'. '+esc(l.name),[l.d??'—'])).join(''))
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
 <small>Steady-state estimate. Base U = 1 / total R, using the mean of the resistance limits for framing. Fixing corrections apply only where listed. Insulation gaps, junctions and air leakage are unassessed.</small>`
}
const breakdown=document.createElement('details')
breakdown.innerHTML='<summary>Layer temperatures &amp; calculation</summary><div id="schedule"></div>'
$('warnings').after(breakdown)
installChecks()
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
 ${p.layers.every(l=>l.d>0)?`<div class="print-pair"><figure>${model(p,'axon'+i)}<figcaption>Exploded 3D · illustrative</figcaption></figure><figure>${section(p,'detail'+i)}<figcaption>Assembled section · mm · NTS</figcaption></figure></div>`:''}${schedule(p,r)}${adjustmentText(p,r)}${comparisonText(p,r)}<p>${rating(p)}</p>
 ${warnings(p,r).map(n=>'<p>'+n+'</p>').join('')}
 <p><strong>Preliminary estimates only.</strong> Verify material data and build-up with manufacturers. No formal condensation or compliance assessment.</p>${carbonReport(p)}${moisturePrint(p)}</article>`
 }).join('')
})

function update(){
 const p=current(),r=envelopeResult(p),l=p.layers[idx],a=layer(l.k)
 for(const [key,off] of Object.entries({up:idx===0,down:idx===p.layers.length-1,remove:p.layers.length===1,dup:p.layers.length===50}))$('editor').querySelector('[data-action="'+key+'"]').disabled=off
 $('add').disabled=p.layers.length===50
 const origin=library[l.k][5]??0
 $('origin').innerHTML=l.k===13?'Thermal model unavailable for steel framing.':l.value===null?'Enter a documented property.':l.k===6||l.name!==a.name||l.value!==a.value||l.fixed!==a.fixed?'User-defined property':l.k===5?'Example R for a 50 mm unventilated wall cavity only.':link(papers[origin],['SEAI · illustrative value','Gyproc declaration · μ 10','RW3 product data','DEAP table · EPS','SEAI · dense block','Celotex data · core only'][origin])
 $('layers').innerHTML=p.layers.map((b,i)=>`<button class="layer" aria-pressed="${idx===i}" data-action="layer${i}"><i style="background:${library[b.k][3]}"></i><span>${i+1} · ${esc(b.name)}${b.frame!==undefined?' · framed':''}</span><span>${b.d??'—'} mm</span><small>R ${r.rs?.[i].toFixed(3)??'—'}</small></button>`).join('')
 $('evidence').innerHTML=rating(p)
 const notes=warnings(p,r)
 $('warnings').innerHTML=notes.map(n=>'<p>'+n+'</p>').join('')
 const frame=p.layers.find(v=>v.frame!==undefined)
 $('metrics').innerHTML=r.u?[[r.u.toFixed(3),'W/m²K · '+(r.u<=p.target?'Within target':'Above target')],[+r.thickness.toFixed(2),'mm overall'],[Math.min(r.temperatures[0],r.timberFace??Infinity).toFixed(1)+'°',frame?'Coldest inside face °C':'Inside face °C'],[r.dew.toFixed(1)+'°','Room dew point °C']].map(([n,t])=>`<div><b>${n}</b><small>${t}</small></div>`).join(''):r.steel?rating(p):'Result unavailable'
 $('schedule').innerHTML=schedule(p,r)
 refreshChecks(p,r)
 $('compare').textContent=compare?'Close comparison':'Compare options'
 $('te').querySelector('button[onclick]').textContent=compare?'Print / PDF · both options':'Print / PDF'
 const depth=requiredDepth(p,idx)
 $('solve').textContent=!r.u||l.fixed?'':depth===null?'No supported solution up to 1,000 mm.':'Target thickness for this layer · '+depth+' mm (whole mm, minimum 1).'
 $('compare').setAttribute('aria-pressed',compare)
 $('comparison').innerHTML=compare?projects.map((o,i)=>{
 const v=envelopeResult(o)
 return `<article><strong>${i?'B':'A'} · ${esc(o.name)}</strong>${model(o,i?'b':'a')}${v.u?`<b>${v.u.toFixed(3)} W/m²K · ${+v.thickness.toFixed(2)} mm</b><br>R ${v.R.toFixed(3)} · Target ${o.target}<br>${v.timberFace===null?"Inside":"Coldest internal"} face ${Math.min(v.temperatures[0],v.timberFace??Infinity).toFixed(1)} °C`:v.steel?'Acoustic reference':'Incomplete'}<br>${rating(o)}${projects.some(hasCarbon)?carbonSummary(o):'<br>'}${o.layers.map(b=>esc(b.name)+(b.frame!=null?' ('+b.frame+'% timber)':'')+' '+(b.d??'—')+' mm').join(' / ')}</article>`
 }).join(''):''
 paint()
}
function warnings(p,r){
 const notes=[]
 if(p.example)notes.push('Based on an illustrative example with assumed plywood μ 80 and invented climate data. Check all inputs and weather protection.')
 if(p.months&&!r.steel){
  const year=moistureYear(p)
  if(year.error)notes.push('Monthly check incomplete · '+year.error)
  else if(year.peak>0)notes.push('Clear path · peak stored condensate '+(year.peak*1000).toFixed(1)+' g/m² · '+(year.residual*1000).toFixed(1)+' g/m² remaining. Review monthly drying and material limits.')
  if(p.layers.some(l=>l.frame!==undefined)){
   const timber=moistureYear(p,true)
   if(timber.error)notes.push('Timber monthly check incomplete · '+timber.error)
   else if(timber.peak>0)notes.push('Timber path · peak stored condensate '+(timber.peak*1000).toFixed(1)+' g/m² · '+(timber.residual*1000).toFixed(1)+' g/m² remaining.')
  }
 }
 if(r.steel)return ['Steel stud zone · acoustic reference only. Follow the complete manufacturer specification. Thermal results are disabled.']
 if(r.invalidFixings)notes.push('Enter positive χ and fixing density or remove the correction.')
 if(p.fixings&&r.u)notes.push('U includes a fixing correction of '+r.correction.toFixed(4)+' W/m²K. Recheck applicability after changes.')
 if(p.layers.some(l=>l.k===12))notes.push('PIR core only. Account for the board, foil facings and vapour resistance separately.')
 if(p.layers.some(l=>l.k===16)&&p.layers.findIndex(l=>l.k===16)<p.layers.findIndex(isInsulation))notes.push('Breather membrane inside the insulation. Review membrane placement.')
 if(p.layers.filter(l=>l.k===7).length>1)notes.push('Multiple vapour control layers. Review available drying routes.')
 if(p.externalRH!=null){
  for(const wood of p.layers.some(l=>l.frame!==undefined)?[false,true]:[false]){
   const v=glaserPoint(p,wood)
   if(v.error){notes.push('Incomplete vapour check · '+v.error);break}
   if(v.total>0)notes.push('Possible interstitial condensation · '+(wood?'timber':'clear')+' path. See Glaser point calculation.')
  }
 }
 const frame=p.layers.find(v=>v.frame!==undefined)
 if(frame){
  notes.push('One repeating timber layer · '+(frame.frame??'—')+'% at λ '+(frame.timber??'—')+'. Check the fraction including additional framing. Temperature view shows the clear and timber paths.')
  if(r.u)notes.push('R upper '+r.upper.toFixed(3)+' · lower '+r.lower.toFixed(3)+' m²K/W. Clear U '+(1/r.plain).toFixed(3)+' W/m²K. Timber path inside face '+r.timberFace.toFixed(1)+' °C (1D estimate).')
  else notes.push(r.outsideScope?'Resistance limits too far apart for this estimate.':'Check one λ layer only, 0 < timber area < 100% and positive timber λ.')
 }
 if(!r.u&&!r.invalidFixings)notes.push('Enter positive depths, properties, target and surface resistances. Use −60 to 60 °C and RH above 0 through 100%.')
 if(p.layers.some((b,i)=>b.k===7&&i>p.layers.findIndex(isInsulation)&&p.layers.some(isInsulation)))notes.push('Vapour control sits beyond insulation. Check the moisture strategy.')
 if(p.layers.some(b=>b.k===5&&(b.d!==50||p.type!==0)&&b.value===.18&&b.fixed))notes.push('Example cavity R retained outside its original conditions. Replace with a documented value before using this estimate.')
 if(p.layers.some(b=>b.k===5))notes.push('Confirm cavity orientation, resistance and ventilation. Ventilated cavities are unsupported.')
 if(!frame&&p.layers.some(isInsulation))notes.push('Check studs, ties and joists for cold bridges. Insulation is treated as continuous.')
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
  let tile=hatch(ls[i].k)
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
  s+=`<g transform="translate(${u} ${v})"><rect width="${horizontal?312:w}" height="${horizontal?w:210}" fill="url(#${id}-m${l.k===3?8:hatch(l.k)})" stroke="#183545" stroke-width="1.3"/></g>`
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
 if(t.dataset.carbon)return carbonInput(t)
 if(t.type==='range'){
  const sliders=$('controls').querySelectorAll('input')
  angle=+sliders[0].value
  tilt=+sliders[1].value
  if(sliders[2])gap=+sliders[2].value
  paint()
  return
 }
 if(t.dataset.month!==undefined){
  p.months[+t.dataset.month][+t.dataset.col]=t.value===''?null:+t.value
  update();return
 }
 if(t.dataset.vapour){
  p.layers[+t.dataset.layer][t.dataset.vapour]=t.value===''?null:+t.value
  update();return
 }
 if(!k)return
 const obj=t.closest('#editor')?p.layers[idx]:p
 obj[k]=t.type==='number'?(t.value===''?null:+t.value):t.value
 if(obj!==p&&['d','name'].includes(k)){
  if(k==='name')releaseDeclaration(obj.carbon)
  carbonForm(p)
 }
 if(obj===p&&(k==='rw'||k==='source'))p.signature=''
 update()
}
$('te').addEventListener('click',e=>{
 if(e.target.dataset.command&&e.target.dataset.carbon)return carbonInput(e.target)
 const b=e.target.closest('[data-action]'),a=b?.dataset.action
 if(!a)return
 const p=current(),ls=p.layers
 if(a==='A'||a==='B'){active=+(a==='B');idx=0}
 else if(a.startsWith('book')){
  if(!confirm('Replace this option with the acoustic reference?'))return
  projects[active]=loadSystem(+a.slice(4));idx=0;mode='3D'
 }
 else if(a==='year')p.months=months.map(()=>[p.inside,p.rh,null,null])
 else if(a==='clearYear'){if(confirm('Remove the twelve monthly inputs?'))delete p.months}
 else if(a==='useLimit')p.target=dwellingLimit(p.type,p.regime)??p.target
 else if(a==='extras')p.extrasEnabled=!p.extrasEnabled
 else if(a==='fixings')p.fixings=!p.fixings
 else if(a==='copy'){if(confirm('Replace the other option with this build-up?'))projects[1-active]=structuredClone(p)}
 else if(a.startsWith('layer'))idx=+a.slice(5)
 else if(a==='remove'&&ls.length>1){ls.splice(idx,1);idx=Math.min(idx,ls.length-1)}
 else if(a==='dup'&&ls.length<50){const copy=structuredClone(ls[idx]);delete copy.woodCarbon;delete copy.frame;delete copy.timber;ls.splice(idx+1,0,copy);idx++}
 else if(a==='up'||a==='down'){const j=idx+(a==='up'?-1:1);if(ls[j]){[ls[idx],ls[j]]=[ls[j],ls[idx]];idx=j}}
 else if(a==='frame'){ls[idx].frame=15;ls[idx].timber=.13}
 else if(a==='unframe'){delete ls[idx].frame;delete ls[idx].timber;delete ls[idx].woodMu;delete ls[idx].woodCarbon}
 else if(a==='record'){if(p.rw>0&&p.source.trim()&&confirm('Have you checked that the exact system and all installation details match the evidence?'))p.signature=sig(p)}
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
 a.href=URL.createObjectURL(new Blob([JSON.stringify({version:3,projects},null,2)],{type:'application/json'}))
 a.download='Thermal-Envelope.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
$('open').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 e.target.value=''
 const num=x=>x===null||Number.isFinite(x)&&Math.abs(x)<=1e6
 const str=x=>typeof x==='string'&&x.length<=100000
 try{
 if(file.size>1000000)throw Error()
 const data=JSON.parse(await file.text())
 if(![1,2,3].includes(data.version)||!Array.isArray(data.projects)||data.projects.length!==2||!data.projects.every(p=>
 validCarbon(p.extras)&&(!p.extras||p.extras.unit==='area')&&[p.netArea,p.externalRH,p.chi,p.density].every(x=>x===undefined||num(x))&&
 [p.climateSource,p.fixSource].every(x=>x===undefined||str(x))&&
 [p.extrasEnabled,p.example,p.fixings].every(x=>x===undefined||typeof x==='boolean')&&
 [undefined,'','new','addition'].includes(p.regime)&&
 (p.months===undefined||Array.isArray(p.months)&&p.months.length===12&&p.months.every(row=>Array.isArray(row)&&row.length===4&&row.every(num)))&&
 Number.isInteger(p.type)&&types[p.type]&&[p.name,p.source,p.signature].every(str)&&[p.si,p.se,p.inside,p.outside,p.target,p.rh,p.rw].every(num)&&Array.isArray(p.layers)&&p.layers.length&&p.layers.length<=50&&p.layers.every(l=>validCarbon(l.carbon)&&validCarbon(l.woodCarbon)&&[l.vapour,l.woodMu].every(x=>x===undefined||num(x))&&[undefined,'mu','sd'].includes(l.vapourMode)&&Number.isInteger(l.k)&&library[l.k]&&str(l.name)&&num(l.d)&&num(l.value)&&typeof l.fixed==='boolean'&&(l.frame===undefined||(num(l.frame)&&num(l.timber))))))throw Error()
 if(!confirm('Replace both current options with this file?'))return
 projects=data.projects;active=idx=0;render();$('message').textContent='Opened both options. Check imported values and references.'
 }catch{$('message').textContent='Unable to open this file. Choose a Thermal Envelope v1, v2 or v3 JSON project under 1 MB.'}
}
render()
})()


