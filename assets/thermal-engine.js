function envelopeResult(p){
  const valid=x=>Number.isFinite(x)&&x>0
  const rs=p.layers.map(l=>l.fixed?l.value:l.d/1000/l.value)
  const thickness=p.layers.reduce((s,l)=>s+l.d,0)
  if(!p.layers.length||!p.layers.every(l=>valid(l.d)&&valid(l.value))||
    ![...rs,p.si,p.se,p.target].every(valid)||![p.inside,p.outside,p.rh].every(Number.isFinite)||
    p.rh<=0||p.rh>100||Math.abs(p.inside)>60||Math.abs(p.outside)>60)return {}
  const plain=p.si+p.se+rs.reduce((a,b)=>a+b,0)
  // One full-depth timber path. Keep the temperature profile on the clear path.
  const bridged=p.layers.filter(l=>l.frame!==undefined)
  let upper=plain,lower=plain,timberFace=null
  if(bridged.length){
    const l=bridged[0],i=p.layers.indexOf(l),f=l.frame/100
    if(bridged.length!==1||l.fixed||!valid(l.frame)||f>=1||!valid(l.timber))return {}
    const common=plain-rs[i],wood=l.d/1000/l.timber
    upper=1/((1-f)/plain+f/(common+wood))
    lower=common+1/((1-f)/rs[i]+f/wood)
    timberFace=p.inside-p.si*(p.inside-p.outside)/(common+wood)
    if(upper/lower>1.5)return {outsideScope:true}
  }
  const R=(upper+lower)/2
  const flow=(p.inside-p.outside)/plain
  const temperatures=[p.inside-flow*p.si]
  for(const r of rs)temperatures.push(temperatures.at(-1)-flow*r)
  const g=Math.log(p.rh/100)+17.62*p.inside/(243.12+p.inside)
  const dew=243.12*g/(17.62-g)
  return {rs,R,upper,lower,plain,timberFace,u:1/R,thickness,temperatures,dew}
}
if(typeof module!=='undefined')module.exports=envelopeResult

function requiredDepth(p,i){
  const layer=p.layers[i]
  if(layer.fixed||!envelopeResult(p).u)return null
  function meets(d){
    const layers=p.layers.map((l,j)=>i===j?{...l,d}:l)
    return envelopeResult({...p,layers}).u<=p.target
  }
  // Stop at a project-scale search limit. Unsupported candidates never pass.
  if(!meets(1000))return null
  let low=1,high=1000
  while(low<high){
    const mid=Math.floor((low+high)/2)
    if(meets(mid))high=mid
    else low=mid+1
  }
  return low
}
if(typeof module!=='undefined')module.exports.requiredDepth=requiredDepth
