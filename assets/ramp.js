(() => {
  const el = id => document.getElementById(id);
  const fmt = n => n.toLocaleString('en-GB', {maximumFractionDigits: 3});

  function options(height, width, blind) {
    const layouts = [];
    const turned = el('type').value !== 'straight';
    for (let n = Math.max(turned ? 2 : 1, Math.ceil(height / 500)); n <= Math.ceil(height * 6 / 1000) + 1; n++) {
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

  function draw({n, rise, going, mid, breadth, ratio, total}, width, height) {
    const span = Math.max(480, n * 126 + 112);
    const scale = span / total;
    const centre = 84;
    const depth = w => Math.min(76, w * 0.028);
    const line = (x,y,X,Y,extra='') => '<path d="M'+x+' '+y+'L'+X+' '+Y+'" '+extra+'/>';
    const label = (x,y,t) => '<text x="'+x+'" y="'+y+'" stroke="none" fill="currentColor">'+t+'</text>';
    let plan = "";
    let section = "";
    let x = 0, y = 285;
    section += line(0,y,span,y,'stroke-dasharray="4 5" opacity=".45"');
    for (let i=0; i<=2*n; i++) {
      const flight = i%2 === 1;
      const end = i===0 || i===2*n;
      const length = flight ? going : end ? 1200 : mid;
      const w = flight || end ? width : breadth;
      // Give short segments enough room for dimensions.
      const dx = Math.max(flight ? 88 : 66,length*scale);
      const X = x + dx, Y = y - (flight ? 80/n : 0), m = x+dx/2;
      const d = depth(w);
      plan += '<rect x="'+x+'" y="'+(centre-d/2)+'" width="'+dx+'" height="'+d+'" fill="'+(flight?'#279b9f44':'url(#hatch)')+'"/>';
      if (flight) plan += line(x+8,centre,X-8,centre) + line(X-16,centre-5,X-8,centre) + line(X-16,centre+5,X-8,centre);
      plan += label(m,141,length) + line(x,122,x,128);
      section += line(x,y,X,Y,'stroke-width="3"');
      if (flight) section += label(m,(y+Y)/2+24,'1:'+ratio);
      else section += label(m,y-10,'+'+fmt(Math.floor(i/2)*rise));
      x=X; y=Y;
    }
    const W = x+40;
    plan += label(0,17,"UNFOLDED   /   UP →") + label(x,17,fmt(total)+" overall");
    section += label(0,175,"ELEVATION") + label(x,175,fmt(height)+" rise");
    el('drawing').innerHTML = '<svg role="img" aria-label="Plan and elevation with horizontal lengths and cumulative levels in millimetres" viewBox="-20 0 '+W+' 320" style="min-width:'+W+'px" stroke="currentColor" font-size="13"><defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" opacity=".3"/></pattern></defs><g text-anchor="middle">'+plan+section+'</g></svg>';
    for (const t of el('drawing').querySelectorAll('text')) {
      if (t.getAttribute('x')==='0') t.setAttribute('text-anchor','start');
      if (+t.getAttribute('x')===x) {
        t.setAttribute('text-anchor','end');
        t.setAttribute('x',x);
      }
    }
  }

  function footprint({n, going, mid, breadth},width,type,gap) {
    if (type==='straight') return [2400+n*going+(n-1)*mid,breadth];
    if (type==='switch') return [going+breadth+(n>2?breadth:1200),n*width+(n-1)*gap];
    const leg = count => 1200 + count * going + (count - 1) * mid + breadth;
    return [leg(Math.ceil(n/2)),leg(Math.floor(n/2))];
  }

  function foldedPlan(o, width, type, gap) {
    const target = el('plan');
    target.replaceChildren();
    if (type === 'straight') return;
    const {n, going, mid, breadth} = o;
    const quarter = type === 'quarter';
    const first = Math.ceil(n / 2);

    const inset = (breadth - width) / 2;
    const pitch = width + gap;
    const [length, depth] = footprint(o,width,type,gap);
    const parts = [];
    function rect(x,y,w,h,flight=false) {
      parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${flight?'#289d9d55':'url(#turnHatch)'}" vector-effect="non-scaling-stroke"/>`);
    }
    function flight(x,y,angle) {
      const a = Math.min(going/4,width/4);
      parts.push(`<g transform="translate(${x} ${y}) rotate(${angle})">`);
      rect(0,-width/2,going,width,true);
      parts.push(`<path d="M${a} 0H${going-a}l-${a/2} -${a/2}m0 ${a}l${a/2} -${a/2}" fill="none" stroke-width="2" vector-effect="non-scaling-stroke"/></g>`);
    }
    if (quarter) {
      rect(0,inset,1200,width);
      for (let i=0;i<first;i++) {
        const x = 1200+i*(going+mid);
        flight(x,breadth/2,0);
        if (i<first-1) rect(x+going,0,mid,breadth);
      }
      const corner = length-breadth;
      rect(corner,0,breadth,breadth);
      for (let i=0;i<n-first;i++) {
        const y = breadth+i*(going+mid);
        flight(corner+breadth/2,y,90);
        if (i<n-first-1) rect(corner,y+going,breadth,mid);
      }
      rect(corner+inset,depth-1200,width,1200);
    } else {
      const left = n>2 ? breadth : 1200;
      rect(left-1200,0,1200,width);
      for (let i=0;i<n;i++) {
        const y = i*pitch;
        flight(left+(i%2?going:0),y+width/2,i%2?180:0);
        const last = i===n-1, d = last ? 1200 : breadth;
        rect(i%2?left-d:left+going,y,d,last?width:width+pitch);
      }
    }
    const name = quarter ? 'Quarter-turn after flight '+first : 'Switchback · '+fmt(gap)+' mm divider';
    target.innerHTML = `<p>${name} · ${fmt(length)} × ${fmt(depth)} mm footprint</p>
      <svg viewBox="-60 -60 ${length+120} ${depth+120}" role="img" aria-label="${name}. Scaled plan starting at the upper left. Arrows show ascent." stroke="currentColor">
      <defs><pattern id="turnHatch" width="150" height="150" patternUnits="userSpaceOnUse"><path d="M0 150L150 0" opacity=".35" stroke-width="18"/></pattern></defs>
      ${parts.join('')}</svg><small>Scaled plan · Start at upper left · Arrows point uphill · Hatched landings</small>`;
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
    const best = layouts.reduce((a,b) => a.total <= b.total ? a : b);
    el('rows').innerHTML = layouts.map(o => '<tr><td><button type="button">'+o.n+(o===best?' · Shortest':'')+'</button></td>'+
      [footprint(o,width,type,gap).map(fmt).join(' × '),fmt(o.rise),fmt(o.going),'1:'+o.ratio,o.n===1?'—':(o.n-1)+' × '+fmt(o.mid),fmt(o.total),fmt(o.total-best.total)].map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('');
    let capacity = '';
    if (limit) {
      let low = 0, high = 5000;
      while (low < high) {
        const trial = Math.ceil((low + high) / 2);
        if (options(trial,width,el('blind').checked).some(o => o.total <= limit)) low = trial;
        else high = trial - 1;
      }
      capacity = 'Maximum modelled rise within this length: ' + fmt(low) + ' mm' + (low===5000?' (tool limit)':'') + '. ';
    }
    const buttons = [...el('rows').querySelectorAll('button')];
    function select(o) {
      const {n,going,mid,breadth,total,ratio,rise} = o;
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',layouts[i]===o));
      const delta = limit-total;
      const fit = !limit ? '' : delta<0 ? fmt(-delta)+' mm too long.' : fmt(delta)+' mm spare.';
      el('summary').innerHTML = '<div class="stats"><span>Unfolded length<strong>'+fmt(total)+' mm</strong></span><span>Flights<strong>'+n+'</strong></span><span>Gradient<strong>1:'+ratio+'</strong></span></div><p><b>'+(o===best?'Shortest layout':fmt(total-best.total)+' mm longer than shortest')+' · '+fmt(height)+' mm rise. '+fit+'</b></p>';
      el('notes').textContent = 'Each flight rises '+fmt(rise)+' mm over '+fmt(going)+' mm going. Surface width '+fmt(width)+' mm. Both end landings are 1,200 mm long.'+
        (n>1?' Intermediate landings (L × W) '+fmt(mid)+' × '+fmt(breadth)+' mm.':'')+
        (breadth>width?' Widen locally for passing.':'');
      el('status').textContent = capacity + (height>2000?'Provide alternative wheelchair access such as a lift. ':'')+
        (height>300?'Provide clearly signposted steps as well.':'');

      if (type==='switch') el('notes').textContent = el('notes').textContent.split(' Intermediate')[0] +
        ' Return landings '+fmt(mid)+' × '+fmt(2*width+gap)+' mm including the span across the divider.';
      foldedPlan(o,width,type,gap);
      el('worked').innerHTML = `<h3>2. Selected flights</h3>
        <p>${fmt(height)} ÷ ${n} = ${fmt(rise)} mm rise per flight. The minimum modelled going is ${fmt(going)} mm per flight, giving 1:${ratio}.</p>
        <h3>3. Add the landings</h3>
        <p>${n} × ${fmt(going)} mm of going + ${n-1} × ${fmt(mid)} mm intermediate + 2 × 1,200 mm at the ends = <strong>${fmt(total)} mm unfolded</strong>.</p>`;
      draw(o,width,height);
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
