/* A fixed interior point, two material regions, and a shell-by-shell analysis. */
'use strict';
(()=>{
const $=id=>document.getElementById(id),TAU=2*Math.PI,cyan=0x55dce2,violet=0x719cf5,gold=0xffd16f,red=0xff9a82;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const state={view:'whole',stage:0,r:.5,a:.75,q:2/3,u:.3,fraction:.5,pair:0,forceStep:0,cut:true,orbit:!reduced,drawer:false,hoverRegion:null,hoverLayer:null,ringPreview:null,theta:Math.PI/3,phi:.35,conePreview:false,showGeometry:false,section:false,visitedOuter:false,visitedInner:false};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const exact=(q,mode)=>mode==='shell'?(q<1?0:q>1?1/q**2:NaN):(q<=1?q:1/q**2);
const kernel=(q,u)=>(q-u)/(2*(1+q*q-2*q*u)**1.5);
function integrate(q,n,mode){
 if(mode==='shell'){if(Math.abs(q-1)<1e-8)return {sum:NaN,positive:NaN,negative:NaN};let positive=0,negative=0;for(let i=0;i<n;i++){const u=-1+(i+.5)*2/n,v=kernel(q,u)*2/n;if(v>=0)positive+=v;else negative+=v}return {sum:positive+negative,positive,negative}}
 let sum=0;for(let i=0;i<n;i++){const s=(i+.5)/n;if(q>s)sum+=3*s*s/n/(q*q)}return {sum,positive:sum,negative:0};
}
function ringPair(q,u,phi){
 const radius=Math.sqrt(1-u*u),y=radius*Math.cos(phi),z=radius*Math.sin(phi),distance=Math.sqrt((q-u)**2+radius**2),dm=.0075;
 const factor=dm/distance**3;
 return {a:[u,y,z],b:[u,-y,-z],fa:[(u-q)*factor,y*factor,z*factor],fb:[(u-q)*factor,-y*factor,-z*factor],distance,dm};
}

function layerRadius(r,fraction,view){const f=.06+.88*Math.max(0,Math.min(1,fraction));return view==='outer'?r+(1-r)*f:r*f;}
function shellContributions(q){
 const primitive=u=>{if(Math.abs(q)<1e-8)return -u*u/4;const ell=Math.sqrt(1+q*q-2*q*u);return ((q*q-1)/ell-ell)/(4*q*q)};
 const split=Math.min(q,1),positive=primitive(split)-primitive(-1),negative=primitive(1)-primitive(split);
 return {positive,negative,sum:positive+negative};
}
const steps=[]; // Marker retained for the independent numerical checks.
let renderer,scene,camera,root,innerVolume,outerVolume,outerCap,innerGuides,outerGuides,boundaryGuides,chosenShell,chosenGuides,ringBands,chosenRing,point,netArrow,forceRoot,arrows,guide;
let cameraGoal,lookGoal,lookCurrent,cameraReady=false,pendingUpdate=false,currentForcePair=0,forceKind='sample';
let resumeAt=0,modelHover=false,readingHover=false;
function pauseMotion(){resumeAt=performance.now()+2000;}
let yaw=.34,pitch=.23,zoom=1,drag=null,raf,last=0,geometryKey='',mathKey='',diagramKey='',observer,bottomObserver;
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),clippingUniform={value:1};
const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
function ringPoints(u,r=1,offset=0){const rr=Math.sqrt(Math.max(0,r*r-u*u));return Array.from({length:193},(_,i)=>{const t=i*TAU/192;return vec(u+offset,rr*Math.cos(t),rr*Math.sin(t))})}
function line(points,color,opacity=1){return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending}))}
function disposeGroup(group){while(group.children.length){const object=group.children[0];group.remove(object);object.traverse(o=>{o.geometry?.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}})}}
function surfaceMaterial(color,alpha){
 return new THREE.ShaderMaterial({uniforms:{color:{value:new THREE.Color(color)},alpha:{value:alpha},cut:clippingUniform},vertexShader:'varying vec3 p;varying vec3 n;varying vec3 v;void main(){p=position;n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.0);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',fragmentShader:'uniform vec3 color;uniform float alpha;uniform float cut;varying vec3 p;varying vec3 n;varying vec3 v;void main(){if(cut>0.5&&p.z>0.08)discard;float rim=pow(1.0-abs(dot(normalize(n),normalize(v))),2.3);float light=0.82+0.18*max(0.0,dot(normalize(n),normalize(vec3(-0.4,0.7,1.0))));gl_FragColor=vec4(color*light,min(alpha*(0.65+1.35*rim),0.74));\n#include <colorspace_fragment>\n}',transparent:true,side:THREE.DoubleSide,depthWrite:false});
}
function buildSphereGuides(color=cyan){
 const group=new THREE.Group();
 const material=new THREE.ShaderMaterial({uniforms:{cut:clippingUniform,color:{value:new THREE.Color(color)}},vertexShader:'varying vec3 p;varying float facing;void main(){p=position;vec4 mv=modelViewMatrix*vec4(position,1.0);vec3 n=normalize(normalMatrix*normalize(position));facing=dot(n,normalize(-mv.xyz));gl_Position=projectionMatrix*mv;}',fragmentShader:'uniform float cut;uniform vec3 color;varying vec3 p;varying float facing;void main(){if(cut>0.5&&p.z>0.08)discard;float a=mix(0.23,0.85,smoothstep(-0.15,0.15,facing));gl_FragColor=vec4(color,a);\n#include <colorspace_fragment>\n}',transparent:true,depthWrite:false});
 const radius=1.004;
 // Two meridians and two parallels, shared by the outer and selected shells.
 for(const angle of [0,Math.PI/2]){
  const pts=[];for(let i=0;i<=192;i++){const t=i*TAU/192;pts.push(vec(radius*Math.cos(t),radius*Math.sin(t)*Math.cos(angle),radius*Math.sin(t)*Math.sin(angle)))}
  const guide=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),material);guide.renderOrder=2;group.add(guide);
 }
 for(const x of [-.45,.45]){
  const guide=new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPoints(x,radius)),material);guide.renderOrder=2;group.add(guide);
 }
 return group;
}

function independentCut(object,value){object.traverse(o=>{if(o.material?.uniforms?.cut)o.material.uniforms.cut={value}});return object;}
function sphereMesh(color,alpha,cut=true){const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,72,48),surfaceMaterial(color,alpha));if(!cut)independentCut(mesh,0);return mesh;}
function makeBands(split=null){const group=new THREE.Group(),bounds=Array.from({length:21},(_,i)=>-1+i/10);if(split!==null&&!bounds.some(u=>Math.abs(u-split)<1e-8))bounds.push(split);bounds.sort((a,b)=>a-b);for(let i=0;i<bounds.length-1;i++){const bottom=bounds[i]+.001,top=bounds[i+1]-.001;if(top<=bottom)continue;const u=(bottom+top)/2,theta=Math.acos(top),geometry=new THREE.SphereGeometry(1,72,6,0,TAU,theta,Math.acos(bottom)-theta);geometry.rotateZ(-Math.PI/2);const mesh=new THREE.Mesh(geometry,surfaceMaterial(split===null?cyan:u<split?cyan:violet,split===null?.13:.22));group.add(mesh)}return group;}
function init(){
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setClearColor(0x070d15,0);renderer.outputColorSpace=THREE.SRGBColorSpace;$('viewport').prepend(renderer.domElement);
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(38,1,.025,80);cameraGoal=vec(0,0,5);lookGoal=vec(0,0,0);lookCurrent=vec(0,0,0);root=new THREE.Group();scene.add(root);
 outerVolume=sphereMesh(violet,.24);innerVolume=sphereMesh(cyan,.38,false);root.add(outerVolume,innerVolume);
 outerCap=new THREE.Mesh(new THREE.RingGeometry(.5,1,96),new THREE.MeshBasicMaterial({color:violet,side:THREE.DoubleSide,transparent:true,opacity:.24,depthWrite:false}));outerCap.position.z=.075;root.add(outerCap);
 outerGuides=buildSphereGuides(violet);innerGuides=independentCut(buildSphereGuides(cyan),0);boundaryGuides=independentCut(buildSphereGuides(gold),0);root.add(outerGuides,innerGuides,boundaryGuides);
 chosenShell=sphereMesh(gold,.23);chosenGuides=buildSphereGuides(gold);root.add(chosenShell,chosenGuides);
 ringBands=makeBands();root.add(ringBands);chosenRing=new THREE.Mesh(new THREE.TorusGeometry(1,.009,8,160),new THREE.MeshBasicMaterial({color:gold,transparent:true,opacity:.95,depthWrite:false}));chosenRing.rotation.y=Math.PI/2;root.add(chosenRing);
 point=new THREE.Mesh(new THREE.SphereGeometry(.031,20,16),new THREE.MeshBasicMaterial({color:red,depthTest:false}));point.renderOrder=8;root.add(point);root.add(new THREE.Mesh(new THREE.SphereGeometry(.016,12,12),new THREE.MeshBasicMaterial({color:cyan})));
 root.add(line([vec(-1.15,0,0),vec(1.2,0,0)],0x87acb5,.3));
 netArrow=new THREE.ArrowHelper(vec(-1,0,0),vec(.5,0,0),.35,red,.08,.035);root.add(netArrow);
 forceRoot=new THREE.Group();arrows=new THREE.Group();guide=new THREE.Group();forceRoot.add(arrows,guide);root.add(forceRoot);
 const positions=[];let seed=633;for(let i=0;i<260;i++){seed=seed*16807%2147483647;const x=(seed/2147483647-.5)*20;seed=seed*16807%2147483647;const y=(seed/2147483647-.5)*14;seed=seed*16807%2147483647;positions.push(x,y,-4-seed/2147483647*10)}const stars=new THREE.BufferGeometry();stars.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));scene.add(new THREE.Points(stars,new THREE.PointsMaterial({color:0x7897a9,size:.009,transparent:true,opacity:.08,depthWrite:false})));
 observer=new ResizeObserver(resize);observer.observe($('viewport'));bottomObserver=new ResizeObserver(syncSceneInsets);bottomObserver.observe($('sceneBottom'));syncSceneInsets();setupPointer();update();resize();raf=requestAnimationFrame(frame);
}
function syncSceneInsets(){const height=$('sceneBottom').getBoundingClientRect().height;$('viewport').style.bottom=(height+26)+'px';document.querySelector('.scene-legend').style.bottom=(height+30)+'px';}
function resize(){const box=$('viewport').getBoundingClientRect();if(!box.width||!box.height)return;renderer.setSize(box.width,box.height,false);camera.aspect=box.width/box.height;camera.updateProjectionMatrix();updateCamera()}
function updateCamera(immediate=false){
 if(drag&&drag.mode!=='orbit')return;
 const close=state.view!=='whole'&&state.stage>=2,center=close&&state.r>state.a?(state.r-state.a)/2:0;
 const extent=close?Math.max(state.a+Math.abs(center),state.r-center+.06):1.04;
 const halfV=THREE.MathUtils.degToRad(camera.fov/2),halfH=Math.atan(Math.tan(halfV)*camera.aspect);
 const distance=extent/Math.sin(Math.min(halfV,halfH))*1.22*zoom;
 cameraGoal.set(center+Math.sin(yaw)*Math.cos(pitch)*distance,Math.sin(pitch)*distance,Math.cos(yaw)*Math.cos(pitch)*distance);lookGoal.set(center,0,0);
 if(immediate||!cameraReady){camera.position.copy(cameraGoal);lookCurrent.copy(lookGoal);camera.lookAt(lookCurrent);cameraReady=true;}
}
function rayAt(event){const rect=renderer.domElement.getBoundingClientRect();pointer.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);root.updateMatrixWorld(true);raycaster.setFromCamera(pointer,camera);raycaster.params.Line.threshold=.015;}
function clippedHit(hit){return !state.cut||root.worldToLocal(hit.point.clone()).z<=.08;}
function pickRegion(event){if(state.view!=='whole')return null;rayAt(event);if(raycaster.intersectObject(innerVolume).length)return 'inner';return raycaster.intersectObject(outerVolume).some(clippedHit)?'outer':null;}
function setWholeHover(region){if(state.view!=='whole'||state.hoverRegion===region)return;state.hoverRegion=region;updateHighlight();}
function pickLayer(event){
 if(state.view==='whole'||state.stage!==1)return null;
 rayAt(event);const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(vec(0,0,0)),vec(0,0,0)),hit=raycaster.ray.intersectPlane(plane,vec(0,0,0));if(!hit)return null;
 const radius=hit.length(),min=state.view==='outer'?state.r:0,max=state.view==='outer'?1:state.r;if(radius<=min||radius>=max)return null;
 return {radius:layerRadius(state.r,radiusFraction(radius,state.view),state.view),region:state.view};
}
function pickRing(event){rayAt(event);const hit=raycaster.intersectObject(chosenShell).find(clippedHit);return hit?clamp(root.worldToLocal(hit.point.clone()).x/state.a,-.95,.95):null;}
function pickCone(event,reference=null){rayAt(event);const hits=raycaster.intersectObject(chosenShell);if(reference)hits.sort((a,b)=>root.worldToLocal(a.point.clone()).distanceToSquared(reference)-root.worldToLocal(b.point.clone()).distanceToSquared(reference));const hit=reference?hits[0]:hits.find(clippedHit);if(!hit)return null;return root.worldToLocal(hit.point.clone()).sub(vec(state.r,0,0)).normalize();}
function selectCone(direction){const angles=ShellCone.angles([direction.x,direction.y,direction.z]);state.theta=angles.theta;state.phi=angles.phi;state.conePreview=true;geometryKey='';queueUpdate();}
function previewRing(value){if(state.stage!==2)return;if(state.view==='outer'){if(value!==null)selectCone(value);return;}state.ringPreview=value;if(value!==null){state.u=value;$('circle').value=value;}queueUpdate();}
function confirmRing(){if(state.stage!==2)return;if(state.view==='outer'){if(!state.conePreview)return;setStage(3);return;}if(state.ringPreview===null)return;state.u=state.ringPreview;setStage(3);}
function forceHit(event){if(state.view==='whole'||state.stage<3)return null;rayAt(event);const hits=raycaster.intersectObjects([...arrows.children,...guide.children],true);for(const h of hits){if(h.point.distanceTo(vec(state.r,0,0))<Math.max(.025,state.a*.07))continue;let object=h.object;while(object&&object!==root){if(object.userData.pair!==undefined)return {pair:object.userData.pair,kind:object.userData.kind||'sample'};object=object.parent;}}return null;}
function onShell(event){rayAt(event);return raycaster.intersectObject(chosenShell).some(clippedHit);}
function worldScreen(position){const p=position.clone().project(camera),rect=$('viewport').getBoundingClientRect();return {x:(p.x+1)*rect.width/2,y:(1-p.y)*rect.height/2};}
function screenDerivative(position,direction){const a=worldScreen(position.clone().addScaledVector(direction,-.01)),b=worldScreen(position.clone().addScaledVector(direction,.01));return {x:(b.x-a.x)/.02,y:(b.y-a.y)/.02};}
function beginDrag(event,mode,target=renderer.domElement,picked=null){pauseMotion();const pointPosition=vec(state.r,0,0),derivative=mode==='p'?screenDerivative(pointPosition,vec(1,0,0)):screenDerivative(vec(0,state.a,0),vec(0,1,0));drag={id:event.pointerId,x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY,startR:state.r,startA:state.a,startU:state.u,mode,derivative,picked};target.setPointerCapture(event.pointerId);}
function queueUpdate(){if(pendingUpdate)return;pendingUpdate=true;requestAnimationFrame(()=>{pendingUpdate=false;update()});}
function radiusFraction(radius,region){const f=region==='outer'?(radius-state.r)/(1-state.r):radius/state.r;return clamp((f-.06)/.88,0,1);}
function chooseLayer(radius,region){pauseMotion();state.view=region;state.stage=2;state.fraction=radiusFraction(radius,region);state.cut=false;state.hoverLayer=null;state.ringPreview=null;state.conePreview=false;state.showGeometry=false;state.section=false;state.forceStep=0;state.pair=0;geometryKey='';$('layer').value=state.fraction;zoom=1;update();}
function previewLayer(layer){if(state.view==='whole'||state.stage!==1)return;state.hoverLayer=layer;if(layer){chosenShell.visible=chosenGuides.visible=true;chosenShell.scale.setScalar(layer.radius);chosenGuides.scale.setScalar(layer.radius);chosenShell.material.uniforms.alpha.value=.3;}else{chosenShell.visible=chosenGuides.visible=false;}$('confirmSelection').disabled=!state.hoverLayer;updateAnnotationCopy();updateLiveProof();}
function moveDrag(event){
 if(!drag)return;pauseMotion();const dx=event.clientX-drag.startX,dy=event.clientY-drag.startY;
 if(Math.hypot(dx,dy)<4)return;
 if(drag.mode==='p'||drag.mode==='layer'){
  const d=drag.derivative,delta=(dx*d.x+dy*d.y)/Math.max(1,d.x*d.x+d.y*d.y);
  if(drag.mode==='p'){state.r=clamp(drag.startR+delta,.2,.8);$('position').value=state.r;}
  else{state.fraction=radiusFraction(drag.startA+delta,state.view);$('layer').value=state.fraction;}queueUpdate();
 }else if(drag.mode==='cone'){
  const direction=pickCone(event,vec(...coneCurrent().a).multiplyScalar(state.a));if(direction)selectCone(direction);
 }else if(drag.mode==='circle'){
  state.u=clamp(drag.startU+dx/$('viewport').clientWidth*3,-.95,.95);$('circle').value=state.u;queueUpdate();
 }else if(drag.mode==='force'){
  if(state.forceStep!==1){state.forceStep=1;queueUpdate();}
 }else{yaw-=(event.clientX-drag.x)*.006;pitch=clamp(pitch+(event.clientY-drag.y)*.006,-1.2,1.2);drag.x=event.clientX;drag.y=event.clientY;updateCamera(true);}
}
function finishDrag(event){
 if(!drag)return;pauseMotion();const action=drag,click=Math.hypot(event.clientX-action.startX,event.clientY-action.startY)<5;drag=null;
 if(click){
  if(action.mode==='force'){state.pair=action.picked?.pair??state.pair;state.forceStep=1;update();}
  else if(action.mode==='circle'){state.forceStep=1;update();}
  else if(action.mode==='orbit'){
   if(state.view==='whole'){const region=pickRegion(event);if(region)setView(region);}
   else if(state.stage===1){const hit=pickLayer(event);if(hit)chooseLayer(hit.radius,state.view);}
   else if(state.stage===2){const selection=state.view==='outer'?pickCone(event):pickRing(event);if(selection!==null){if(state.view==='outer'){const a=ShellCone.angles(selection.toArray());state.theta=a.theta;state.phi=a.phi;state.conePreview=true;}else state.ringPreview=selection;confirmRing();}}
  }
 }updateCamera();
}
function setupPointer(){
 const canvas=renderer.domElement;
 canvas.addEventListener('pointerdown',e=>{
  rayAt(e);if(raycaster.intersectObject(point).length){beginDrag(e,'p');return;}
  if(state.view==='outer'&&state.stage>=3){
   const handle=$('coneHandle').getBoundingClientRect();
   if(e.clientX>=handle.left-10&&e.clientX<=handle.right+10&&e.clientY>=handle.top-10&&e.clientY<=handle.bottom+10){beginDrag(e,'cone');return;}
  }
  const force=forceHit(e);if(force){beginDrag(e,'force',canvas,force);return;}
  if(state.view==='inner'&&state.stage===3&&onShell(e)){beginDrag(e,'circle');return;}
  beginDrag(e,'orbit');
 });
 canvas.addEventListener('pointermove',e=>{
  pauseMotion();if(drag){moveDrag(e);return;}
  if(state.view==='whole'){const region=pickRegion(e);modelHover=!!region;setWholeHover(region);canvas.style.cursor=region?'pointer':'grab';}
  else if(state.stage===1){const layer=pickLayer(e);modelHover=!!layer;previewLayer(layer);canvas.style.cursor=layer?'pointer':'grab';}
  else if(state.stage===2){const selection=state.view==='outer'?pickCone(e):pickRing(e);modelHover=selection!==null;previewRing(selection);canvas.style.cursor=selection!==null?'pointer':'grab';}
  else{const hit=forceHit(e);modelHover=!!hit||onShell(e);canvas.style.cursor=hit?'pointer':'grab';}
 });
 canvas.addEventListener('pointerleave',()=>{modelHover=false;pauseMotion();if(!drag){setWholeHover(null);if(state.stage===1)previewLayer(null);}});
 canvas.addEventListener('pointerup',finishDrag);
 const cancel=()=>{drag=null;pauseMotion();updateCamera();};
 canvas.addEventListener('pointercancel',cancel);canvas.addEventListener('lostpointercapture',cancel);
 canvas.addEventListener('wheel',e=>{e.preventDefault();pauseMotion();zoom=clamp(zoom*Math.exp(e.deltaY*.001),.65,2.5);updateCamera()},{passive:false});
 $('viewport').addEventListener('keydown',e=>{if(e.target!==$('viewport'))return;if(e.key.startsWith('Arrow')){e.preventDefault();pauseMotion();if(e.key==='ArrowLeft')yaw-=.1;if(e.key==='ArrowRight')yaw+=.1;if(e.key==='ArrowUp')pitch=clamp(pitch+.1,-1.2,1.2);if(e.key==='ArrowDown')pitch=clamp(pitch-.1,-1.2,1.2);updateCamera(true);}});
 for(const [id,mode] of [['labelP','p'],['shellHandle','layer'],['ringHandle','circle'],['coneHandle','cone']]){
  const handle=$(id);handle.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();beginDrag(e,mode,handle)});
  handle.addEventListener('pointermove',e=>{if(drag?.mode===mode)moveDrag(e)});handle.addEventListener('pointerup',finishDrag);handle.addEventListener('pointercancel',cancel);handle.addEventListener('lostpointercapture',cancel);
 }
}
function updateHighlight(){
 const whole=state.view==='whole',detailed=!whole&&state.stage>=2;
 innerVolume.material.uniforms.alpha.value=detailed?.025:whole?(state.hoverRegion==='inner'?.58:state.hoverRegion?.20:.44):state.view==='inner'?.26:.035;
 outerVolume.material.uniforms.alpha.value=detailed?.025:whole?(state.hoverRegion==='outer'?.46:state.hoverRegion?.17:.30):state.view==='outer'?.23:.035;
 outerCap.material.opacity=state.cut&&!detailed?(whole?.27:state.view==='outer'?.18:.025):0;
}
function updateScene(){
 clippingUniform.value=state.cut?1:0;innerVolume.scale.setScalar(state.r);innerGuides.scale.setScalar(state.r);boundaryGuides.scale.setScalar(state.r);
 outerCap.geometry.dispose();outerCap.geometry=new THREE.RingGeometry(Math.min(state.r,.99),1,96);
 const whole=state.view==='whole',detailed=!whole&&state.stage>=2;
 outerGuides.visible=!detailed;innerGuides.visible=!detailed;boundaryGuides.visible=!detailed;
 const preview=state.stage===1&&state.hoverLayer;chosenShell.visible=chosenGuides.visible=detailed||!!preview;chosenShell.scale.setScalar(preview?preview.radius:state.a);chosenGuides.scale.setScalar(preview?preview.radius:state.a);chosenShell.material.uniforms.alpha.value=state.stage>=3?.16:.31;chosenShell.material.uniforms.color.value.setHex(state.stage>=3?violet:gold);chosenGuides.traverse(o=>{if(o.material?.uniforms?.color)o.material.uniforms.color.value.setHex(state.stage>=3?violet:gold)});
 ringBands.visible=state.view==='inner'&&state.stage===3;ringBands.scale.setScalar(state.a);chosenRing.visible=state.view==='inner'&&((state.stage===2&&state.ringPreview!==null)||state.stage>=3);chosenRing.position.x=state.a*state.u;const circleRadius=state.a*Math.sqrt(1-state.u**2);chosenRing.scale.set(circleRadius,circleRadius,1);
 point.position.x=state.r;netArrow.position.set(state.r,0,0);netArrow.visible=(whole&&state.visitedInner)||(state.view==='inner'&&state.stage===4);netArrow.setLength(.1+.55*state.r,.07,.035);
 forceRoot.scale.setScalar(state.a);forceRoot.visible=!whole&&(state.stage>=3||(state.view==='outer'&&state.stage===2&&state.conePreview));
 const key=[state.view,state.stage,state.r,state.a,state.u,state.pair,state.forceStep,state.theta,state.phi,state.showGeometry,state.section,state.conePreview].join('|');if(key!==geometryKey){geometryKey=key;disposeGroup(arrows);disposeGroup(guide);if(forceRoot.visible)buildExampleForces()}
 updateHighlight();updateCamera();
}
const pairColors=[0x6bb5fa,0x66d9d1,0xa5a8ff,0x9acde9];
function setOpacity(object,opacity){object.traverse(o=>{if(o.material){o.material.transparent=true;o.material.opacity=opacity;o.material.depthWrite=false;o.material.depthTest=false}})}
function forceArrow(origin,force,scale,color,opacity=1){
 const length=force.length()*scale;if(length<1e-7)return;
 const arrow=new THREE.ArrowHelper(force.clone().normalize(),origin,length,color,Math.min(.075,length*.24),Math.min(.037,length*.12));
 arrow.userData.pair=currentForcePair;arrow.userData.kind=forceKind;setOpacity(arrow,opacity);arrows.add(arrow);const shaftLength=Math.max(.001,length-Math.min(.075,length*.24));const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.0055,.0055,shaftLength,8),new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,depthTest:false}));shaft.position.copy(origin).addScaledVector(force.clone().normalize(),shaftLength/2);shaft.quaternion.setFromUnitVectors(vec(0,1,0),force.clone().normalize());shaft.userData.pair=currentForcePair;shaft.userData.kind=forceKind;arrows.add(shaft);
}
function sourcePatch(position,radius,color,opacity){
 const patch=new THREE.Mesh(new THREE.CircleGeometry(radius,32),new THREE.MeshBasicMaterial({color,transparent:true,opacity,side:THREE.DoubleSide,depthWrite:false}));
 patch.position.copy(position.clone().multiplyScalar(1.004));patch.quaternion.setFromUnitVectors(vec(0,0,1),position.clone().normalize());patch.userData.pair=currentForcePair;guide.add(patch);
}
function buildExampleForces(){
 if(state.view==='outer'){buildConeForces();return;}
 const p=vec(state.q,0,0);
 {
  const pairs=Array.from({length:4},(_,i)=>ringPair(state.q,state.u,i*Math.PI/4+.15));
  const max=Math.max(...pairs.map(x=>Math.hypot(...x.fa))),scale=.58/max;
  pairs.forEach((item,i)=>{currentForcePair=i;forceKind='sample';
   const selected=i===state.pair,color=selected?gold:pairColors[i],opacity=state.forceStep===0?(selected?1:.65):(selected?.28:.1);
   const a=vec(...item.a),b=vec(...item.b),fa=vec(...item.fa),fb=vec(...item.fb);
   forceArrow(p,fa,scale,color,opacity);forceArrow(p,fb,scale,color,opacity);
   sourcePatch(a,.055,color,selected?.8:.3);sourcePatch(b,.055,color,selected?.8:.3);
   guide.add(line([a,p,b],color,selected?.3:.07));
   if(selected&&state.forceStep>=1){
    forceKind='component';forceArrow(p,vec(0,fa.y,fa.z),scale,0x9eafc2,.85);
    forceArrow(p,vec(0,fb.y,fb.z),scale,0x9eafc2,.85);
    forceKind='resultant';forceArrow(p,vec(fa.x+fb.x,0,0),scale,cyan,1);forceKind='sample';
   }
  });
 }
}
function forceDiagram(aggregate=false){
 const defs='<defs><marker id="forceHead" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0 0L6 3.5L0 7" fill="none" stroke="context-stroke" stroke-width="1.5"/></marker></defs>';
 if(aggregate)return '<svg viewBox="0 0 320 160" role="img" aria-label="向内圆环合计与向外圆环合计等大反向">'+defs+'<text x="12" y="19" fill="#a4bccb" font-size="12">先分别积分，再比较两组圆环的合计</text><path d="M160 60H90" stroke="#75e8df" stroke-width="3" marker-end="url(#forceHead)"/><g class="ring-aggregate-opposite"><path d="M160 95H230" stroke="#ff9185" stroke-width="3" marker-end="url(#forceHead)"/></g><text x="15" y="143" fill="#75e8df" font-size="14">两组合计等大反向，整层引力为零</text></svg>';
 return '<svg viewBox="0 0 320 170" role="img" aria-label="横向分量抵消，轴向分量相加">'+defs+'<text x="12" y="19" fill="#a4bccb" font-size="12">取一对相对面片，分解它们的引力</text><path d="M260 83L180 38M260 83L180 128" fill="none" stroke="#f9cd7c" stroke-width="2" marker-end="url(#forceHead)"/><g class="transverse" stroke="#bca1ff" stroke-width="2" fill="none"><path d="M260 83V38M260 83V128" marker-end="url(#forceHead)"/><path d="M180 38H260M180 128H260" stroke-dasharray="3 4"/></g><path d="M260 83H180" stroke="#70e8e3" stroke-width="3" marker-end="url(#forceHead)"/><path class="residual" d="M260 83H100" stroke="#70e8e3" stroke-width="4" marker-end="url(#forceHead)"/><circle cx="260" cy="83" r="4" fill="#ff897b"/><text x="271" y="88" fill="#ff897b" font-size="14">P</text><text x="15" y="157" fill="#70e8e3" font-size="14">横向相消，留下朝向球壳的轴向分量</text></svg>';
}

function updateHint(){
 const outer=state.view==='outer';
 $('hoverHint').querySelector('strong').textContent=state.view==='whole'?'先把一颗球，拆成许多同心薄壳':state.stage===1?'移动鼠标预览薄壳，点击选定':state.stage===2?(outer?'在球面上移动鼠标，选择一对反向窄锥':'在球面上移动鼠标，点击选定圆环'):outer?'拖动金色方向点，换一对面片观察':'拖动圆环，观察分力变化';
 $('hoverHint').querySelector('span').textContent='空白处拖动旋转 · 滚轮缩放 · 拖动 P 改变位置';
}
function typesetDynamic(key,formula){if(key===mathKey)return;mathKey=key;const target=$('relationFormula');if(window.MathJax?.typesetClear)window.MathJax.typesetClear([target]);target.textContent=formula;if(window.MathJax?.startup?.promise)window.MathJax.startup.promise.then(()=>window.MathJax.typesetPromise([target])).catch(console.error);}
function updateReading(){
 const whole=state.view==='whole',outer=state.view==='outer',st=state.stage;
 $('forceDock').hidden=whole||st<3;$('explainDrawer').hidden=whole;$('wholeReading').hidden=!whole;$('analysisReading').hidden=whole;
 $('layerControls').hidden=whole;$('circleControls').hidden=whole||outer||st<2||st>3;
 $('coneControls').hidden=!outer||st<2;$('coneTools').hidden=!outer||st<3;
 $('confirmSelection').hidden=whole||st>2;
 $('confirmSelection').disabled=st===1?!state.hoverLayer:outer?!state.conePreview:state.ringPreview===null;
 $('confirmSelection').textContent=st===1?'确认这层球壳':outer?'确认这对窄锥':'确认这个圆环';
 $('tagCompose').hidden=whole||st<3||(outer&&st===4);
 $('tagIntegral').hidden=whole||st!==3||state.forceStep===0;
 $('tagCompose').classList.toggle('primary-action',!whole&&st>=3&&state.forceStep===0);
 $('tagIntegral').classList.toggle('primary-action',st===3&&state.forceStep>0);
 $('analysisHandoff').hidden=!outer||st!==4;
 $('continueInner').classList.add('primary-action');
 $('forceActions').hidden=whole||st<3;$('nextPair').textContent=outer?'换一个配对方向 ↻':'换一对 ↻';
 $('geometryToggle').setAttribute('aria-pressed',state.showGeometry);$('sectionToggle').setAttribute('aria-pressed',state.section);
 document.querySelectorAll('[data-view]').forEach(b=>{const active=b.dataset.view===state.view;b.classList.toggle('active',active);b.setAttribute('aria-pressed',active)});
 $('goldLegend').textContent=whole?'分界面':outer&&st>=2?'选中窄锥':'选中薄壳 / 圆环';
 $('positionValue').value=state.r.toFixed(2);$('layerValue').value=state.a.toFixed(3);$('circleValue').value=state.u.toFixed(2);
 $('coneTheta').value=state.theta*180/Math.PI;$('conePhi').value=state.phi*180/Math.PI;
 $('thetaValue').value=(state.theta*180/Math.PI).toFixed(0)+'°';$('phiValue').value=(state.phi*180/Math.PI).toFixed(0)+'°';
 $('cut').setAttribute('aria-pressed',state.cut);$('orbit').setAttribute('aria-pressed',state.orbit);$('orbit').textContent=state.orbit?'暂停自转':'开启自转';
 $('moduleKicker').textContent=whole?'问题入口 · 对应第四部分':outer?'壳内配对 · 对应第一部分':'壳外圆环 · 对应第二、三部分';
 $('moduleTitle').textContent=whole?'一颗球，怎样合成引力？':st===1?'先选一层薄球壳':st===2?(outer?'让 P 连起两片球面':'选择一个圆环'):st===3?(outer?'远片更大，拉力呢？':'横向相消，轴向相加'):outer?'从一对，到整层球壳':'把薄壳叠回实心球';
 $('moduleDescription').textContent=whole?'以 P 的位置为界，分别研究包住它的外层和位于它以内的各层。':outer?'这一层包住 P。用同一开口的反向窄锥，把近片与远片配起来。':'P 在这一层之外。先合成每个圆环的力，再累加整层。';
 $('forceAddition').hidden=true;$('outerCalculations').hidden=true;$('innerCalculations').hidden=whole||outer||st<4;
 $('pairNumbers').innerHTML='';$('forceStepCopy').textContent='';
 if(!whole){$('stageTitle').textContent=$('moduleTitle').textContent;$('stageCopy').textContent=$('moduleDescription').textContent;$('analysisContext').textContent=(outer?'a > r，P 在壳内。':'a < r，P 在壳外。')+'a = '+state.a.toFixed(3)+'R。';}
 typesetDynamic(state.view+'|'+st,outer?String.raw`\[\frac{\mathrm dA_1}{s_1^2}=\frac{\mathrm dA_2}{s_2^2}\]`:String.raw`\[\ell^2=a^2+r^2-2rx\]`);
 $('bottomConclusion').textContent=whole?'地球的引力为什么能算在球心？先拆成同心薄壳。':outer?'所有方向都能成对抵消，整层及全部外侧球壳的合力为零。':'内侧薄壳等效到球心，累加其质量，得到实心球内部的引力。';
 updateHint();
}
function fitViewport(){resize();}

function update(){state.a=layerRadius(state.r,state.fraction,state.view==='outer'?'outer':'inner');if(state.view==='whole')state.a=(1+state.r)/2;state.q=state.r/state.a;updateScene();updateReading();updateAnnotationCopy();updateLiveProof();}
function setView(view){pauseMotion();modelHover=false;for(const button of document.querySelectorAll('[data-camera]'))button.setAttribute('aria-pressed',button.dataset.camera==='perspective');state.view=view;state.stage=view==='whole'?0:1;state.fraction=.5;state.forceStep=0;state.pair=0;state.hoverRegion=null;state.hoverLayer=null;state.ringPreview=null;state.conePreview=false;state.showGeometry=false;state.section=false;state.cut=true;zoom=1;yaw=.34;pitch=.23;geometryKey='';$('layer').value=.5;showDrawer(false);update();}
function setStage(stage){pauseMotion();state.stage=clamp(stage,1,4);state.hoverLayer=null;if(state.stage<=2){state.ringPreview=null;state.conePreview=false;}if(state.stage===4){if(state.view==='outer'){state.visitedOuter=true;state.forceStep=1;}else state.visitedInner=true;}state.forceStep=state.view==='outer'&&state.stage===4?1:0;state.cut=state.stage<2;zoom=1;geometryKey='';update();}
function placeLabel(id,position,text){const element=$(id);if(text)element.textContent=text;const p=position.clone().project(camera),rect=$('viewport').getBoundingClientRect();element.style.transform=`translate(${clamp((p.x+1)*rect.width/2+9,5,rect.width-element.offsetWidth-5)}px,${clamp((1-p.y)*rect.height/2-20,5,rect.height-30)}px)`;element.style.visibility=p.z<1&&Math.abs(p.x)<1?'visible':'hidden';}
function frame(ms){
 const dt=last?Math.min((ms-last)/1000,.06):0;last=ms;
 if(!document.hidden){
  const moving=state.orbit&&!drag&&!modelHover&&!readingHover&&ms>=resumeAt;
  if(moving){yaw+=dt*.04;updateCamera();}
  const status=state.orbit?(moving?'慢速自转 · 0.04 rad/s':modelHover||readingHover?'读取中 · 自转暂缓':'操作后 2 秒恢复自转'):'自转已暂停';
  if($('motionStatus').textContent!==status)$('motionStatus').textContent=status;
  if(!drag){const blend=reduced?1:1-Math.exp(-dt*7);camera.position.lerp(cameraGoal,blend);lookCurrent.lerp(lookGoal,blend);camera.lookAt(lookCurrent);}
  renderer.render(scene,camera);placeLabel('labelP',vec(state.r,0,0));placeLabel('labelO',vec(0,0,0));
  const detailed=state.view!=='whole'&&state.stage>=2;placeLabel('labelBoundary',vec(0,detailed?state.a:state.r,0),detailed?'a':'分界 r');placeAnnotations();
  $('aggregateIn').hidden=$('aggregateOut').hidden=true;
 }raf=requestAnimationFrame(frame);
}
const inlineMathCache=new Map();
function inlineMath(tex){
 if(typeof window.MathJax?.tex2svg!=='function')return '\\('+tex+'\\)';
 if(!inlineMathCache.has(tex))inlineMathCache.set(tex,window.MathJax.tex2svg(tex,{display:false}).outerHTML);
 return inlineMathCache.get(tex);
}
function updateLiveProof(){
 const whole=state.view==='whole',outer=state.view==='outer',st=state.stage;
 const key=whole?'whole':st<=1?'layers':outer?(st===2?'coneSelect':st===3?'conePair':'coneTotal'):st===2?'shell':st===3?'ring':'inner';
 if($('liveProof').dataset.currentProof!==key){$('sidePanel').scrollTop=0;$('liveProof').dataset.currentProof=key;}
 for(const block of document.querySelectorAll('[data-proof]'))block.hidden=block.dataset.proof!==key;
 $('proofReadout').textContent=whole?'':st>=2?'a = '+state.a.toFixed(3)+'R':state.hoverLayer?'预览 '+state.hoverLayer.radius.toFixed(3)+'R':'尚未选择球壳';
 $('proofRegion').textContent=outer?'这组薄壳的半径都大于 r，每一层都包住 P。':'这组薄壳的半径都小于 r，P 在每一层之外。';
 $('proofLimitsOuter').hidden=!outer;$('proofLimitsInner').hidden=outer;
 $('wholeResult').hidden=!state.visitedInner;
 if(outer&&st>=2){
  const c=coneCurrent(),near=c.near==='a'?'A':'B',far=near==='A'?'B':'A',s1=Math.min(c.sA,c.sB),s2=Math.max(c.sA,c.sB),ratio=(s2/s1)**2;
  $('coneSelectStatus').textContent=state.conePreview?'预览已更新，点击球面或确认按钮锁定方向。':'还没有选方向。先在球面移动鼠标，或调整下面的方向角。';
  $('coneReadout').innerHTML='<div class="cone-distances"><span>近片 '+near+' · '+inlineMath('\\dfrac{s_1}{a}')+'<strong>'+s1.toFixed(3)+'</strong></span><span>远片 '+far+' · '+inlineMath('\\dfrac{s_2}{a}')+'<strong>'+s2.toFixed(3)+'</strong></span></div><div class="comparison-row"><span>远片与近片的面积比</span><strong>'+ratio.toFixed(3)+' 倍</strong></div><div class="comparison-row"><span>距离平方之比</span><strong>'+ratio.toFixed(3)+' 倍</strong></div>'+(state.forceStep>0?'<div class="balance-result"><span>两端微元引力大小之比</span><strong>1 : 1</strong><small>等大、共线、反向 → 这一对合力为 0</small></div>':'<p class="reading-note">远片质量更多，但离 P 更远。点击下方按钮比较这对引力。</p>');
  $('coneTotalReadout').textContent='当前方向的两端法线夹角均为 '+(Math.acos(c.cosAlpha)*180/Math.PI).toFixed(1)+'°。改变方向或 P 的位置，面积与距离一起变化，抵消关系仍成立。';
 }
 if(key==='ring'){
  const pair=ringPair(state.q,state.u,state.pair*Math.PI/4+.15),inward=-2*pair.fa[0];
  $('proofRingState').innerHTML='当前 '+inlineMath('\\dfrac{x}{a}')+' = '+state.u.toFixed(2)+'。轴向分量指向球心。';
  $('proofPairResult').innerHTML=state.forceStep>0?'横向合成为 0<strong class="force-reading">'+inward.toFixed(5)+'</strong><small>这一对的向内轴向贡献 · 以 '+inlineMath('\\dfrac{Gm_a}{a^2}')+' 为单位</small>':'点选力箭头或下方按钮，查看横向抵消与轴向相加。';
 }
}
function showDrawer(open){state.drawer=open;if(!open&&matchMedia('(max-width:900px)').matches)readingHover=false;document.body.classList.toggle('panel-open',open);$('explainToggle').setAttribute('aria-expanded',open);$('explainToggle').textContent=open?'收起面板':'面板';pauseMotion();}
function tagCopy(id,title,detail){$(id).querySelector('strong').textContent=title;$(id).querySelector('small').textContent=detail;}
function updateAnnotationCopy(){
 const whole=state.view==='whole',outer=state.view==='outer';
 tagCopy('tagInner','位于 P 以内的球层','P 在这些薄壳外面');tagCopy('tagOuter','包住 P 的外侧球层','P 在这些薄壳里面');
 tagCopy('tagCompose',outer?(state.forceStep?'隐藏力箭头':'比较这一对引力'):state.stage===4?(state.forceStep?'回到整体展示':'显示内侧累加结果'):state.forceStep?'还原这对分力':'合成这对分力',outer?'同一开口，近远两片怎样补偿？':state.stage===4?'叠回实心球，得到总引力':'这一对：横向相消、轴向相加');
 tagCopy('tagIntegral',outer?'推广到整层球壳':'对全部圆环积分',outer?'换方向仍可配对，再累加所有外侧薄壳':'从当前圆环到整层球壳');
 $('backStep').hidden=whole;$('backStep').setAttribute('aria-label','上一步');
}
function placeAnnotations(){
 const width=$('viewport').clientWidth,height=$('viewport').clientHeight,lines=[],visible=new Set(),whole=state.view==='whole',stage=state.stage,compact=width<600;
 function tag(id,anchor,dx,dy){const element=$(id),p=worldScreen(anchor);visible.add(id);element.hidden=false;const x=clamp(p.x+dx,10,Math.max(10,width-element.offsetWidth-10)),y=clamp(p.y+dy,10,Math.max(10,height-element.offsetHeight-12));element.style.transform=`translate(${x}px,${y}px)`;lines.push('<path d="M'+p.x.toFixed(1)+' '+p.y.toFixed(1)+'L'+(x+element.offsetWidth/2).toFixed(1)+' '+(y+element.offsetHeight/2).toFixed(1)+'"/>');}
 if(whole){tag('tagInner',vec(-state.r*.35,state.r*.3,state.r*.3),compact?-115:-190,-45);tag('tagOuter',vec(.55,.57,.05),compact?5:60,-65);}
 if(stage===4&&state.view==='inner'&&state.forceStep>0)tag('resultTag',vec(state.r,0,0),compact?-170:65,-130);
 for(const id of ['tagInner','tagOuter','resultTag','zeroTag'])if(!visible.has(id))$(id).hidden=true;
 const coneVisible=state.view==='outer'&&stage>=2&&(state.conePreview||stage>=3),c=coneVisible?coneCurrent():null;
 for(const [id,position,show] of [['shellHandle',vec(0,state.a,0),!whole&&stage>=2],['ringHandle',vec(state.a*state.u,state.a*Math.sqrt(1-state.u**2),0),state.view==='inner'&&stage===3],['coneHandle',c?vec(...c.a).multiplyScalar(state.a):vec(0,0,0),coneVisible&&stage>=3]]){
  const element=$(id);element.hidden=!show;if(show){const p=worldScreen(position);element.style.transform=`translate(${clamp(p.x-12,5,width-29)}px,${clamp(p.y-12,5,height-29)}px)`;}
 }
 for(const id of ['coneLabelA','coneLabelB','coneBalance','coneDistanceA','coneDistanceB'])$(id).hidden=!coneVisible;
 for(const id of ['coneAlphaA','coneAlphaB'])$(id).hidden=!coneVisible||!state.showGeometry;
 if(coneVisible){placeLabel('coneLabelA',vec(...c.a).multiplyScalar(state.a),c.near==='a'?'A · 近片':'A · 远片');placeLabel('coneLabelB',vec(...c.b).multiplyScalar(state.a),c.near==='b'?'B · 近片':'B · 远片');placeLabel('coneBalance',vec(state.r,-state.a*.22,0),stage===4?'整层球壳合力为 0':state.forceStep?'这一对合力为 0':'同一开口，反向配对');}
 if(coneVisible){
  const p=vec(state.r,0,0),a=vec(...c.a).multiplyScalar(state.a),b=vec(...c.b).multiplyScalar(state.a);
  placeLabel('coneDistanceA',a.clone().lerp(p,.5),(c.near==='a'?'s₁':'s₂')+' = '+c.sA.toFixed(2)+'a');
  placeLabel('coneDistanceB',b.clone().lerp(p,.5),(c.near==='b'?'s₁':'s₂')+' = '+c.sB.toFixed(2)+'a');
  const alpha='α = '+(Math.acos(c.cosAlpha)*180/Math.PI).toFixed(1)+'°';
  if(state.showGeometry){placeLabel('coneAlphaA',a.clone().lerp(p,.2),alpha);placeLabel('coneAlphaB',b.clone().lerp(p,.2),alpha);}
 }
 $('annotationLines').innerHTML='<g fill="none" stroke="#749eac" stroke-width=".85" opacity=".6">'+lines.join('')+'</g>';
}

function coneCurrent(){return ShellCone.pair(state.q,ShellCone.direction(state.theta,state.phi));}
function coneMesh(points,color,opacity,apex=null){
 const center=apex||points.slice(0,-1).reduce((sum,p)=>sum.add(vec(...p)),vec(0,0,0)).multiplyScalar(1/(points.length-1)).normalize();
 const vertices=[];for(let i=0;i<points.length-1;i++)vertices.push(...center.toArray(),...points[i],...points[i+1]);
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color,transparent:true,opacity,side:THREE.DoubleSide,depthWrite:false,depthTest:false}));guide.add(mesh);return mesh;
}
function drawConePair(direction,active=true){
 const c=ShellCone.pair(state.q,direction),boundary=ShellCone.outline(state.q,direction),p=vec(state.q,0,0),ca=gold,cb=cyan;
 const opacity=active?1:.28;
 for(const [end,color] of [['a',ca],['b',cb]]){
  const points=boundary[end].map(x=>x.map(v=>v*1.004));
  coneMesh(points,color,.52*opacity);guide.add(line(points.map(x=>vec(...x)),color,opacity));
  coneMesh(boundary[end],color,.045*opacity,p);
  for(let i=0;i<64;i+=16)guide.add(line([p,vec(...boundary[end][i])],color,.55*opacity));
 }
 guide.add(line([vec(...c.a),p,vec(...c.b)],0xc5b585,.6*opacity));
 if(state.stage>=3&&state.forceStep>0){
  currentForcePair=0;forceKind='sample';
  // Common visual scale: each vector is still computed from its area and distance.
  const scale=.42/c.gA;forceArrow(p,vec(...c.fa),scale,ca,opacity);forceArrow(p,vec(...c.fb),scale,cb,opacity);
 }
 if(active&&state.showGeometry){
  for(const [v,color] of [[c.a,ca],[c.b,cb]]){
   const end=vec(...v);guide.add(line([vec(0,0,0),end.clone().multiplyScalar(1.15)],color,.7));
   const towardP=p.clone().sub(end).normalize(),towardO=end.clone().negate().normalize(),arc=[];
   for(let i=0;i<=24;i++){const t=i/24;arc.push(end.clone().add(towardO.clone().lerp(towardP,t).normalize().multiplyScalar(.16)));}
   guide.add(line(arc,red,1));
  }
 }
 if(active&&state.section){
  const n=vec(1,0,0).cross(vec(...direction));if(n.length()<1e-6)n.set(0,0,1);n.normalize();
  const e=vec(1,0,0),f=n.clone().cross(e).normalize(),circle=[];
  for(let i=0;i<=128;i++){const t=i*TAU/128;circle.push(e.clone().multiplyScalar(Math.cos(t)).addScaledVector(f,Math.sin(t)));}
  guide.add(line(circle,0xd5dce2,.7));const plane=new THREE.Mesh(new THREE.CircleGeometry(1,96),new THREE.MeshBasicMaterial({color:0xa6c4c8,transparent:true,opacity:.045,side:THREE.DoubleSide,depthWrite:false}));plane.quaternion.setFromUnitVectors(vec(0,0,1),n);guide.add(plane);
 }
 return c;
}
function buildConeForces(){
 const direction=ShellCone.direction(state.theta,state.phi);
 if(state.stage===4){for(const [theta,phi] of [[.35,-.7],[.85,1.7],[1.3,-1.4]])drawConePair(ShellCone.direction(theta,phi),false);}
 drawConePair(direction,true);
}
for(const id of ['coneTheta','conePhi'])$(id).oninput=()=>{pauseMotion();state.theta=+$('coneTheta').value*Math.PI/180;state.phi=+$('conePhi').value*Math.PI/180;state.conePreview=true;geometryKey='';update();};
$('geometryToggle').onclick=()=>{state.showGeometry=!state.showGeometry;geometryKey='';update();};
$('sectionToggle').onclick=()=>{
 state.section=!state.section;state.showGeometry=state.section||state.showGeometry;
 if(state.section){const d=vec(...ShellCone.direction(state.theta,state.phi)),n=vec(1,0,0).cross(d);if(n.length()<1e-6)n.set(0,0,1);n.normalize();if(n.z<0)n.negate();yaw=Math.atan2(n.x,n.z);pitch=Math.asin(clamp(n.y,-1,1));zoom=1;}
 geometryKey='';update();
};
$('startExplore').onclick=()=>setView('outer');

for(const [id,region] of [['tagInner','inner'],['tagOuter','outer']]){const tag=$(id);tag.onclick=()=>setView(region);tag.onmouseenter=()=>setWholeHover(region);tag.onmouseleave=()=>setWholeHover(null);tag.onfocus=()=>setWholeHover(region);tag.onblur=()=>setWholeHover(null);}
$('tagCompose').onclick=()=>{if(state.stage===4&&state.view==='inner'&&state.forceStep>0){setView('whole');return;}state.forceStep=state.stage===3||state.view==='outer'?(state.forceStep>0?0:1):1;update()};
$('continueInner').onclick=()=>setView('inner');
$('tagIntegral').onclick=()=>{if(state.stage<4)setStage(4);else{state.forceStep=1;update()}};
for(const id of ['resultTag','zeroTag'])$(id).onclick=()=>showDrawer(true);
$('backStep').onclick=()=>{if(state.view==='whole')return;if(state.view==='outer'&&state.stage===4){setStage(3);state.forceStep=1;update();return;}if(state.stage>=3&&state.forceStep>0){state.forceStep=0;update();}else if(state.stage<=1){setView('whole');}else{const wasIntegral=state.stage===4;setStage(state.stage-1);if(wasIntegral){state.forceStep=1;update();}}};
$('returnWhole').onclick=()=>{showDrawer(false);setView('whole')};$('explainToggle').onclick=()=>showDrawer(!state.drawer);$('closeExplain').onclick=()=>showDrawer(false);
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
$('position').oninput=e=>{pauseMotion();state.r=+e.target.value;state.hoverLayer=null;geometryKey='';update()};$('layer').oninput=e=>{pauseMotion();state.fraction=+e.target.value;if(state.stage===1)state.hoverLayer={radius:layerRadius(state.r,state.fraction,state.view),region:state.view};geometryKey='';update()};$('circle').oninput=e=>{pauseMotion();state.u=+e.target.value;if(state.stage===2)state.ringPreview=state.u;geometryKey='';update()};
$('nextPair').onclick=()=>{pauseMotion();if(state.view==='outer'){state.theta=(state.theta+.53)%Math.PI;state.phi=(state.phi+.71+Math.PI)%(2*Math.PI)-Math.PI;state.conePreview=true;}else state.pair=(state.pair+1)%4;geometryKey='';update()};
$('cut').onclick=()=>{state.cut=!state.cut;update()};$('orbit').onclick=()=>{state.orbit=!state.orbit;updateReading()};$('resetCamera').onclick=()=>setCameraPreset('perspective');$('fullscreen').onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()};
function setCameraPreset(preset){pauseMotion();yaw=preset==='side'?Math.PI/2:.34;pitch=preset==='top'?Math.PI/2-.015:preset==='side'?0:.23;if(preset==='top')yaw=0;zoom=1;for(const button of document.querySelectorAll('[data-camera]'))button.setAttribute('aria-pressed',button.dataset.camera===preset);updateCamera();}
for(const button of document.querySelectorAll('[data-camera]'))button.onclick=()=>setCameraPreset(button.dataset.camera);
$('confirmSelection').onclick=()=>{if(state.stage===1&&state.hoverLayer)chooseLayer(state.hoverLayer.radius,state.view);else if(state.stage===2)confirmRing();};
for(const element of document.querySelectorAll('.model-tag,.side-panel,.drag-handle,#labelP')){element.addEventListener('pointerenter',()=>{readingHover=true;pauseMotion()});element.addEventListener('pointerleave',()=>{readingHover=false;pauseMotion()});}
for(const element of document.querySelectorAll('button,input,summary')){element.addEventListener('pointerdown',pauseMotion);element.addEventListener('keydown',pauseMotion);}
document.addEventListener('keydown',event=>{if(event.key==='Escape')showDrawer(false)});
window.addEventListener('resize',fitViewport);
document.addEventListener('visibilitychange',()=>last=0);window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);observer?.disconnect();bottomObserver?.disconnect();scene?.traverse(o=>{o.geometry?.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}});renderer?.dispose()},{once:true});
try{init()}catch(error){$('error').hidden=false;$('error').textContent='三维画面未能启动。'+error.message;console.error(error)}
})();
