(() => {
  const el = id => document.getElementById(id);
  const fmt = n => n.toLocaleString('en-GB', {maximumFractionDigits: 3});

  const tidy = n => fmt(Math.round(n*20)/20);
  const metres = n => fmt(n/1000)+' m';
  const m1='https://assets.publishing.service.gov.uk/media/5a7f8a82ed915d74e622b17b/BR_PDF_AD_M1_2015_with_2016_amendments_V3.pdf';
  const m2='https://assets.publishing.service.gov.uk/media/66f6c5eec71e42688b65ee11/ADM__V2_with_2024_amendments.pdf';
  const k='https://assets.publishing.service.gov.uk/media/60d5bdcde90e07716f516cfd/Approved_Document_K.pdf';
  function rules(){
    const key=el('use').value;
    const home=key.startsWith('m'), visit=key==='m1', chair=key.startsWith('m3');
    const shared=key.endsWith('shared'), inside=key==='internal';
    const reserve=chair&&el('type').value==='switch';
    const minimum=reserve?1500:home?(chair||shared?1200:900):1500;
    const source=inside?k:home?m1:m2;
    const page=inside?28:visit?12:chair?33:home?20:21;
    const section=inside?'AD K (2013) §2, Diagrams 2.1–2.2':home?'AD M Vol. 1 (2015, amended 2016) '+(visit?'§§1.6–1.7':chair?'§§3.8–3.10':'§§2.8–2.10'):'AD M Vol. 2 (2015, amended 2024) §1.26';
    return {home,visit,chair,shared,inside,minimum,source,page,section};
  }

  function options(height, width, blind) {
    const layouts = [];
    const {home,visit,chair,inside}=rules();
    const turned = el('type').value==='switch';
    const endDepth=Math.max(chair?1500:1200,inside||home?width:0);
    const first=Math.max(turned?2:1, Math.ceil(visit?height*15/10000:height/500));
    for(let n=first;n<=32;n++){
      const rise=height/n;
      // Table gradients are ratios. Retain fractional rise across equal flights.
      const going=visit ? Math.ceil((12*height<=5000*n?12:15)*height/n) :
        Math.ceil(Math.max((chair?15:12)*height/n,10000*height/(1000*n-height)));
      const passing=!home && (turned || blind || n>=3);
      const mid=turned?Math.max(width,1800):home?endDepth:
        Math.max(inside?width:0,passing?1800:1500);
      const breadth=Math.max(width,chair?1500:passing&&n>1?1800:0);
      const total=2*endDepth+n*going+(n-1)*mid;
      layouts.push({n,rise,going,mid,breadth,total,endDepth,ratio:tidy(going/rise)});
    }
    return layouts;
  }

  function footprint(o,width,type,gap) {
    return type==='straight' ? [o.total,o.breadth] :
      [o.going+o.mid+(o.n===2?o.endDepth:o.mid),o.n*width+(o.n-1)*gap];
  }

  // Draw in millimetres. View from the entrance side, looking across the lanes.
  function draw(o,width,height,type,gap) {
    const {n,going,mid,rise,endDepth} = o;
    const turn = type==='switch';
    const [L,D] = footprint(o,width,type,gap);
    const left = turn && n>2 ? mid : endDepth;
    const pad = Math.max(900,L*.075);
    const W = L+2*pad;
    const rect = (x,y,w,h,fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
    const line = (d,stroke='#1c2324',size=42) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${size}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const defs = `<defs>
      <linearGradient id="lawn" x2=".35" y2="1"><stop stop-color="#a5b58a"/><stop offset="1" stop-color="#738e63"/></linearGradient>
      <linearGradient id="slab" x2=".1" y2="1"><stop stop-color="#f3f1eb"/><stop offset="1" stop-color="#c6c5bd"/></linearGradient>
      <linearGradient id="face" x2="0" y2="1"><stop stop-color="#aaa99f"/><stop offset=".2" stop-color="#d6d4cb"/><stop offset="1" stop-color="#b3b2a9"/></linearGradient>
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".028" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
      <pattern id="texture" width="1400" height="1400" patternUnits="userSpaceOnUse"><rect width="1400" height="1400" filter="url(#grain)" opacity=".37"/></pattern>
      </defs>`;
    let paving='',deck='',rails='',side='';
    const pitch=width+gap;
    const lane = i => turn ? D-width-i*pitch : (D-width)/2;
    const endLeft=turn && n%2===0;
    paving+=rect(-pad,lane(0),pad+left-endDepth,width,'#cfcbc0');
    paving+=rect(endLeft?-pad:L-(turn?mid-endDepth:0),lane(n-1),pad+(turn?left-endDepth:0),width,'#cfcbc0');
    function slab(x,y,w,h,landing=false) {
      deck+=rect(x,y,w,h,landing?'#e4e1d8':'url(#slab)');
      deck+=line(`M${x} ${y}v${h}M${x+w} ${y}v${h}`,'#898c83',12);
    }
    const wideEnds=rules().chair && !turn;
    slab(left-endDepth,wideEnds?0:lane(0),endDepth,wideEnds?D:width,true);
    for(let i=0;i<n;i++){
      const reverse=turn && i%2;
      const x=turn?left:left+i*(going+mid);
      const y=lane(i),last=i===n-1;
      slab(x,y,going,width);
      const d=last?endDepth:mid;
      slab(reverse?x-d:x+going,last?(wideEnds?0:y):turn?y-pitch:0,d,last?(wideEnds?D:width):turn?width+pitch:D,true);
      for (const edge of [y+64,y+width-64]){
        const from=turn?(reverse&&last?300:0):(i?0:300);
        const to=turn?(!reverse&&last?300:0):(last?300:mid);
        const outer=edge===y+64?64:D-64;
        if(!turn && D>width){
          const path=i===0 && wideEnds?`M${x-from} ${outer}H${x}V${edge}`:`M${x-from} ${edge}`;
          const extension=last&&!wideEnds?`h${to}`:`V${outer}h${to}`+(last?'':`V${edge}`);
          rails+=line(path+`H${x+going}`+extension);
        } else rails+=line(`M${x-from} ${edge}H${x+going+to}`);
        for(let j=0;j<=Math.ceil(going/1500);j++){
          const px=x+going*j/Math.ceil(going/1500);
          rails+=`<circle cx="${px}" cy="${edge}" r="39" fill="#151b1b"/>`;
        }
      }
      if(turn && !last){
        const join=reverse?x:x+going,offset=(reverse?-1:1)*(mid-64);
        rails+=line(`M${join} ${y+width-64}h${offset}v-${width+pitch-128}h${-offset}`);
        rails+=line(`M${join} ${y+64}v-${gap+128}`);
      }
    }
    if(turn) rails+=line(`M${left} ${lane(0)+64}h-300M${left} ${D-64}h-300`);
    const shadow=(content,x,y,opacity)=>`<g transform="translate(${x} ${y})" opacity="${opacity}" style="filter:brightness(0)">${content}</g>`;
    const scene=el('scene').value;
    const park=scene==='park', building=scene==='building';
    const margin=Math.max(pad, W*.095);
    const planHeight=D+2*margin;
    const top=height+Math.max(1650,W*.09);
    const base=Math.max(280,W*.023);
    const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
    // Mirror the upper terrace when the last flight finishes on the left.
    const orient=content=>endLeft?`<g transform="translate(${L} 0) scale(-1 1)">${content}</g>`:content;
    let site='',sky='';
    if(building){
      site+=rect(-pad,-margin,W,planHeight,'#d8d5cc');
      for(let x=-pad;x<L+pad;x+=900) site+=line(`M${x} ${-margin}v${planHeight}`,'#b3b2aa',10);
      for(let y=-margin;y<D+margin;y+=900) site+=line(`M${-pad} ${y}h${W}`,'#b3b2aa',10);
      site+=rect(-pad,-margin,W,margin*.44,'#737a79')+rect(-pad,-margin*.56,W,margin*.28,'#39434838');
      sky+=rect(-pad,-top,W,top+base,'#dcd8ce');
      for(let x=-pad;x<L+pad;x+=2150){
        sky+=rect(x,-top,1720,top*.67,'#75888c')+rect(x+60,-top,1600,top*.67-80,'#b6cacc');
        sky+=line(`M${x+860} ${-top}v${top*.67}`,'#77888a',40);
      }
    }else{
      // The bank crosses beneath the deck. Even switchbacks return to the
      // entrance side, so their upper terrace runs behind the first lane.
      const across=endLeft;
      const run=across?W:Math.hypot(planHeight,L*.18);
      const rockDepth=Math.min(1250,Math.max(430,height*.8),L*.22);
      const angle=across?0:Math.atan2(planHeight,L*.18)*180/Math.PI;
      const transform=across?`translate(${-pad} ${D/2})`:
        `translate(${L*.42} ${-margin}) rotate(${angle})`;
      const count=Math.ceil(run/650);
      const joint=i=>run*(i+(i===0||i===count?0:.24*Math.sin(i*53)))/count;
      let rocks='';
      for(let i=0;i<count;i++){
        const x=joint(i), w=joint(i+1)-x;
        const h=rockDepth*(.7+.24*Math.sin(i*4));
        const stone=['#898779','#aba695','#797c73','#99998b'][i%4];
        const skew=.5+.26*Math.cos(i*14);
        rocks+=`<g transform="translate(${x} 0)">
          <path d="M0 0H${w}L${w*.94} ${h*.7}L${w*skew} ${h}L${w*.06} ${h*.86}Z" fill="${stone}"/>
          <path d="M0 0L${w*.62} 0L${w*skew} ${h*.63}L${w*.06} ${h*.86}Z" fill="#fffbe6" opacity=".26"/>
          <path d="M${w} 0L${w*.94} ${h*.7}L${w*skew} ${h}L${w*skew} ${h*.63}Z" fill="#292e26" opacity=".22"/></g>`;
      }
      const extent=W+planHeight;
      site+=`<g transform="${transform}">${rect(-extent,-extent,3*extent,extent,'#e5e5ac40')}
        ${rect(-extent,0,3*extent,rockDepth*.6,'#283b2938')}
        ${park?'':shadow(rocks,45,90,.35)+rocks}</g>`;
      const edge=across?L*.3:L*.49;
      const slope=`M${-pad} 0H${edge-rockDepth}L${edge} ${-height}H${L+pad}`;
      const face=`<g transform="translate(${edge-rockDepth} ${-height}) scale(${rockDepth/run} ${height/rockDepth})">${rocks}</g>`;
      sky+=orient(`<clipPath id="bank"><path d="${slope}V120H${-pad}Z"/></clipPath><g clip-path="url(#bank)">${rect(-pad,-height,W,height+120,park?'#98ae81':'#a6b689')}${park?'':face}</g>${line(slope,'#6d865c',46)}`);
      if(park){
        for(const [u,r] of [[.04,.6],[.14,.43],[.71,.51],[.8,.67],[.95,.45]]){
          const x=W*u-pad, y=-margin*.78, size=margin*r;
          const crown=circle(x,y,size,'#537554')+circle(x-size*.35,y,size*.71,'#698e54')+circle(x+size*.24,y-size*.3,size*.65,'#85a564');
          site+=shadow(crown,size*.36,size*.38,.2)+crown;
          const radius=Math.min(top*.26,1150)*r*1.55;
          sky+=rect(x-60,-top*.68,120,top*.7,'#867862')+circle(x,-top*.71,radius,'#799668')+circle(x-radius*.4,-top*.77,radius*.7,'#97b27c');
        }
      }
    }

    // The plan chain spans the footprint. The elevation follows the front lane.
    function dimensions(front){
      if(!el('dims').checked) return '';
      const lengths=turn?[front?endDepth:left,going,n===2?endDepth:mid]:
        [endDepth,...Array.from({length:n},(_,i)=>[going,i===n-1?endDepth:mid]).flat()];
      const font=Math.min(W/40, 380);
      let x=turn&&front?left-endDepth:0, result='';
      const tick=v=>line(`M${v} ${font*.3}v${font*1.8}m${-font*.23} 0l${font*.46} ${-font*.46}`,'currentColor',font*.065);
      result+=tick(x);
      for(const size of lengths){
        result+=line(`M${x} ${font*1.87}h${size}`,'currentColor',font*.05);
        if(size>=font*(String(size).length*.6+.25)){
          result+=`<text x="${x+size/2}" y="${font*1.42}" text-anchor="middle" font-size="${font}" fill="currentColor">${size}</text>`;
        }
        x+=size;
        result+=tick(x);
      }
      return `<svg class="chain" aria-label="${front?'Front face':'Plan'} dimensions in millimetres: ${lengths.join(', ')}" role="img" viewBox="${-pad} 0 ${W} ${font*2.55}">${result}</svg>`;
    }

    const plan=`<svg role="img" aria-label="Plan. Enter at the left on the lowest lane." viewBox="${-pad} ${-margin} ${W} ${planHeight}">${defs}
      ${rect(-pad,-margin,W,planHeight,'url(#lawn)')}${site}${paving}
      ${shadow(deck,90,125,.23)}${deck}${rect(-pad,-margin,W,planHeight,'url(#texture)')}
      ${shadow(rails,135,205,.19)}${rails}</svg>`;

    // Project the actual slabs back to front so near concrete obscures far posts.
    for(let i=n-1;i>=0;i--){
      const reverse=turn && i%2, last=i===n-1;
      const x=turn?left:left+i*(going+mid), X=x+going;
      const start=x-(reverse?(last?endDepth:mid):(i?mid:endDepth));
      const end=X+(reverse?mid:(last?endDepth:mid));
      const low=-(i+Number(reverse))*rise,high=low+(reverse?rise:-rise);
      const profile=`M${start} ${low}H${x}L${X} ${high}H${end}`;
      side+=`<path d="${profile}V150H${start}Z" fill="url(#face)"/>`;
      side+=line(profile,'#81847d',32);
      side+=line(`M${x} ${low}V100M${X} ${high}V100`,'#9b9c94',12);
      const l=x-(reverse?(last?300:turn?mid-64:mid/2):(i?(turn?mid-64:mid/2):300));
      const r=X+(reverse?mid-64:(last?300:turn?mid-64:mid/2));
      const rail=`M${l} ${low}H${x}L${X} ${high}H${r}`;
      side+=`<g transform="translate(0 -950)">${line(rail)}</g>`;
      const posts=Math.ceil(going/1500);
      for(let j=0;j<=posts;j++) side+=line(`M${x+going*j/posts} ${low+(high-low)*j/posts}v-950`,'#242929',34);
      for(const [px,py] of [[l,low],[r,high]]) side+=line(`M${px} ${py}v-950`,'#242929',34);
    }


    // Deterministic tufts keep the elevation stable when controls change.
    let grass='';
    if(!building){
      const clusters=Math.min(130,Math.ceil(W/235));
      const colours=['#45653d','#72924e','#a7bb68','#5c7d45'];
      for(let i=0;i<clusters;i++){
        const root=-pad+W*(i+.5+.34*Math.sin(i*19))/clusters;
        const size=Math.min(210,W*.014)*(1+.46*Math.cos(i*27));
        for(let j=0;j<8;j++){
          const x=root+size*Math.sin(i+j*7)*.45;
          const bend=size*(j-3.5)*.16,h=size*(.63+.35*Math.cos(i*4+j));
          grass+=`<path d="M${x} 102q${bend*.12} ${-h*.67} ${bend} ${-h}q${-bend*.8} ${h*.51} ${-bend+size*.095} ${h}Z" fill="${colours[(i+j)%4]}"/>`;
        }
      }
    }
    let riseDim='';
    if(el('dims').checked){
      const f=Math.min(W/43,pad*.29,360);
      const x=L+pad*.31;
      const tick=y=>line(`M${L} ${y}H${x+f*.31}M${x-f*.22} ${y+f*.22}l${f*.44} ${-f*.44}`,'#183944',f*.07);
      const cy=-Math.max(height/2,f*1.45);
      riseDim=`<g class="rise-dim">${rect(L+pad*.04,-top,pad*.96,top+base,'#f6f8eff0')}
        ${line(`M${x} 0v-${height}`,'#183944',f*.065)}${tick(0)}${tick(-height)}
        <text transform="translate(${x+f*1.46} ${cy}) rotate(-90)" text-anchor="middle" font-size="${f}" fill="#183944">${height}</text></g>`;
    }
    const elevation=`<svg role="img" aria-label="Side elevation from the entrance lane. Total rise ${height} millimetres." viewBox="${-pad} ${-top} ${W} ${top+base}">
      ${rect(-pad,-top,W,top+base,'#edf2f2')}${sky}${shadow(side,95,80,.15)}${side}
      ${rect(-pad,80,W,base,building?'#b9b5ab':'url(#lawn)')}${line('M'+(-pad)+' 80h'+W,'#687e58',24)}
      ${rect(-pad,-top,W,top+base,'url(#texture)')}${grass}${riseDim}</svg>`;
    function sheet(view,depth,front){
      const normal=Math.round(480*W/depth);
      const zoom=Math.max(880,Math.ceil(W/24));
      return `<div class="viewport" tabindex="0" role="region" aria-label="${front?'Elevation':'Plan'} drawing"><div class="sheet" style="--normal:${normal}px;--zoom:${zoom}px">${view}${dimensions(front)}</div></div>`;
    }
    el('plan').innerHTML=`<p>Plan <span>${fmt(L)} × ${fmt(D)} mm</span></p>${sheet(plan,planHeight,false)}`;
    el('drawing').innerHTML=`<p>Side elevation <span>${fmt(height)} mm rise</span></p>${sheet(elevation,top+base,true)}`;
  }

  function update() {
    const type=el('type').value, turn=type==='switch';
    const {home,visit,chair,shared,inside,minimum,source,page,section}=rules();
    el('gapField').hidden=el('gap').disabled=!turn;
    el('visibility').hidden=home||turn;
    el('width').min=minimum;
    el('width').placeholder='Min. '+minimum+' mm';
    el('widthHint').textContent=chair&&turn?'Model reserves 1,500 mm for turning throughout. Flight guidance minimum 1,200 mm.':(home?'Clear width':'Between walls, upstands or kerbs')+'.';
    el('scope').textContent=inside?'AD K · Landings at least as long as the ramp is wide.':
      visit?'External approach only · Up to 5 m at 1:12 or 10 m at 1:15.':
      chair?'Internal or external approach · 1:15 steepest. Allow 1.5 m turning spaces.':
      home?'Internal or external approach · 1.2 m minimum landings.':'AD M Volume 2 · External approach.';
    if(turn&&!el('gap').validity.valid) el('advanced').open=true;
    const valid=el('site').checkValidity();
    el('explanation').hidden=el('result').hidden=el('compare').hidden=el('checks').hidden=!valid;
    el('status').textContent=valid?'':'Enter whole mm. Rise 1–5,000, ramp width '+fmt(minimum)+'–10,000, optional length above zero.'+(turn?' Gap 0–5,000.':'');
    if(!valid) return;
    const height=el('rise').valueAsNumber,width=el('width').value===''?minimum:el('width').valueAsNumber;
    const gap=turn?el('gap').valueAsNumber:0, limit=el('limit').valueAsNumber;
    // Pick the highest 10 or 25 mm mark that does not exceed the going.
    const approx=x=>{
      const mark=Math.max(x-x%10,x-x%25);
      return mark && mark<x?'≈ '+fmt(mark):fmt(x);
    };
    const layouts=options(height,width,el('blind').checked);
    const lengthOf=o=>footprint(o,width,type,gap)[0];
    const fits=layouts.filter(o=>lengthOf(o)<=limit);
    const best=(fits.length?fits:layouts).reduce((a,b)=>a.total<=b.total?a:b);
    const shown=layouts.filter(o=>Math.abs(o.n-best.n)<=1);
    el('rows').innerHTML=shown.map(o=>'<tr><td><button type="button">'+o.n+(o===best?' · Shortest':'')+'</button></td>'+
      [footprint(o,width,type,gap).map(fmt).join(' × '),tidy(o.rise),approx(o.going),'1:'+o.ratio,o.n===1?'—':(o.n-1)+' × '+fmt(o.mid)].map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('');
    let capacity='';
    if(limit){
      let low=0,high=5000;
      while(low<high){
        const trial=Math.ceil((low+high)/2);
        if(options(trial,width,el('blind').checked).some(o=>lengthOf(o)<=limit)) low=trial;
        else high=trial-1;
      }
      capacity='Maximum modelled rise '+fmt(low)+' mm'+(low===5000?' (tool limit)':'')+'. ';
    }
    const steps=home?shared&&height>=300:inside?height>=300:height>300;
    el('status').textContent=capacity+(!inside&&!home&&height>2000?'Provide alternative wheelchair access, e.g. a lift. ':'')+
      (steps?'Allow for a separate stepped route. ':'')+(turn?'Check space for kerbs, posts and guarding in the selected gap.':'');
    el('sources').innerHTML=`<a href="${source}#page=${page}">${section} (PDF)</a> · <a href="${k}#page=30">AD K · handrails and landings</a>`+
      (inside?` · <a href="${m2}#page=39">AD M Vol. 2 §3.53</a>`:home?'':` · <a href="${m2}#page=22">Passing places</a> · <a href="${m2}#page=25">Handrails</a>`);
    el('limits').innerHTML=visit?'Up to 5 m at 1:12 or 10 m at 1:15. The model uses the steeper option where possible.':
      (chair?'Use 1:15 up to 5 m, then interpolate to 1:20 at 10 m.':'Use 1:12 up to 2 m, then interpolate to 1:15 at 5 m and 1:20 at 10 m.')+
      ' The model uses exact ratios. At 1:15 a 5 m flight rises 333⅓ mm. Published whole-mm figures such as 333 mm are treated as rounded. Check boundary cases before setting out.';
    const points=visit?[[5,12],[10,15]]:chair?[[5,15],[10,20]]:[[2,12],[5,15],[10,20]];
    el('points').innerHTML=points.map(([m,g])=>'<tr><td>'+m+' m</td><td>1:'+g+'</td><td>'+tidy(1000*m/g)+' mm</td></tr>').join('');
    el('formula').textContent=visit?'For rise r in mm, use 12r if that fits in 5 m, otherwise 15r up to 10 m.':
      'For rise r in mm, use the greater of '+(chair?'15':'12')+'r and 10,000r ÷ (1,000 − r). Maximum rise per flight 500 mm.';
    el('landingGuide').textContent=home?'Allow at least 1,200 mm clear per landing. The model also reserves at least the ramp width for landing length. '+(chair?'The model reserves 1,500 mm square at both ends and each intermediate landing for passing and turning. Check intervals of at most 10 m along the full approach.':'Check entrance and turning space separately.') :
      'Allow 1,200 mm at each end and 1,500 mm between flights. '+(inside?'The model also applies AD K Diagram 2.2, using the ramp width as a minimum landing length. ':'')+'Use 1,800 × 1,800 mm minimum intermediate passing places for three or more flights or restricted visibility.';
    el('domestic').hidden=!home;
    el('publicRails').hidden=home;
    const buttons=[...el('rows').querySelectorAll('button')];
    function select(o){
      const {n,going,mid,breadth,total,ratio,rise,endDepth}=o;
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',shown[i]===o));
      const delta=limit-lengthOf(o);
      const fit=!limit?'':delta<0?fmt(-delta)+' mm too long.':fmt(delta)+' mm spare.';
      el('summary').innerHTML=`<div class="stats"><span>Plan length<strong>${fmt(lengthOf(o))} mm</strong></span><span>Flights<strong>${n}</strong></span><span>Gradient<strong>1:${ratio}</strong></span></div><p><b>${o===best?(fits.length?'Shortest that fits':'Shortest route'):'Alternative'} · ${fmt(height)} mm rise. ${fit}</b></p>`;
      el('notes').textContent=n+(n===1?' flight':' flights')+' of '+metres(going)+' at 1:'+ratio+' · Ramp width '+metres(width)+'. End landings '+metres(endDepth)+' long.'+
        (n>1?' '+(turn?'Return':'Intermediate')+' landings '+metres(mid)+' × '+metres(turn?2*width+gap:breadth)+'.':'');
      el('worked').innerHTML=`<h3>2. Selected flights</h3>
        <p>${fmt(height)} mm ÷ ${n} gives approximately ${tidy(rise)} mm rise per flight. Each flight has a going of ${metres(going)} at 1:${ratio} and a ramp width of ${metres(width)}.</p>
        <h3>3. Add the landings</h3>
        <p>${n} × ${metres(going)} + ${n-1} × ${metres(mid)} intermediate + 2 × ${metres(endDepth)} at the ends = <strong>${metres(total)} in total</strong>.</p>`;
      draw(o,width,height,type,gap);
    }
    buttons.forEach((b,i)=>b.onclick=()=>select(shown[i]));
    select(best);
  }
  document.querySelector('a[href="#method"]').onclick=()=>el('method').open=true;
  el('zoom').onclick=()=>{
    const zoom=el('result').classList.toggle('zoomed');
    el('zoom').setAttribute('aria-pressed',zoom);
    el('zoom').textContent=zoom?'Fit drawings':'Enlarge drawings';
  };
  el('site').oninput=e=>{
    if(e.target.id==='scene'||e.target.id==='dims'){
      const selected=el('rows').querySelector('[aria-pressed=true]');
      if(selected) selected.click();
    } else {
      update();
    }
  };
  el('advanced').oninput=el('site').oninput;
  el('site').onreset=()=>setTimeout(update);
  el('site').onsubmit=e=>e.preventDefault();
  el('print').onclick=()=>window.print();
  update();
})();
