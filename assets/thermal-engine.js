function envelopeResult(p){
  const valid=x=>Number.isFinite(x)&&x>0
  const rs=p.layers.map(l=>l.fixed?l.value:l.d/1000/l.value)
  const thickness=p.layers.reduce((s,l)=>s+l.d,0)
  if(!p.layers.length||!p.layers.every(l=>valid(l.d)&&valid(l.value))||
    ![...rs,p.si,p.se,p.target].every(valid)||![p.inside,p.outside,p.rh].every(Number.isFinite)||
    p.rh<=0||p.rh>100||Math.abs(p.inside)>60||Math.abs(p.outside)>60)return {}
  const R=p.si+p.se+rs.reduce((a,b)=>a+b,0)
  const flow=(p.inside-p.outside)/R
  const temperatures=[p.inside-flow*p.si]
  for(const r of rs)temperatures.push(temperatures.at(-1)-flow*r)
  const g=Math.log(p.rh/100)+17.62*p.inside/(243.12+p.inside)
  const dew=243.12*g/(17.62-g)
  return {rs,R,u:1/R,thickness,temperatures,dew}
}
if(typeof module!=='undefined')module.exports=envelopeResult
