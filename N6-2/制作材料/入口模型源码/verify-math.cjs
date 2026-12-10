/* Check the actual application functions against independent analytic values. */
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/app.js','utf8');
const code=source.slice(source.indexOf('const exact='),source.indexOf('const steps='));
const {exact,integrate,ringPair,layerRadius,shellContributions}=vm.runInNewContext(code+';({exact,integrate,ringPair,layerRadius,shellContributions})');
const rows=[];
for(const mode of ['shell','solid']){
  for(const q of [0,.25,.5,.75,1.5,2.5]){
    const expected=q===0?0:q<1?(mode==='shell'?0:q):1/(q*q);
    assert.ok(Math.abs(exact(q,mode)-expected)<1e-12);
    const result=integrate(q,8192,mode);
    const error=Math.abs(result.sum-expected);
    assert.ok(error<1e-5,`${mode}, q=${q}, error=${error}`);
    assert.ok(Math.abs(result.sum-result.positive-result.negative)<1e-12);
    rows.push({mode,q,expected,error});
  }
}
assert.ok(Number.isNaN(exact(1,'shell')));
assert.ok(Number.isNaN(integrate(1,8192,'shell').sum));
assert.equal(exact(1,'solid'),1);
for(const q of [.5,1.5]){
  const errors=[16,256,8192].map(n=>Math.abs(integrate(q,n,'shell').sum-exact(q,'shell')));
  assert.ok(errors[2]<errors[1]&&errors[1]<errors[0]);
}
console.table(rows);
console.log('PASS: shell and solid analytic values, quadrature, cancellation, boundary, convergence.');

for(const q of [.2,.6,.95,1.05,1.65,2.5]){
 for(const u of [-.8,.3,.8]){
  let sum=0;
  for(let i=0;i<4;i++){const pair=ringPair(q,u,i*Math.PI/4+.15);assert.ok(Math.abs(pair.fa[1]+pair.fb[1])<1e-12);assert.ok(Math.abs(pair.fa[2]+pair.fb[2])<1e-12);assert.equal(Math.sign(pair.fa[0]),Math.sign(u-q));assert.equal(Math.sign(pair.fb[0]),Math.sign(u-q));sum-=pair.fa[0]+pair.fb[0]}
  const expected=.06*(q-u)/(1+q*q-2*q*u)**1.5;
  assert.ok(Math.abs(sum-expected)<1e-12);
 }
}
console.log('PASS: 72 interior/exterior ring pairs with transverse cancellation and signed axial addition.');

for(const r of [.2,.35,.5,.65,.8]){for(const f of [0,.25,.5,.75,1]){const inner=layerRadius(r,f,'inner'),outer=layerRadius(r,f,'outer');assert.ok(inner>0&&inner<r);assert.ok(outer>r&&outer<1);assert.ok(r/inner>1&&r/outer<1);assert.ok(Math.abs((r/inner)*inner-r)<1e-12);assert.ok(Math.abs((r/outer)*outer-r)<1e-12)}}
console.log('PASS: 50 region-constrained shell selections keep the same physical P and the correct inside/outside relation.');

for(const q of [0,.05,.2,.5,.8,.95,.99,1.05,1.5,2.5]){
 const bands=shellContributions(q),numerical=integrate(q,q===.99?4194304:262144,'shell');
 assert.ok(Math.abs(bands.sum-exact(q,'shell'))<1e-10);
 assert.ok(Math.abs(bands.positive-numerical.positive)<2e-5);
 assert.ok(Math.abs(bands.negative-numerical.negative)<2e-5);
 if(q<1)assert.ok(Math.abs(bands.positive+bands.negative)<1e-10);
}
console.log('PASS: exact signed ring-group integrals agree with independent quadrature, including the center and near-shell positions.');


// Regression: a raw < in TeX inside HTML is parsed as a tag before MathJax runs.
const lessonHtml=fs.readFileSync(__dirname+'/index.html','utf8').split('<script>')[0];
const staticFormulae=[...lessonHtml.matchAll(/\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)/g)];
assert.ok(staticFormulae.length>20,'Expected the static lesson formulae');
for(const match of staticFormulae)assert.ok(!/[<>]/.test(match[0]),'Unescaped HTML operator in TeX: '+match[0]);

// Independently check the endpoint substitution shown in the lesson.
for(const a of [.2,.6,1.1,2.7]){
 for(const ratio of [.1,.5,.9,1.1,2,5]){
  const r=a*ratio,lo=Math.abs(a-r),hi=a+r;
  const bracket=ell=>ell-(r*r-a*a)/ell;
  const I=(bracket(hi)-bracket(lo))/(2*r*r);
  const expected=ratio<1?0:2*a/(r*r);
  assert.ok(Math.abs(I-expected)<1e-10);
  if(ratio<1){assert.ok(Math.abs(bracket(lo)-2*a)<1e-10);assert.ok(Math.abs(bracket(hi)-2*a)<1e-10)}
  assert.ok(Math.abs(I/(2*a)-(ratio<1?0:1/(r*r)))<1e-10);
 }
}
console.log('PASS: HTML-safe TeX and 24 physical-radius endpoint/inverse-square derivation cases.');

// Reverse-cone endpoints and differential Jacobians, independently checked by
// finite differences of the ray/sphere map rather than copying its area formula.
const cone=require('./cone.js');
let coneCases=0;
for(const q of [0,.2,.5,.8,.95,.99])for(const theta of [0,.2,.7,Math.PI/2,2.4,Math.PI])for(const phi of [-2,-.3,1.2]){
 const d=cone.direction(theta,phi),c=cone.pair(q,d),p=[q,0,0];
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 const sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=a=>a.map(x=>x/Math.hypot(...a));
 const e=unit(cross(d,Math.abs(d[0])<.8?[1,0,0]:[0,1,0])),f=cross(d,e),eps=1e-6;
 for(const [endpoint,distance,sign,area] of [[c.a,c.sA,1,c.areaA],[c.b,c.sB,-1,c.areaB]]){
  assert.ok(Math.abs(Math.hypot(...endpoint)-1)<1e-12,'Endpoint on sphere');
  assert.ok(Math.abs(Math.hypot(...sub(endpoint,p))-distance)<1e-12);
  assert.ok(Math.abs(Math.abs(dot(endpoint,d))-c.cosAlpha)<1e-12,'Equal normal angles');
  const aPlus=cone.hit(q,unit(d.map((x,i)=>x+eps*e[i])),sign),aMinus=cone.hit(q,unit(d.map((x,i)=>x-eps*e[i])),sign);
  const bPlus=cone.hit(q,unit(d.map((x,i)=>x+eps*f[i])),sign),bMinus=cone.hit(q,unit(d.map((x,i)=>x-eps*f[i])),sign);
  const de=sub(aPlus,aMinus).map(x=>x/(2*eps)),df=sub(bPlus,bMinus).map(x=>x/(2*eps));
  const jacobian=Math.hypot(...cross(de,df));
  assert.ok(Math.abs(jacobian/area-1)<1e-6,'Surface/solid-angle Jacobian');
 }
 assert.ok(Math.abs(c.gA-c.gB)<1e-12);
 assert.ok(c.fa.every((x,i)=>Math.abs(x+c.fb[i])<1e-12));
 const outline=cone.outline(q,d);
 for(const sign of ['a','b'])for(const vertex of outline[sign]){
  assert.ok(Math.abs(Math.hypot(...vertex)-1)<1e-12,'Visible patch boundary on sphere');
  const ray=unit(sub(vertex,p));assert.ok(Math.abs(Math.abs(dot(ray,d))-Math.cos(.085))<1e-12,'Equal reverse-cone aperture');
 }
 coneCases++;
}
for(const q of [-.1,1,2,NaN])assert.throws(()=>cone.pair(q,[1,0,0]),RangeError);
assert.throws(()=>cone.pair(.5,[0,0,0]),RangeError);
console.log(`PASS: ${coneCases} reverse-cone directions/positions, independent differential areas, cancellation, and ray-generated patch boundaries.`);
