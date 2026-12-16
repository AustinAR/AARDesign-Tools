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
    const planHeight=D+pad*1.4;
    const plan=`<svg role="img" aria-label="Plan. Enter at the left on the lowest lane and follow the arrows uphill." viewBox="${-pad} ${-pad*.7} ${W} ${planHeight}">${defs}
      ${rect(-pad,-pad,W,D+2*pad,'url(#lawn)')}${paving}
      ${shadow(deck,90,125,.17)}${deck}${rect(-pad,-pad,W,D+2*pad,'url(#texture)')}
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
    const top=height+Math.max(1450,W*.055);
    const base=Math.max(280,W*.02);
    const elevation=`<svg role="img" aria-label="Side elevation from the entrance lane. Total rise ${height} millimetres." viewBox="${-pad} ${-top} ${W} ${top+base}">
      ${rect(-pad,-top,W,top+base,'#edf2f2')}${side}
      ${rect(-pad,80,W,base,'url(#lawn)')}${line('M'+(-pad)+' 80h'+W,'#687e58',24)}
      ${rect(-pad,-top,W,top+base,'url(#texture)')}</svg>`;
    el('plan').innerHTML=`<p>Plan <span>${fmt(L)} × ${fmt(D)} mm</span></p>${plan}`;
    el('drawing').innerHTML=`<p>Side elevation <span>${fmt(height)} mm rise</span></p>${elevation}`;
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
  el('site').oninput=update;
  el('site').onreset=()=>setTimeout(update);
  el('site').onsubmit=e=>e.preventDefault();
  el('print').onclick=()=>window.print();
  update();
})();
