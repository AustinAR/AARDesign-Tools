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
    const scene=el('scene').value;
    const indoor=scene==='atrium'||scene==='gallery';
    const park=scene==='park', building=scene==='building';
    const pad = Math.max(scene==='landscape'?1950:2790,L*.105);
    const W = L+2*pad;
    const rect = (x,y,w,h,fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
    const line = (d,stroke='#1c2324',size=42) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${size}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const defs = `<defs>
      <linearGradient id="lawn" x2=".35" y2="1"><stop stop-color="#cdd293"/><stop offset="1" stop-color="#9da96c"/></linearGradient>
      <linearGradient id="slab" x2=".1" y2="1"><stop stop-color="#f6f3ec"/><stop offset="1" stop-color="#ded9ce"/></linearGradient>
      <linearGradient id="face" x2="0" y2="1"><stop stop-color="#aaa99f"/><stop offset=".2" stop-color="#d6d4cb"/><stop offset="1" stop-color="#b3b2a9"/></linearGradient>
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".028" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
      <pattern id="texture" width="1400" height="1400" patternUnits="userSpaceOnUse"><rect width="1400" height="1400" filter="url(#grain)" opacity=".37"/></pattern>
      </defs>`;
    let paving='',deck='',rails='',side='';
    const pitch=width+gap;
    const lane = i => turn ? D-width-i*pitch : (D-width)/2;
    const endLeft=turn && n%2===0;
    const pavement=park?1670:0;
    const footX=-pad+(endLeft?pavement:0);
    const headX=endLeft?-pad+pavement:L-(turn?mid-endDepth:0);
    paving+=rect(footX,lane(0),left-endDepth-footX,width,'url(#paving)');
    paving+=rect(headX,lane(n-1),pad+(turn?left-endDepth:0)-pavement,width,'url(#paving)');
    if(indoor||building) paving='';
    const pieces=[];
    function slab(x,y,w,h,landing=false) {
      const i=Math.floor(pieces.length/2);
      const low=i*rise, high=(i+1)*rise, back=turn && i%2;
      pieces.push({x,y,w,h,landing,z:landing?low:back?high:low,end:landing?low:back?low:high});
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


    // Both views share site coordinates. Reflect the surroundings when the
    // exit is on the left, without reflecting the independent flight geometry.

    const margin=Math.max(park?3900:3500,Math.min(5600,W*.13));
    const planHeight=D+2*margin;
    const top=height+Math.max(4050,W*.115);
    const base=Math.max(280,W*.023);
    const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
    const group=(x,y,body)=>`<g transform="translate(${x} ${y})">${body}</g>`;
    const orient=content=>endLeft?`<g transform="translate(${L} 0) scale(-1 1)">${content}</g>`:content;
    const path=(d,c)=>`<path d="${d}" fill="${c}"/>`;
    const head=L-(turn&&n>2?mid:endDepth);
    let site='',sky='',foreground='';
    // The raised floor wraps around the ramp head. Mirror with the scene
    // so that an even switchback returns to the same end on a higher level.
    function upperFloor(start,edge,cap){
      const lip=lane(n-1)+width;
      const right=L+pad;
      const boundary=`M${start} ${-margin}V-235H${head}V${lip}H${right}`;
      site+=path(boundary+`V${-margin}Z`,'#fff7dd40')+
        path(boundary+`V${D+margin}H${-pad}V${-margin}Z`,'#38363333');
      const wall=`M${start} ${-margin}V-235H${head}`;
      for(const offset of [440,285,145]){
        site+=group(-offset*.48,offset*.52,line(wall,'#31281918',offset));
      }
      site+=line(wall,edge,198)+line(wall,cap,122)+
        line(`M${head} ${lip}H${right}`,edge,96)+
        rect(L,lip+48,pad,115,'#332b2340');
    }
    // Sprite windows in source pixels, with individual transparent gutters.
    const windows=[[0,0,422,410],[442,0,388,400],[839,0,415,396],
      [0,417,445,408],[451,413,374,410],[839,423,415,402],
      [7,840,410,408],[430,854,392,385],[842,840,412,408]];
    function art(id,x,y,size){
      const [u,v,w,h]=windows[id];
      return `<svg aria-hidden="true" overflow="hidden" x="${x-size/2}" y="${y-size/2}" width="${size}" height="${size}" viewBox="${u} ${v} ${w} ${h}"><image href="/brand/ramp-garden.webp" width="1254" height="1254"/></svg>`;
    }
    function tree(x,y,size,z,oak=false){
      site+=shadow(art(oak?0:1,x,y,size),size*.15,size*.17,.19)+art(oak?0:1,x,y,size);
      sky+=art(oak?3:4,x,-z-size*.49,size);
    }
    function bed(x,y,span,z,front=false){
      const count=Math.max(3,Math.min(25,Math.ceil(span/370)));
      for(let i=0;i<count;i++){
        const px=x+span*(i/(count-1)-.5),size=(building?880:1250)+310*Math.sin(i*41+x);
        const offset=(building?100:350)*Math.cos(i*.51)+Math.sin(i*21)*125;
        site+=art(i%3===0?8:2,px,y+offset,size);
        if(!building && i%2===0)site+=art(2,px-135,y+offset-340,size*.82);
        const flowers=art(5,px,-z-size*.31,size*.71);
        if(front) foreground+=flowers;
        else sky+=flowers;
      }
    }
    const patio='url(#paving)';
    const tiles=`<pattern id="paving" patternUnits="userSpaceOnUse" width="1050" height="700">
      ${rect(0,0,1050,700,'#e9e1d2')}${rect(0,0,630,350,'#efe9dc')}
      ${line('M0 0H1050M0 350H1050M630 0V350M290 350V700M0 0V350M1050 0V350','#b8ac99',11)}</pattern>`;
    if(indoor){
      // Internal floor finishes, wall bays and furniture share the ramp axis.
      const timber=scene==='gallery';
      const bay=timber?2700:2200;
      const oak='#b28b66',frame=timber?'#8c735e':'#506369';
      const floor=timber?'#dac5ac':'#e3e4df';
      const joint=timber?'#bd9f815c':'#a6afa980';
      site+=rect(-pad,-margin,W,planHeight,floor);
      for(let y=-margin;y<D+margin;y+=timber?230:900)
        site+=line(`M${-pad} ${y}h${W}`,joint,13);
      if(!timber) for(let x=-pad;x<L+pad;x+=900)
        site+=line(`M${x} ${-margin}v${planHeight}`,joint,14);
      upperFloor(-pad*.62,frame,timber?'#efcfaa':'#f6fbfc');
      site+=rect(-pad,-margin,W,330,frame)+rect(-pad,D+margin-240,W,240,frame);
      sky+=rect(-pad,-top,W,top+base,timber?'#ede5d8':'#c8d9da');
      for(let x=-pad;x<L+pad;x+=bay){
        site+=rect(x,-margin,230,470,frame);
        if(timber){
          const colour=['#467575','#be7857','#c5a76c'][Math.floor((x+pad)/bay)%3];
          site+=rect(x+550,-margin+330,1550,105,'#775f4c');
          sky+=rect(x,-top,40,top,oak)+rect(x+550,-height-2190,1550,1380,'#655449')+
            rect(x+595,-height-2145,1460,1290,'#fffdf7')+
            rect(x+730,-height-2010,1190,1020,'#dfd2b9')+
            circle(x+1325,-height-1500,402,colour);
        }else{
          site+=path(`M${x+230} ${-margin+330}h1850l-840 2360h-1850Z`,'#ffffff64');
          sky+=path(`M${x} ${-top}h${bay}l-${bay} 2890Z`,'#ffffff8a')+
            rect(x,-top,95,top,frame)+rect(x,-height-2440,bay,75,frame);
        }
      }
      const seats=Math.min(6,Math.max(1,Math.floor(L/4700)));
      for(let j=0;j<seats;j++){
        const x=L*(j+.5)/seats;
        site+=rect(x-995,-2240,1990,690,'#56463328')+rect(x-1030,-2340,1940,660,'#8e7256');
        for(let k=0;k<6;k++) site+=rect(x-1000,-2310+100*k,1880,84,'#d0a577');
        sky+=rect(x-1030,-height-490,1940,110,oak)+rect(x-920,-height-380,90,380,frame)+rect(x+700,-height-380,90,380,frame);
        if(!timber){
          site+=circle(x+1430,-2010,400,frame)+art(8,x+1430,-2010,1070);
          sky+=rect(x+1090,-height-535,680,535,frame)+art(5,x+1430,-height-975,1160);
        }
      }
      sky+=rect(-pad,-height,W,height+90,floor)+line(`M${-pad} ${-height}h${W}`,frame,38);
    }else if(building){
      // Stone plaza and a skewed building line keep the measured deck on axis.
      site+=rect(-pad,-margin,W,planHeight,patio);
      site+=path(`M${-pad} ${-margin}h${W}v250L${-pad} ${-margin+830}Z`,'#948779');
      site+=line(`M${-pad} ${-margin+920}L${L+pad} ${-margin+350}`,'#655c5240',180);
      sky+=rect(-pad,-top,W,top+base,'#c49776');
      for(let y=-top;y<0;y+=185) sky+=line(`M${-pad} ${y}h${W}`,'#efdcc9',14);
      for(let x=-pad;x<L+pad;x+=2490){
        sky+=rect(x,-top+410,1920,top,'#455d63')+rect(x+60,-top+480,1800,top,'#a0b9bb')+
          path(`M${x+60} ${-top+480}h1800l-1800 2500Z`,'#d7e4e1')+
          line(`M${x+960} ${-top+450}V0M${x} ${-top+1530}h1920`,'#405157',64);
      }
      const count=Math.min(3,Math.max(1,Math.floor((L+pad)/5900)));
      const start=L+pad-count*2800-700;
      upperFloor(start,'#796b59','#e1d3bf');
      sky+=rect(start,-height,L+pad-start,height+100,'#c0ab93');
      for(let i=0;i<count;i++){
        const x=L+pad-2240-i*2800, y=-margin*.49;
        let chairs=circle(0,0,510,'#a0764d');
        for(let j=0;j<4;j++) chairs+=`<g transform="rotate(${90*j})">${rect(-205,670,410,405,'#725841')}${rect(-182,670,364,332,'#dfc9a3')}</g>`;
        site+=group(x,y,shadow(chairs,90,85,.18)+chairs+shadow(art(6,0,0,1850),320,355,.24)+art(6,0,0,1850));
        let furniture=rect(-24,-2150,48,2150,'#574235')+rect(-535,-780,1070,80,'#896446');
        for(const dx of [-920,510]) furniture+=rect(dx,-510,410,70,'#654536')+
          line(`M${dx} 0v-850h400v850`,'#634933',55);
        for(let j=0;j<8;j++) furniture+=path(`M0 -2460L${j*290-1160} -1940h292Z`,j%2?'#e3cfaa':'#ae9570');
        sky+=group(x,-height,furniture);
      }
      const span=start+pad;
      for(let i=0;i<Math.floor(span/3350);i++){
        const x=-pad+1500+i*3350;
        site+=rect(x-1250,-2250,2500,1370,'#796c52');
        bed(x,-1550,1760,0);
        if(i%2===0) tree(x-440,-1800,3020,0);
      }
      sky+=rect(start,-height-440,head-start,440,'#a7896c')+
        rect(start,-height-500,head-start,85,'#756a60');
      const spanBed=Math.min(L*.52,7500), bx=L*.45, by=D+margin*.66;
      site+=rect(bx-spanBed/2-645,by-796,spanBed+1290,1592,'#aa9276')+
        rect(bx-spanBed/2-566,by-715,spanBed+1132,1430,'#654d37');
      bed(bx,by,spanBed,40,true);
      foreground+=rect(bx-spanBed/2-645,-75,spanBed+1290,170,'#84674c')+
        rect(bx-spanBed/2-645,-100,spanBed+1290,50,'#af997d');
    }else if(park){
      // A broad crest ends at the upper terrace. Keep the lower lawn level.
      const garden=Math.min(3200,W*.31);
      const centre=L+pad-1840-garden/2;
      const crest=centre-garden/2-160;
      const slope=Math.min(9000,W*.44);
      const bank=`M${crest-slope*.55} ${-margin}Q${crest-slope*.17} ${-margin*.74} ${crest} 0`;
      site+=`<defs><linearGradient id="hill" x1="0" x2="1" y1="0" y2="0">
        <stop stop-color="#435229" stop-opacity="0"/><stop offset=".48" stop-color="#4f5b25" stop-opacity=".21"/>
        <stop offset=".88" stop-color="#f4ec9a" stop-opacity=".19"/><stop offset="1" stop-color="#f3edb0" stop-opacity="0"/></linearGradient></defs>
        <g transform="translate(${crest-slope} 0) skewX(13)">${rect(0,-margin,slope,margin,'url(#hill)')}</g>`;
      for(const offset of [-.44,-.31,-.18]) site+=group(offset*slope,0,line(bank,'#68633736',11));
      site+=rect(L+pad-1670,-margin,1670,planHeight,patio)+rect(L+pad-740,-margin,740,planHeight,'#94928b');
      for(const dx of [590,490])site+=rect(L+pad-dx,-margin,30,planHeight,'#f0d786');
      site+=rect(crest+160,-margin+950,garden,margin-1240,patio)+rect(centre,-1800,L+pad-1660-centre,780,patio);
      const table=art(7,centre,-margin*.455,Math.min(2100,garden*.76));
      site+=shadow(table,100,125,.25)+table;
      const hill=`M${-pad} 0H${crest-slope*1.25}C${crest-slope*(5/6)} 0 ${crest-slope*(5/12)} ${-height} ${crest} ${-height}H${L+pad}`;
      sky+=path(hill+'V110H-'+pad+'Z','#a7b875')+line(hill,'#7b914d',42);
      sky+=group(centre,-height,rect(-920,-790,1840,100,'#9d754e')+rect(-1090,-480,2180,95,'#a57b55')+
        line('M-800 0L-480 -710M800 0L480 -710','#7e5636',90));
      const oakX=-pad+W*.197;
      // Root the oak into the same ground profile as the hill.
      const t=Math.max(0,Math.min(1,(oakX-crest+slope*1.25)/(slope*1.25)));
      const ground=height*t*t*(3-2*t);
      sky+=rect(oakX-68,-ground-460,136,610,'#756244')+
        `<ellipse cx="${oakX}" cy="${-ground}" rx="530" ry="87" fill="#718450"/>`;
      tree(oakX,-margin*.51,Math.min(4160,W*.32),ground-105,true);
      bed(centre,-margin+520,garden*.72,height);
      if(W>12500) bed(L*.42,-margin+490,Math.min(5100,L*.24),0);
      bed(L*.69,D+margin*.81,Math.min(5100,L*.32),-50,true);
    }else{
      // Limestone coping in plan and coursed stone in elevation.
      const end=head;
      const length=end+pad;
      const wallTop=x=>height*(.24+.76*Math.max(0,Math.min(1,x/end)));
      site+=rect(-pad,-540,length,420,'#827665')+rect(end-370,-margin,370,margin-120,'#c1af8d');
      for(let x=-pad;x<end;x+=600){
        const w=Math.min(600,end-x);
        site+=rect(x,-520,w-12,366,'#e4d3ae')+rect(x,-520,w-12,60,'#fff4cd');
      }
      for(let y=-margin;y<-540;y+=540) site+=rect(end-360,y,340,510,'#e6d5b5');
      for(let j=0;j<height+600;j+=205){
        for(let x=-pad+(j%410?235:0);x<end;x+=490){
          const h=Math.min(193,wallTop(x)+320-j);
          if(h>0)sky+=rect(x,-j-h,Math.min(477,end-x),h,['#c0a67c','#dac69e','#b9a688'][Math.abs(Math.floor(x/490))%3]);
        }
      }
      sky+=rect(end,-height,L+pad-end,height+110,'#b0bf8b');
      sky+=line(`M${-pad} ${-wallTop(-pad)-330}H0L${end} ${-height-330}`,'#8b805d',72);
      site+=rect(end-2,-margin,L+pad-end+2,margin+lane(n-1)+width,patio);
      for(const u of [.18,.255]){
        const x=-pad+length*u;
        tree(x,-margin*.57,Math.min(3010,W*.23),wallTop(x)+300);
      }
      bed(-pad+length*.55,-margin*.74,length*.43,height*.83);
      bed(-pad+length*.39,-margin*.4,length*.17,height*.59);
      bed(-pad+length*.87,-margin*.77,length*.16,height*.93);
      if(length>10500) bed(-pad+length*.81,-margin*.34,length*.12,height);
      bed(L*.72,D+margin*.64,L*.28,-55,true);
      bed(L*.14,D+margin*.62,L*.15,-55,true);
      for(let i=0;i<4;i++){
        site+=line(`M${-pad} ${D+750+i*260}q${W*.24} -570 ${W*.5} 0t${W*.5} -80`,'#626a4440',12);
      }
    }
    site=orient(site);
    // Carry the upper path horizontally beyond the head landing.
    sky=orient(sky+rect(L,-height,pad,height+85,building||indoor?'#b4a491':'#a2ad77')+
      line(`M${L} ${-height}h${pad}`,'#867a62',55));
    foreground=orient(foreground);
    const plan=`<svg role="img" aria-label="Plan. Enter at the left on the lowest lane." viewBox="${-pad} ${-margin} ${W} ${planHeight}">${defs}<defs>${tiles}</defs>
      ${rect(-pad,-margin,W,planHeight,'url(#lawn)')}${site}${paving}
      ${turn?'':shadow(deck,90,125,.23)}${deck}${rect(-pad,-margin,W,planHeight,'url(#texture)')}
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
    if(!building&&!indoor){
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
      const f=Math.min(W/48,pad*.177,(top-160)/(1.18*(n+1)));
      const x=L+pad*.31;
      const tick=y=>line(`M${L} ${y}H${x}m${-f*.15} ${f*.15}l${f*.3} ${-f*.3}`,'#183944',f*.06);
      let labels=tick(0);
      for(let i=1;i<=n;i++){
        const level=height*i/n;
        const y=-level, baseline=-Math.max(level,i*f*1.16);
        labels+=tick(y)+line(`M${x} ${y}L${x+f*.55} ${baseline}`,'#315464',f*.045)+
          `<text x="${x+f*.69}" y="${baseline+f*.32}" font-size="${f}" fill="#183944">${Math.round(level)}</text>`;
      }
      riseDim=`<g class="rise-dim">${rect(L+pad*.025,-top,pad*.975,top+base,'#f6f8eff0')}
        ${line(`M${x} 0v-${height}`,'#183944',f*.06)}${labels}</g>`;
    }
    const elevation=`<svg role="img" aria-label="Side elevation from the entrance lane. Total rise ${height} millimetres." viewBox="${-pad} ${-top} ${W} ${top+base}">
      ${rect(-pad,-top,W,top+base,'#fffefb')}<g opacity=".37">${sky}</g>${turn?'':shadow(side,55,50,.08)}${side}
      ${rect(-pad,80,W,base,building||indoor?'#b9b5ab':'url(#lawn)')}${line('M'+(-pad)+' 80h'+W,indoor||building?'#897c70':'#687e58',24)}
      ${rect(-pad,-top,W,top+base,'url(#texture)')}${grass}<g opacity=".76">${foreground}</g>${riseDim}</svg>`;
    function sheet(view,depth,front){
      const normal=Math.round(480*W/depth);
      const zoom=Math.max(880,Math.ceil(W/24));
      return `<div class="viewport" tabindex="0" role="region" aria-label="${front?'Elevation':'Plan'} drawing"><div class="sheet" style="--normal:${normal}px;--zoom:${zoom}px">${view}${dimensions(front)}</div></div>`;
    }
    const canvas=el('orbit');
    if(canvas){
      canvas.layout={L,D,height,width,mid,turn,n,scene,endLeft,pieces};
      canvas.dispatchEvent(new Event('layoutchange'));
    }
    el('plan').innerHTML=`<p>Plan <span>${fmt(L)} × ${fmt(D)} mm</span></p>${sheet(plan,planHeight,false)}`;
    el('drawing').innerHTML=`<p>Side elevation <span>${fmt(height)} mm rise</span></p>${sheet(elevation,top+base,true)}${el("dims").checked&&n>1?`<small>Landing levels (mm) · ${Array.from({length:n},(_,i)=>Math.round(height*(i+1)/n)).join(" · ")}</small>`:""}`;
  }

  const outside=el('outsideScenes'), indoors=el('insideScenes');
  function update() {
    const type=el('type').value, turn=type==='switch';
    const {home,visit,chair,shared,inside,minimum,source,page,section}=rules();
    const allowInternal=inside||(home&&!visit);
    // Detached groups stay out of native mobile pickers as well.
    const scene=el('scene');
    if(inside) outside.remove();
    else if(!outside.parentNode) scene.prepend(outside);
    if(!allowInternal) indoors.remove();
    else if(!indoors.parentNode) scene.append(indoors);
    if(!scene.value) scene.selectedIndex=0;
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
    // Nearest 10 or 25 mm mark. Break ties upwards.
    const approx=x=>{
      const a=Math.round(x/10)*10,b=Math.round(x/25)*25;
      const mark=Math.abs(a-x)===Math.abs(b-x)?Math.max(a,b):Math.abs(a-x)<Math.abs(b-x)?a:b;
      return mark && mark!==x?'≈ '+fmt(mark):fmt(x);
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
  const views=document.querySelectorAll('.viewbar [aria-controls]');
  for(const button of views) button.onclick=()=>{
    for(const item of views){
      item.setAttribute('aria-pressed',item===button);
      el(item.getAttribute('aria-controls')).classList.toggle('inactive',item!==button);
    }
    el('zoom').hidden=!el('model').classList.contains('inactive');
  };
  el('zoom').onclick=()=>{
    const zoom=el('result').classList.toggle('zoomed');
    el('zoom').setAttribute('aria-pressed',zoom);
    el('zoom').textContent=(zoom?'Fit':'Enlarge')+(views.length?'':' drawings');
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
