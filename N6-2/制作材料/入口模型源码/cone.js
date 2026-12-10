/* Geometry is normalized by the selected shell radius a. No DOM dependencies. */
'use strict';
const ShellCone = (() => {
  const dot = (a,b) => a.reduce((s,x,i)=>s+x*b[i],0);
  const norm = a => Math.hypot(...a);
  const unit = a => { const n=norm(a); if(!n)throw new RangeError('Direction must be nonzero');return a.map(x=>x/n); };
  function pair(q, direction) {
    if(!Number.isFinite(q)||q<0||q>=1)throw new RangeError('The point must be strictly inside the shell');
    if(!direction.every(Number.isFinite))throw new RangeError('Invalid direction');
    const d=unit(direction),h=Math.sqrt(1-q*q+q*q*d[0]*d[0]);
    const sA=h-q*d[0],sB=h+q*d[0];
    const a=d.map((x,i)=>(i===0?q:0)+sA*x),b=d.map((x,i)=>(i===0?q:0)-sB*x);
    // Per unit solid angle; differential surface area / a², not finite patch area.
    const areaA=sA*sA/h,areaB=sB*sB/h;
    const gA=areaA/(4*Math.PI*sA*sA),gB=areaB/(4*Math.PI*sB*sB);
    return {d,a,b,sA,sB,cosAlpha:h,areaA,areaB,gA,gB,
      fa:d.map(x=>x*gA),fb:d.map(x=>-x*gB),near:sA<=sB?'a':'b'};
  }
  function direction(theta,phi){return [Math.cos(theta),Math.sin(theta)*Math.cos(phi),Math.sin(theta)*Math.sin(phi)];}
  function angles(d){d=unit(d);return {theta:Math.acos(Math.max(-1,Math.min(1,d[0]))),phi:Math.atan2(d[2],d[1])};}
  // An exact ray/sphere intersection on either branch of a reverse cone.
  function hit(q,d,sign=1){d=unit(d);const c=sign*d[0],s=-q*c+Math.sqrt(1-q*q+q*q*c*c);return d.map((x,i)=>(i===0?q:0)+sign*s*x);}
  function outline(q,d,width=.085,count=64){
    d=unit(d);const ref=Math.abs(d[0])<.85?[1,0,0]:[0,1,0];
    const e=unit([d[1]*ref[2]-d[2]*ref[1],d[2]*ref[0]-d[0]*ref[2],d[0]*ref[1]-d[1]*ref[0]]);
    const f=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]],a=[],b=[];
    for(let i=0;i<=count;i++){
      const t=i*2*Math.PI/count,ray=d.map((x,j)=>Math.cos(width)*x+Math.sin(width)*(Math.cos(t)*e[j]+Math.sin(t)*f[j]));
      a.push(hit(q,ray));b.push(hit(q,ray,-1));
    }
    return {a,b};
  }
  return {pair,direction,angles,hit,outline,dot};
})();
if(typeof module!=='undefined')module.exports=ShellCone;
