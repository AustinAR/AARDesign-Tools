(() => {
  const el = id => document.getElementById(id);
  const fmt = n => n.toLocaleString('en-GB', {maximumFractionDigits: 3});

  function options(height, width, blind) {
    const layouts = [];
    const turned = el('type').value !== 'straight';
    for (let n = Math.max(turned ? 2 : 1, Math.ceil(height / 500)); n <= (turned && el('limit').valueAsNumber ? 32 : Math.ceil(height * 6 / 1000) + 1); n++) {
      const rise = height / n;
      // Rearranged in integers so an exact millimetre never rounds up in error.
      let going = Math.ceil(Math.max(12 * height / n, 10000 * height / (1000 * n - height)));
      if ((going === 5000 && rise > 333) || (going === 2000 && rise > 166)) going++;
      const passing = turned || blind || n >= 3;
      const mid = turned ? Math.max(width,1800) : passing ? 1800 : 1500;
      const breadth = passing && n > 1 ? Math.max(width, 1800) : width;
      const total = 2400 + n * going + (n - 1) * mid;
      layouts.push({n, rise, going, mid, breadth, total, ratio: fmt(going / rise)});
    }
    return layouts;
  }

  function footprint(o,width,type,gap) {
    return type==='straight' ? [o.total,o.breadth] :
      [o.going+o.mid+(o.n===2?1200:o.mid),o.n*width+(o.n-1)*gap];
  }

  // Draw in millimetres. View from the entrance side, looking across the lanes.
  function draw(o,width,height,type,gap) {
    const {n,going,mid,rise} = o;
    const turn = type==='switch';
    const [L,D] = footprint(o,width,type,gap);
    const left = turn && n>2 ? mid : 1200;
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
    let paving='',deck='',rails='',arrows='',side='';
    const pitch=width+gap;
    const lane = i => turn ? D-width-i*pitch : (D-width)/2;
    const endLeft=turn && n%2===0;
    paving+=rect(-pad,lane(0),pad+left-1200,width,'#cfcbc0');
    paving+=rect(endLeft?-pad:L-(turn?mid-1200:0),lane(n-1),pad+(turn?left-1200:0),width,'#cfcbc0');
    function slab(x,y,w,h,landing=false) {
      deck+=rect(x,y,w,h,landing?'#e4e1d8':'url(#slab)');
      deck+=line(`M${x} ${y}v${h}M${x+w} ${y}v${h}`,'#898c83',12);
    }
    slab(left-1200,lane(0),1200,width,true);
    for(let i=0;i<n;i++){
      const reverse=turn && i%2;
      const x=turn?left:left+i*(going+mid);
      const y=lane(i),last=i===n-1;
      slab(x,y,going,width);
      const d=last?1200:mid;
      slab(reverse?x-d:x+going,last?y:turn?y-pitch:0,d,last?width:turn?width+pitch:D,true);
      const a=Math.min(220,going/6);
      arrows+=`<g transform="translate(${x+going/2} ${y+width/2}) rotate(${reverse?180:0})">`+
        line(`M${-going*.32} 0H${going*.32}l-${a} -${a*.62}m0 ${a*1.24}l${a} -${a*.62}`,'#406766',26)+'</g>';
      for (const edge of [y+64,y+width-64]){
        const from=turn?(reverse&&last?300:0):(i?0:300);
        const to=turn?(!reverse&&last?300:0):(last?300:mid);
        rails+=line(`M${x-from} ${edge}H${x+going+to}`);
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
      const edge=turn?D*.42:0;
      site+=orient(`<path d="M${L*.45} ${-margin}L${L*.56} ${edge}L${L*.75} ${D+margin}H${L+pad}V${-margin}Z" fill="#e5e5ac" opacity=".23"/>`);
      // Faceted stone along the bank, beyond the ramp surface.
      let bank='',face='';
      const count=Math.ceil(W/1150);
      const joint=i=>-pad+W*(i+(i===0||i===count?0:.25*Math.sin(i*53)))/count;
      for(let i=0;i<count;i++){
        const x=joint(i), w=joint(i+1)-x;
        const y=-margin*(.52+.14*Math.sin(i*4));
        const stone=['#898779','#aba695','#797c73','#99998b'][i%4];
        const h=margin+y, skew=.5+.26*Math.cos(i*14);
        bank+=`<g transform="translate(${x} ${-margin})">
          <path d="M0 0H${w}L${w*.94} ${h*.7}L${w*skew} ${h}L${w*.06} ${h*.86}Z" fill="${stone}"/>
          <path d="M0 0L${w*.62} 0L${w*skew} ${h*.63}L${w*.06} ${h*.86}Z" fill="#fffbe6" opacity=".26"/>
          <path d="M${w} 0L${w*.94} ${h*.7}L${w*skew} ${h}L${w*skew} ${h*.63}Z" fill="#292e26" opacity=".22"/></g>`;
        face+=`<path d="M${x} ${-height}h${w}l-${w*.35} ${height}Z" fill="${stone}"/>`;
      }
      if(!park){
        site+=rect(-pad,-margin,W,margin*.64,'#565e4d')+shadow(bank,70,90,.24)+bank;
      }
      const slope=`M${-pad} 0L${L*.25} 0L${L*.74} ${-height}H${L+pad}`;
      sky+=orient(`<clipPath id="bank"><path d="${slope}V120H${-pad}Z"/></clipPath><g clip-path="url(#bank)">${rect(-pad,-height,W,height+120,park?'#98ae81':'#777969')}${park?'':face}</g>${line(slope,'#6d865c',60)}`);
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
      const lengths=turn?[front?1200:left,going,n===2?1200:mid]:
        [1200,...Array.from({length:n},(_,i)=>[going,i===n-1?1200:mid]).flat()];
      const font=Math.min(W/40, 380);
      let x=turn&&front?left-1200:0, result='';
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

    const plan=`<svg role="img" aria-label="Plan. Enter at the left on the lowest lane and follow the arrows uphill." viewBox="${-pad} ${-margin} ${W} ${planHeight}">${defs}
      ${rect(-pad,-margin,W,planHeight,'url(#lawn)')}${site}${paving}
      ${shadow(deck,90,125,.23)}${deck}${rect(-pad,-margin,W,planHeight,'url(#texture)')}
      ${arrows}${shadow(rails,135,205,.19)}${rails}</svg>`;

    // Project the actual slabs back to front so near concrete obscures far posts.
    for(let i=n-1;i>=0;i--){
      const reverse=turn && i%2, last=i===n-1;
      const x=turn?left:left+i*(going+mid), X=x+going;
      const start=x-(reverse?(last?1200:mid):(i?mid:1200));
      const end=X+(reverse?mid:(last?1200:mid));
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


    const elevation=`<svg role="img" aria-label="Side elevation from the entrance lane. Total rise ${height} millimetres." viewBox="${-pad} ${-top} ${W} ${top+base}">
      ${rect(-pad,-top,W,top+base,'#edf2f2')}${sky}${shadow(side,95,80,.15)}${side}
      ${rect(-pad,80,W,base,building?'#b9b5ab':'url(#lawn)')}${line('M'+(-pad)+' 80h'+W,'#687e58',24)}
      ${rect(-pad,-top,W,top+base,'url(#texture)')}</svg>`;
    function sheet(view,depth,front){
      const normal=Math.round(480*W/depth);
      const zoom=Math.max(880,Math.ceil(W/24));
      return `<div class="viewport" tabindex="0" role="region" aria-label="${front?'Elevation':'Plan'} drawing"><div class="sheet" style="--normal:${normal}px;--zoom:${zoom}px">${view}${dimensions(front)}</div></div>`;
    }
    el('plan').innerHTML=`<p>Plan <span>${fmt(L)} × ${fmt(D)} mm</span></p>${sheet(plan,planHeight,false)}`;
    el('drawing').innerHTML=`<p>Side elevation <span>${fmt(height)} mm rise</span></p>${sheet(elevation,top+base,true)}`;
  }

  function update() {
    const type = el('type').value;
    el('gapField').hidden = el('gap').disabled = type !== 'switch';
    const valid = el('site').checkValidity();
    el('result').hidden = el('compare').hidden = !valid;
    el('status').textContent = valid ? '' : 'Use whole mm. Rise 1–5,000, width 1,500–10,000 and optional length above zero. Divider 0–5,000 mm.';
    if (!valid) return;
    const height = el('rise').valueAsNumber, width = el('width').valueAsNumber;
    const gap = el('gap').valueAsNumber;
    const limit = el('limit').valueAsNumber;
    const layouts = options(height,width,el('blind').checked);
    const lengthOf = o => footprint(o,width,type,gap)[0];
    const fits = layouts.filter(o=>lengthOf(o)<=limit);
    const best = (fits.length ? fits : layouts).reduce((a,b) => a.total <= b.total ? a : b);
    el('rows').innerHTML = layouts.map(o => '<tr><td><button type="button">'+o.n+(o===best?' · Shortest':'')+'</button></td>'+
      [footprint(o,width,type,gap).map(fmt).join(' × '),fmt(o.rise),fmt(o.going),'1:'+o.ratio,o.n===1?'—':(o.n-1)+' × '+fmt(o.mid),limit ? (lengthOf(o)<=limit?'Fits':'Too long') : '—'].map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('');
    let capacity = '';
    if (limit) {
      let low = 0, high = 5000;
      while (low < high) {
        const trial = Math.ceil((low + high) / 2);
        if (options(trial,width,el('blind').checked).some(o => lengthOf(o) <= limit)) low = trial;
        else high = trial - 1;
      }
      capacity = 'Maximum modelled rise within this length: ' + fmt(low) + ' mm' + (low===5000?' (tool limit)':'') + '. ';
    }
    const buttons = [...el('rows').querySelectorAll('button')];
    function select(o) {
      const {n,going,mid,breadth,total,ratio,rise} = o;
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',layouts[i]===o));
      const delta = limit-lengthOf(o);
      const fit = !limit ? '' : delta<0 ? fmt(-delta)+' mm too long.' : fmt(delta)+' mm spare.';
      el('summary').innerHTML = '<div class="stats"><span>Plan length<strong>'+fmt(footprint(o,width,type,gap)[0])+' mm</strong></span><span>Flights<strong>'+n+'</strong></span><span>Gradient<strong>1:'+ratio+'</strong></span></div><p><b>'+(o===best?(fits.length?'Shortest that fits':'Shortest route'):n+' flights')+' · '+fmt(height)+' mm rise. '+fit+'</b></p>';
      el('notes').textContent = 'Each flight rises '+fmt(rise)+' mm over '+fmt(going)+' mm going. Surface width '+fmt(width)+' mm. Both end landings are 1,200 mm long.'+
        (n>1?' Intermediate landings (L × W) '+fmt(mid)+' × '+fmt(breadth)+' mm.':'')+
        (breadth>width?' Widen locally for passing.':'');
      el('status').textContent = capacity + (height>2000?'Provide alternative wheelchair access such as a lift. ':'')+
        (height>300?'Provide clearly signposted steps as well.':'');

      if (type==='switch') el('notes').textContent = el('notes').textContent.split(' Intermediate')[0] +
        ' Return landings '+fmt(mid)+' × '+fmt(2*width+gap)+' mm including the span across the divider.';

      el('worked').innerHTML = `<h3>2. Selected flights</h3>
        <p>${fmt(height)} ÷ ${n} = ${fmt(rise)} mm rise per flight. The minimum modelled going is ${fmt(going)} mm per flight, giving 1:${ratio}.</p>
        <h3>3. Add the landings</h3>
        <p>${n} × ${fmt(going)} mm of going + ${n-1} × ${fmt(mid)} mm intermediate + 2 × 1,200 mm at the ends = <strong>${fmt(total)} mm in total</strong>.</p>`;
      draw(o,width,height,type,gap);
    }
    buttons.forEach((b,i)=>b.onclick=()=>select(layouts[i]));
    select(best);
  }
  document.querySelector('a[href="#method"]').onclick=()=>el('method').open=true;
  el('zoom').onclick=()=>{
    const zoom=el('result').classList.toggle('zoomed');
    el('zoom').setAttribute('aria-pressed',zoom);
    el('zoom').textContent=zoom?'Fit drawings':'Enlarge drawings';
  };
  el('site').oninput=e=>{
    if(e.target.closest('#advanced')){
      const selected=el('rows').querySelector('[aria-pressed=true]');
      if(selected) selected.click();
    } else update();
  };
  el('site').onreset=()=>setTimeout(update);
  el('site').onsubmit=e=>e.preventDefault();
  el('print').onclick=()=>window.print();
  update();
})();
