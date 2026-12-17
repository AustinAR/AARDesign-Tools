// Orthographic model in millimetres. X along the run, Y towards the viewer, Z up.
(()=>{
  const canvas=document.querySelector('#orbit'),ctx=canvas.getContext('2d');
  const {cos,sin,PI,min,max}=Math;
  const presets=document.querySelectorAll('#views [data-view]');
  const measure=document.querySelector('#measure'),help=document.querySelector('#orbitHelp');
  const orbitHelp=help.textContent;
  let preset='3d',savedCamera=null;
  const dimensioned=()=>preset!=='3d'&&document.querySelector('#dims').checked;
  let angle,tilt,zoom,panX,panY,context=true,mesh,light,frame,timer;
  function reset(){
    angle=preset==='3d'?-.64:0;
    tilt=preset==='3d' ? .62 : preset==='plan' ? PI/2 : 0;
    zoom=1;panX=panY=0}
  reset();
  function build({pieces,L,D,height:H,width,turn,scene,endLeft,n}){
    const faces=[],iron=0x283448,stone=0xf6e7cb,wood=0xd5884e;
    let seed=78;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    function face(a,b,c,colour){
      const [i,j,k]=b.map((v,m)=>v-a[m]),[x,y,z]=c.map((v,m)=>v-a[m]);
      const u=j*z-k*y,v=k*x-i*z,w=i*y-j*x;
      const shade=.76+.31*(-.51*u+.32*v+.8*w)/(Math.hypot(u,v,w)||1);
      faces.push([a,b,c,shade*(colour>>16),shade*(colour>>8&255),shade*(colour&255)]);
    }
    function quad(a,b,c,d,col){face(a,b,c,col);face(c,d,a,col)}
    function box(x,y,z,w,d,h,col,delta=0,slope=0){
      const a=[x,y,z+h],b=[x+w,y,z+h+delta],c=[x+w,y+d,b[2]],e=[x,y+d,a[2]];
      const p=[x,y,z],q=[x+w,y,z+slope],r=[x+w,y+d,z+slope],s=[x,y+d,z];
      quad(a,b,c,e,col);quad(p,q,b,a,col);quad(q,r,c,b,col);
      quad(r,s,e,c,col);quad(s,p,a,e,col);quad(p,s,r,q,col);
    }
    function rail(x,y,z,X,Y,Z){
      const len=Math.hypot(X-x,Y-y);
      if(len<1)return;
      for(const h of [925,510]){
        if(x===X)box(x-26,min(y,Y)-24,z+h-25,52,len+48,50,iron);
        else box(x-24,y-26,z+h-25,len+48,52,50,iron,Z-z,Z-z);
      }
      const count=Math.ceil(len/1450);
      for(let j=0;j<=count;j++){
        const t=j/count;
        box(x+(X-x)*t-25,y+(Y-y)*t-25,z+(Z-z)*t,50,50,930,iron);
      }
    }
    pieces.forEach(({x,y,w,h,z,end,landing},i)=>{
      box(x,y,-110,w,h,z+110,landing?0xead9bd:0xfff5df,end-z);
      if(!landing){
        for(const Y of [y+64,y+h-64]){
          rail(x,Y,z,x+w,Y,end);
          if(i===1)rail(x-300,Y,z,x,Y,z);
          if(i===pieces.length-2){
            const X=endLeft?x:x+w,Z=endLeft?z:end;
            rail(X,Y,Z,X+(endLeft?-300:300),Y,Z);
          }
        }
      }else if(i && i<pieces.length-1){
        if(turn){
          const X=x===0?x+64:x+w-64,J=x===0?x+w:x;
          for(const Y of [y+64,y+h-64])rail(J,Y,z,X,Y,z);
          rail(X,y+64,z,X,y+h-64,z);
          rail(J,y+width-64,z,J,y+h-width+64,z);
        }else for(const Y of [64,D-64]){
          rail(x,Y,z,x+w,Y,z);
          const Y2=Y===64?Y+(D-width)/2:Y-(D-width)/2;
          for(const X of [x,x+w])rail(X,Y,z,X,Y2,z);
        }
      }
    });
    if(!context)return faces;
    const rampFaces=faces.length;
    const garden=scene==='landscape',park=scene==='park',cafe=scene==='building';
    const indoor=!garden&&!park&&!cafe,timber=scene==='gallery';
    const floor=timber?0xe4ac79:indoor?0xa7c7ce:cafe?0xe7c6a4:0x94c46b;
    const pad=2800,back=-3950,right=L+pad,front=D+2350;
    const last=pieces.at(-1);
    const head=endLeft?L-last.x-last.w:last.x;
    const start=indoor?-1500:max(-1750,head-min(7800,L*.43));
    const slab=(x,y,z,w,d,h,c)=>box(endLeft?L-x-w:x,y,z,w,d,h,c);
    const block=(x,y,z,w,d,h,c)=>slab(x-w/2,y-d/2,z,w,d,h,c);
    function crown(x,y,z,r,h,c,sides=8){
      const X=endLeft?L-x:x;
      let prev=[[X,y,z-h]];
      for(const t of [-.55,.14,.72,1]){
        const ring=[];
        for(let i=0;i<sides;i++){
          const a=2*PI*i/sides+t*.4,R=r*Math.sqrt(1-t*t)*(.86+.25*random());
          ring.push([X+R*cos(a),y+R*sin(a),z+h*t]);
        }
        ring.forEach((p,i)=>quad(prev[i]||prev[0],prev[(i+1)%sides]||prev[0],ring[(i+1)%sides],p,c));
        prev=ring;
      }
    }
    function shrub(x,y,z,r){
      crown(x,y,z+r*.45,r,r*.72,[0x348978,0x65ad62,0x388567,0xb3d451][Math.floor(random()*4)],6);
    }
    // A dark recessed foot and a continuous edge give the model a cutaway base.
    slab(-pad+110,back+110,-920,L+2*pad-220,front-back-220,300,0x22324b);
    slab(-pad,back,-665,L+2*pad,front-back,430,indoor?0x51627d:0x956052);
    slab(-pad,back,-238,L+2*pad,front-back,117,indoor?0x8497ac:cafe?0xb38464:0x508359);
    slab(-pad,back,-121,L+2*pad,front-back,105,floor);
    // Continuous raised return along the back, with the upper path open to the last landing.
    slab(start,back,-110,right-start,-back-80,H+110,floor);
    const exit=head+last.w;
    slab(exit,-80,-110,right-exit,last.y+80,H+110,floor);
    slab(head,-80,-110,last.w,last.y+80,H+110,floor);
    if(park){
      const run=min(3600,start+pad);
      box(endLeft?L-start:start-run,back,-110,run,-back,110+(endLeft?H:0),floor,endLeft?-H:H);
    }else slab(start,back,-90,140,-back,H+180,stone);
    slab(start,-175,-90,head-start,175,H+180,stone);
    const first=pieces[0];
    box(-pad,first.y,-45,pad+first.x,first.h,45,stone);
    slab(exit,last.y,-110,right-exit,last.h,H+110,stone);
    if(indoor||cafe){
      const spacing=timber?360:970;
      const trim=timber?0x764838:0x22405a;
      slab(-pad,back-60,H+3100,L+2*pad,365,210,trim);
      slab(-pad,back+150,H+2990,L+2*pad,95,110,0xffce86);
      for(let y=back+spacing;y<front;y+=spacing){
        slab(-pad,y,-16,L+2*pad,12,3,0x998f80);
        if(y< -175)slab(start,y,H,right-start,12,3,0x998f80);
      }
      for(let x=-pad;x<right;x+=timber?2400:850){
        slab(x,back,-16,12,front-back,3,0x998f80);
        if(x>start)slab(x,back,H,12,-back-175,3,0x998f80);
      }
      for(let x=-pad;x<right;x+=2400){
        const w=min(2400,right-x);
        slab(x,back,-90,w,150,H+3230,timber?0xffdfad:cafe?0xd77c56:0x37647d);
        slab(x,back+145,0,125,118,H+3110,trim);
        if(w<700)continue;
        if(timber){
          slab(x+300,back+155,H+900,w-600,65,1490,wood);
          slab(x+345,back+220,H+945,w-690,20,1400,0xfff8ec);
          if(w>1450){
            const warm=random()>.5;
            slab(x+520,back+242,H+1120,w-1040,16,1050,warm?0x458e99:0xd86b51);
            slab(x+w*.54,back+260,H+1650,265,12,265,0xffd269);
            slab(x+520,back+275,H+1120,w-1040,15,290,0x34526b);
            slab(x+w*.5-255,back+160,H+2610,510,270,100,trim);
            slab(x+w*.5-215,back+210,H+2560,430,180,55,0xffe886);
          }
        }else{
          const sill=cafe?650:120;
          slab(x+160,back+151,H+sill,w-270,35,2880-sill,cafe?0x43647b:0x76b4c9);
          slab(x+140,back+178,H+sill-75,w-230,180,95,stone);
          slab(x+160,back+190,H+2310,w-270,30,540,cafe?0xffc267:0xacdee4);
          if(cafe && x+2000<start){
            for(let j=0;j<8;j++){
              const colour=j%2?0xffe6b5:0xb83434;
              slab(x+80+j*280,back+220,H+2590,280,770,156,colour);
              slab(x+80+j*280,back+920,H+2430,280,80,176,colour);
            }
            slab(x+365,back+215,H+135,1600,420,400,0x9e533a);
            for(let j=0;j<5;j++)shrub(x+550+j*315,back+455,H+540,245);
          }
          slab(x+w/2,back+185,H,54,50,2970,iron);
          slab(x,back+185,H+2240,w,55,55,iron);
        }
      }
    }
    if(indoor){
      // A reception console and a pair of tall potted plants frame the lower lobby.
      const desk=min(2860,L*.38);
      block(L*.5,D+1290,0,desk,740,780,timber?0x774637:0x30627a);
      block(L*.5,D+1290,780,desk+105,830,100,stone);
      block(L*.5,D+1010,880,115,135,320,iron);
      block(L*.5,D+1040,1080,620,85,385,iron);
      block(L*.5,D+1090,1110,545,20,312,0x71cbd1);
      for(const x of [L*.5-desk*.5-560,L*.5+desk*.5+560]){
        block(x,D+1270,0,560,560,590,0xcd7043);
        block(x,D+1270,550,640,640,100,0xf69e65);
        for(let j=-1;j<=1;j++)crown(x+165*j,D+1270,1010,225,640-175*Math.abs(j),
          j===0?0x24765d:0x5ba053,5);
      }
    }
    if(indoor||park){
      for(let x=start+1450;x<head+900;x+=3850){
        for(const dx of [-690,690])block(x+dx,-1880,H,110,530,440,iron);
        for(let j=0;j<5;j++)block(x,-2110+j*120,H+440,1880,109,72,wood);
        if(park){
          block(x,-2880,H+735,1900,760,100,wood);
          block(x-230,-2880,H+835,680,765,27,0xdc4e39);
          block(x+380,-2920,H+835,160,160,290,0xffdd85);
          for(const dx of [-650,650])block(x+dx,-2880,H,120,490,740,wood);
        }else{
          block(x+1380,-2000,H,580,580,670,stone);
          shrub(x+1380,-2000,H+660,490);
        }
      }
    }
    if(cafe){
      for(let x=right-1560;x>start+1220;x-=2870){
        block(x,-1920,H,140,140,2400,iron);
        block(x,-1920,H+730,1030,1030,86,wood);
        for(const dx of [-840,840]){
          block(x+dx,-1920,H,445,480,450,wood);
          block(x+dx*1.23,-1920,H+450,56,480,410,wood);
        }
        for(let j=0;j<10;j++){
          const point=a=>[endLeft?L-x-1230*cos(a):x+1230*cos(a),-1920+1230*sin(a),H+2070];
          face(point((j+Number(endLeft))*PI/5),point((j+Number(!endLeft))*PI/5),[endLeft?L-x:x,-1920,H+2540],j%2?0xffedc0:0xe34c40);
        }
      }
    }
    if(park){
      // A little noticeboard stands back from the picnic terrace.
      const sign=right-1550;
      for(const dx of [-490,490])block(sign+dx,-995,H,112,140,1670,wood);
      block(sign,-995,H+820,1320,180,860,wood);
      block(sign,-898,H+895,1170,36,695,0x29575a);
      block(sign-220,-862,H+1030,340,36,450,0xffecbb);
      block(sign+206,-862,H+1140,350,36,265,0xe69345);
      block(sign,-995,H+1660,1470,390,132,0x9a4536);
    }
    if(!indoor){
      const tx=-pad+max(1510,min(3400,(start+pad)*.44));
      const ground=tx>=start?H:park?H*max(0,1-(start-tx)/min(3600,start+pad)):0;
      // Tiered evergreen silhouettes and a broad deciduous canopy.
      function pine(x,y,z,h){
        block(x,y,z,210,210,h*.55,0x814338);
        for(let k=0;k<3;k++){
          const r=h*(.265-k*.046),base=z+h*(.17+.21*k);
          const X=endLeft?L-x:x;
          const point=a=>[X+r*cos(a),y+r*sin(a),base];
          for(let j=0;j<7;j++)face(point(j*2*PI/7),point((j+1)*2*PI/7),
            [X,y,base+h*.46],[0x196456,0x23836b,0x49a977][k]);
        }
      }
      if(!cafe){
        block(tx,-2050,0,380,380,2870+ground,0x844635);
        for(let i=0;i<6;i++)crown(tx+765*sin(i*PI/3),-2050+710*cos(i*PI/3),
          ground+2650+random()*470,925,1020,i%2?0xf5ac39:0xe78331,7);
        crown(tx,-2050,ground+3580,1190,1100,0xffbf45,7);
        pine(right-1010,-2800,H,3030);
        pine(right-2040,-3030,H,2010);
        if(garden&&start-tx>3900)pine(tx+2410,-2920,0,2660);
      }
      // Bollards sit beside the paths, outside the ramp footprint.
      for(const [x,y,z] of [[right-785,-640,H],[-pad+625,D+830,0]]){
        block(x,y,z,320,320,150,iron);
        block(x,y,z+140,195,195,670,iron);
        block(x,y,z+805,234,234,225,0xffde80);
        block(x,y,z+1030,280,280,95,iron);
      }
      for(let x=-1400;x<L+1000;x+=665){
        if(sin(x/1160)<-.22)continue;
        if(cafe)block(x,D+1460,0,670,920,370,0xaa593d);
        shrub(x,D+1370+random()*240,cafe?310:0,330+random()*210);
        if(!cafe)for(let k=0;k<3;k++)
          crown(x+random()*400,D+1740+random()*220,190+random()*110,115,136,k%2?0xffea92:0xe35e66,4);
        if(!park&&(garden||x<start-480))shrub(x,-3020,x>start?H:0,430+random()*330);
      }
      if(garden)for(let x=start+400;x<right-450;x+=690){
        crown(x,-1540+random()*450,H+210,535,300+random()*330,0xa09e94,6);
        shrub(x,-2020,H,520);
      }
    }
    // Cut away foreground planting and furniture in the entrance elevation.
    if(preset==='elevation'){
      return faces.filter((tri,i)=>{
        if(i<rampFaces)return true;
        if(tri[0][1]>D && tri[1][1]>D && tri[2][1]>D && tri[0][2]>=-16)return false;
        for(let j=3;j<6;j++)tri[j]=tri[j]*.38+132;
        return true;
      });
    }
    return faces;
  }
  // Depth-buffered triangles keep overlapping rails and return flights in order.
  // A second orthographic projection from the sun supplies the shadow map.
  function project(w,h,a,t,scale=1,dx=0,dy=0,gutter=0,foot=0){
    const u=cos(a),v=sin(a),c=cos(t),s=sin(t);
    let l=Infinity,r=-Infinity,b=-Infinity,f=Infinity;
    for(const tri of mesh)for(let j=0;j<3;j++){
      const [x,y,z]=tri[j],X=u*x-v*y,Y=s*(v*x+u*y)-c*z;
      l=min(l,X);r=max(r,X);f=min(f,Y);b=max(b,Y);
    }
    const k=.92*scale*min((w-gutter)/(r-l),(h-foot)/(b-f)),ox=w*(.5+dx)-gutter/2-k*(l+r)/2,oy=h*(.5+dy)-foot/2-k*(b+f)/2;
    const depth=new Float32Array(w*h).fill(-Infinity);
    function point([x,y,z]){
      const d=v*x+u*y;
      return [ox+k*(u*x-v*y),oy+k*(s*d-c*z),c*d+s*z];
    }
    return {depth,point,w,h,k,oy,c,s,bottom:oy+k*b};
  }
  function render(view,pixels){
    const {point,depth,w,h}=view;
    for(const tri of mesh){
      const [x,y,z]=point(tri[0]),[X,Y,Z]=point(tri[1]),[p,q,r]=point(tri[2]);
      const det=(X-x)*(q-y)-(Y-y)*(p-x);
      if(Math.abs(det)<.00001)continue;
      const left=max(0,Math.ceil(min(x,X,p))),right=min(w-1,max(x,X,p));
      const top=max(0,Math.ceil(min(y,Y,q))),bottom=min(h-1,max(y,Y,q));
      if(left>right||top>bottom)continue;
      let A,B,C;
      if(pixels){A=light.point(tri[0]);B=light.point(tri[1]);C=light.point(tri[2])}
      const du=(q-y)/det,dv=(y-Y)/det;
      for(let j=top;j<=bottom;j++){
        let u=(left-x)*du-(j-y)*(p-x)/det,v=(left-x)*dv+(j-y)*(X-x)/det;
        for(let i=left;i<=right;i++,u+=du,v+=dv){
          if(u<0||v<0||u+v>1)continue;
          const index=j*w+i,d=z+u*(Z-z)+v*(r-z);
          // Let later trim win on flush surfaces despite Float32 depth rounding.
          if(d<depth[index]-.03)continue;
          depth[index]=d;
          if(!pixels)continue;
          const m=1-u-v;
          const sx=Math.round(m*A[0]+u*B[0]+v*C[0]),sy=Math.round(m*A[1]+u*B[1]+v*C[1]);
          const shadow=light.depth[sy*light.w+sx]-(m*A[2]+u*B[2]+v*C[2])>1.6/light.k;
          const k=index*4;
          // Warm key light and cool fill keep the cast shadows readable.
          pixels[k]=shadow?tri[3]*.56+8:tri[3];
          pixels[k+1]=shadow?tri[4]*.66+9:tri[4];
          pixels[k+2]=shadow?tri[5]*.76+16:tri[5];
          pixels[k+3]=255;
        }
      }
    }
  }
  function paint(moving){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h||!canvas.layout)return;
    if(!mesh){
      mesh=build(canvas.layout);
      light=project(1150,1150,-.99,.94);
      render(light);
    }
    const ratio=min(moving?.85:2,(moving?850:2000)/w);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    const bitmap=ctx.createImageData(canvas.width,canvas.height);
    const dims=dimensioned();
    const view=project(canvas.width,canvas.height,angle,tilt,zoom,panX,panY,
      dims&&preset==='elevation'?46*ratio:0,dims?42*ratio:0);
    render(view,bitmap.data);
    if(!moving&&preset==='3d'){
      // A short contact shadow at corners and a diffuse shadow under the plinth.
      const {depth,w,h,k}=view,rgba=bitmap.data;
      const r=max(2,Math.round(min(12,105*k)));
      const offsets=[-r,r,-r*w,r*w];
      for(let i=w*r;i<depth.length-w*r;i++){
        const z=depth[i],j=i*4;
        if(z===-Infinity){
          let alpha=0;
          for(let dy=1;dy<=7;dy++){
            const sample=i-dy*r*w;
            if(depth[sample]>-Infinity){
              const zWorld=depth[sample]*view.s-(Math.floor(sample/w)-view.oy)*view.c/k;
              if(zWorld<0)alpha+=(8-dy)*4;
            }
          }
          rgba[j]=6;rgba[j+1]=17;rgba[j+2]=33;rgba[j+3]=alpha;
        }else{
          let occlusion=0;
          for(const offset of offsets){
            const gap=(depth[i+offset]-z)*k/r;
            if(gap>1.6 && gap<11)occlusion+=.09;
          }
          if(occlusion){
            rgba[j]*=1-occlusion;rgba[j+1]*=1-occlusion;rgba[j+2]*=1-.72*occlusion;
          }
        }
      }
    }
    ctx.putImageData(bitmap,0,0);
    if(dims)annotate(view,ratio);
  }
  // Project measured coordinates through the same camera, including pan and zoom.
  function annotate({point,w,h,bottom},scale){
    const {L,n,height,pieces,turn}=canvas.layout;
    const X=x=>point([x,0,0])[0]/scale,Y=z=>point([0,0,z])[1]/scale;
    const base=min(h/scale-12,max(40,bottom/scale+30)),right=w/scale;
    ctx.save();ctx.scale(scale,scale);
    ctx.font='12px system-ui';ctx.fillStyle=ctx.strokeStyle='#193747';
    ctx.lineWidth=1;ctx.textAlign='center';
    function line(x,y,X,Y){
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();
    }
    function label(text,x,y){
      ctx.lineWidth=3;ctx.strokeStyle='#edf3f6';ctx.strokeText(text,x,y);
      ctx.fillText(text,x,y);ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=1;
    }
    const marks=turn?[0,pieces[1].x,pieces[1].x+pieces[1].w,L]:[...pieces.map(p=>p.x),L];
    line(X(0),base,X(L),base);
    marks.forEach((x,i)=>{
      line(X(x)-3,base+4,X(x)+3,base-4);
      if(i){
        const span=x-marks[i-1],size=X(x)-X(marks[i-1]);
        const space=ctx.measureText(String(span)).width+3;
        if(size>space)label(span,X(x)-size/2,base-6);
        else if(i===1)label(span,max(space/2,X(0)),base-6);
        else if(i===marks.length-1)label(span,min(right-space/2,X(L)),base-6);
      }
    });
    if(preset==='elevation'){
      const x=right-39;
      ctx.textAlign='left';
      line(x,Y(0),x,Y(height));
      const step=max(1,Math.ceil(n*16/(base-42)));
      let last=base-22;
      for(let i=0;i<=n;i++){
        const level=height*i/n,y=Y(level);
        if(y<0||y>base-14)continue;
        line(x-4,y,x+3,y);
        if((n-i)%step)continue;
        const offset=min(last,y);
        line(x+3,y,x+7,offset);
        label(Math.round(level),x+8,offset+4);
        last=offset-15;
      }
    }
    ctx.restore();
  }
  function describe(){
    if(!canvas.layout)return;
    const {L,D,n,height,scene}=canvas.layout;
    const name=preset==='3d'?'3D':preset==='plan'?'Plan':'Elevation';
    canvas.setAttribute('aria-label',name+' · '+n+' flights · '+height+' mm rise · '+scene);
    measure.hidden=!dimensioned();
    measure.textContent=preset==='plan'?'Footprint · '+L+' × '+D+' mm':
      'Landing levels (mm) · '+Array.from({length:n+1},(_,i)=>Math.round(i*height/n)).join(' · ');
  }
  for(const button of presets)button.onclick=()=>{
    if(preset==='3d')savedCamera={angle,tilt,zoom,panX,panY};
    preset=button.dataset.view;
    const orbit=preset==='3d';
    canvas.dataset.view=preset;
    for(const b of presets)b.setAttribute('aria-pressed',b===button);
    for(const b of document.querySelectorAll('#model [data-action^="Arrow"]'))b.hidden=!orbit;
    help.textContent=orbit?orbitHelp:'Drag to pan. Pinch or use + and − to zoom. Reset view to fit.';
    reset();
    if(orbit&&savedCamera)({angle,tilt,zoom,panX,panY}=savedCamera);
    mesh=light=null;describe();request();
  };
  function request(moving=false){
    cancelAnimationFrame(frame);clearTimeout(timer);
    frame=requestAnimationFrame(()=>paint(moving));
    if(moving)timer=setTimeout(()=>request(),145);
  }
  canvas.addEventListener('layoutchange',()=>{
    mesh=light=null;
    describe();
    request();
  });
  new ResizeObserver(()=>request()).observe(canvas);
  function adjust(amount){zoom=max(.55,min(5,zoom*amount))}
  function act(key){
    if(preset!=='3d'&&key.startsWith('Arrow')){
      if(key==='ArrowLeft')panX-=.06;
      if(key==='ArrowRight')panX+=.06;
      if(key==='ArrowUp')panY-=.06;
      if(key==='ArrowDown')panY+=.06;
      request();return true;
    }
    switch(key){
      case 'ArrowLeft':angle-=.24;break;
      case 'ArrowRight':angle+=.24;break;
      case 'ArrowUp':tilt=min(1.55,tilt+.13);break;
      case 'ArrowDown':tilt=max(.08,tilt-.13);break;
      case 'Home':reset();break;
      case '+':case '=':adjust(1.25);break;
      case '-':adjust(.8);break;
      case 'context':context=!context;mesh=light=null;break;
      default:return false;
    }
    request();return true;
  }
  for(const button of document.querySelectorAll('#model button'))button.onclick=()=>{
    act(button.dataset.action);
    if(button.dataset.action==='context')button.setAttribute('aria-pressed',context);
  };
  canvas.onkeydown=e=>{if(act(e.key))e.preventDefault()};
  const pointers=new Map();
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);
  };
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>pointers.delete(e.pointerId);
  canvas.onpointermove=e=>{
    const old=pointers.get(e.pointerId);
    if(!old)return;
    pointers.set(e.pointerId,e);
    const dx=e.clientX-old.clientX,dy=e.clientY-old.clientY;
    if(pointers.size>1){
      const other=[...pointers.values()].find(p=>p!==e);
      const distance=p=>Math.hypot(other.clientX-p.clientX,other.clientY-p.clientY);
      adjust(distance(e)/max(1,distance(old)));
      panX+=dx/(2*canvas.clientWidth);panY+=dy/(2*canvas.clientHeight);
    }else if(e.shiftKey||preset!=='3d'){
      panX+=dx/canvas.clientWidth;panY+=dy/canvas.clientHeight;
    }else{
      angle+=dx*.009;tilt=max(.08,min(1.55,tilt+dy*.008));
    }
    request(true);
  };
})();
