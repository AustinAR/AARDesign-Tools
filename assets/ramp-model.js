// Orthographic model in millimetres. X along the run, Y towards the viewer, Z up.
(()=>{
  const canvas=document.querySelector('#orbit'),ctx=canvas.getContext('2d');
  const {cos,sin,PI,min,max}=Math;
  let angle,tilt,zoom,panX,panY,context=true,mesh,light,frame,timer;
  function reset(){angle=-.5;tilt=.7;zoom=1;panX=panY=0}
  reset();
  function build({pieces,L,D,height:H,width,turn,scene,endLeft,n}){
    const faces=[],iron=0x243135,stone=0xe4dfd4,wood=0xb88455;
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
      box(x,y,-110,w,h,z+110,landing?0xe6dbca:0xf4f0e7,end-z);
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
    const garden=scene==='landscape',park=scene==='park',cafe=scene==='building';
    const indoor=!garden&&!park&&!cafe,timber=scene==='gallery';
    const floor=timber?0xd3ad86:indoor?0xd4dddc:cafe?0xd6cbb9:0x9cae70;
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
      crown(x,y,z+r*.45,r,r*.72,[0x667f47,0x8b994d,0x5e7857,0xaab766][Math.floor(random()*4)],6);
    }
    slab(-pad,back,-430,L+2*pad,front-back,310,0x93826e);
    slab(-pad,back,-126,L+2*pad,front-back,110,floor);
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
      const spacing=timber?220:850;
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
        slab(x,back,-90,w,150,H+3230,timber?0xf2e9db:cafe?0xc69775:0x547079);
        if(w<700)continue;
        if(timber){
          slab(x+300,back+155,H+900,w-600,65,1490,wood);
          slab(x+345,back+220,H+945,w-690,20,1400,0xfff8ec);
          if(w>1450)slab(x+520,back+242,H+1120,w-1040,16,1050,random()>.5?0x698d8b:0xc37650);
        }else{
          slab(x+85,back+151,H+70,w-170,35,2850,0xb5d2d7);
          slab(x+w/2,back+185,H,54,50,2970,iron);
          slab(x,back+185,H+2240,w,55,55,iron);
        }
      }
    }
    if(indoor||park){
      for(let x=start+1450;x<head+900;x+=3850){
        for(const dx of [-690,690])block(x+dx,-1880,H,110,530,440,iron);
        for(let j=0;j<5;j++)block(x,-2110+j*120,H+440,1880,109,72,wood);
        if(park){
          block(x,-2880,H+735,1900,760,100,wood);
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
          face(point((j+Number(endLeft))*PI/5),point((j+Number(!endLeft))*PI/5),[endLeft?L-x:x,-1920,H+2540],j%2?0xfff7df:0xdba570);
        }
      }
    }
    if(!indoor){
      const tx=-pad+min(3400,(start+pad)*.44);
      const ground=park?H*max(0,1-(start-tx)/min(3600,start+pad)):0;
      if(!cafe){
        block(tx,-2050,0,330,330,2800+ground,0x785938);
        for(let i=0;i<10;i++)crown(tx+720*sin(i*2),-2050+670*cos(i*2),ground+2650+random()*900,970,1080,i%2?0x83984e:0x9dab58);
      }
      for(let x=-1400;x<L+1000;x+=520){
        if(sin(x/1160)<-.22)continue;
        if(cafe)block(x,D+1460,0,525,920,310,0x82624a);
        shrub(x,D+1370+random()*240,cafe?310:0,330+random()*210);
        if(!cafe)for(let k=0;k<5;k++)
          crown(x+random()*400,D+1740+random()*220,190+random()*110,82,105,k%2?0xf2df93:0xa090ba,4);
        if(!park&&(garden||x<start-480))shrub(x,-3020,x>start?H:0,430+random()*330);
      }
      if(garden)for(let x=start+400;x<right-450;x+=690){
        crown(x,-1540+random()*450,H+210,535,300+random()*330,0xb3ad9c,6);
        shrub(x,-2020,H,520);
      }
    }
    return faces;
  }
  // Depth-buffered triangles keep overlapping rails and return flights in order.
  // A second orthographic projection from the sun supplies the shadow map.
  function project(w,h,a,t,scale=1,dx=0,dy=0){
    const u=cos(a),v=sin(a),c=cos(t),s=sin(t);
    let l=Infinity,r=-Infinity,b=-Infinity,f=Infinity;
    for(const tri of mesh)for(let j=0;j<3;j++){
      const [x,y,z]=tri[j],X=u*x-v*y,Y=s*(v*x+u*y)-c*z;
      l=min(l,X);r=max(r,X);f=min(f,Y);b=max(b,Y);
    }
    const k=.92*scale*min(w/(r-l),h/(b-f)),ox=w*(.5+dx)-k*(l+r)/2,oy=h*(.5+dy)-k*(b+f)/2;
    const depth=new Float32Array(w*h).fill(-Infinity);
    function point([x,y,z]){
      const d=v*x+u*y;
      return [ox+k*(u*x-v*y),oy+k*(s*d-c*z),c*d+s*z];
    }
    return {depth,point,w,h,k};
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
          if(d<depth[index])continue;
          depth[index]=d;
          if(!pixels)continue;
          const m=1-u-v;
          const sx=Math.round(m*A[0]+u*B[0]+v*C[0]),sy=Math.round(m*A[1]+u*B[1]+v*C[1]);
          const lit=light.depth[sy*light.w+sx]-(m*A[2]+u*B[2]+v*C[2])>1.6/light.k ? .76 : 1;
          const k=index*4;
          pixels[k]=tri[3]*lit;pixels[k+1]=tri[4]*lit;pixels[k+2]=tri[5]*lit;pixels[k+3]=255;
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
    render(project(canvas.width,canvas.height,angle,tilt,zoom,panX,panY),bitmap.data);
    ctx.putImageData(bitmap,0,0);
  }
  function request(moving=false){
    cancelAnimationFrame(frame);clearTimeout(timer);
    frame=requestAnimationFrame(()=>paint(moving));
    if(moving)timer=setTimeout(()=>request(),145);
  }
  canvas.addEventListener('layoutchange',()=>{
    mesh=light=null;
    const {n,height,scene}=canvas.layout;
    canvas.setAttribute('aria-label',`3D ramp, ${n} flight${n===1?'':'s'}, ${height} mm rise, ${scene}`);
    request();
  });
  new ResizeObserver(()=>request()).observe(canvas);
  function adjust(amount){zoom=max(.55,min(5,zoom*amount))}
  function act(key){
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
    }else if(e.shiftKey){
      panX+=dx/canvas.clientWidth;panY+=dy/canvas.clientHeight;
    }else{
      angle+=dx*.009;tilt=max(.08,min(1.55,tilt+dy*.008));
    }
    request(true);
  };
})();
