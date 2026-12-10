/* CPU-only application smoke test. This is not browser/visual acceptance. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const THREE={...require('./vendor/three.min.js')},ShellCone=require('./cone.js');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
class Element {
 constructor(tag='div',attrs={}){this.tag=tag;this.attrs=attrs;this.id=attrs.id;this.dataset={};for(const [k,v] of Object.entries(attrs))if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,x)=>x.toUpperCase())]=v;this.value=attrs.value||'';this.hidden='hidden'in attrs;this.style={};this.events={};this.children={};this.offsetWidth=120;this.offsetHeight=30;this.clientWidth=740;this.clientHeight=500;this.classList={toggle(){},add(){},remove(){}};}
 querySelector(selector){return this.children[selector]||(this.children[selector]=new Element());}
 addEventListener(event,fn){this.events[event]=fn;}
 setAttribute(k,v){this.attrs[k]=String(v);}
 getBoundingClientRect(){return {left:200,top:100,right:940,bottom:600,width:740,height:500};}
 prepend(){} setPointerCapture(){} scrollTop=0;
}
const elements=[];
for(const match of html.matchAll(/<([a-z][\w-]*)\b([^>]*)>/gi)){
 const attrs={};for(const a of match[2].matchAll(/([\w-]+)(?:="([^"]*)")?/g))attrs[a[1]]=a[2]||'';
 elements.push(new Element(match[1],attrs));
}
const ids=new Map();for(const e of elements)if(e.id){assert.ok(!ids.has(e.id),'Duplicate id '+e.id);ids.set(e.id,e);}
const document={getElementById(id){assert.ok(ids.has(id),'Missing DOM id '+id);return ids.get(id);},querySelector(selector){return new Element();},querySelectorAll(selector){if(selector.startsWith('[data-')){const key=selector.slice(6,-1);return elements.filter(e=>key in e.dataset);}return elements;},body:new Element(),addEventListener(){},hidden:false};
let errors=[];
THREE.WebGLRenderer=class {constructor(){this.domElement=new Element('canvas');}setPixelRatio(){}setClearColor(){}setSize(){}render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);}dispose(){}};
const context={THREE,ShellCone,document,window:{addEventListener(){}},console:{...console,error(...args){errors.push(args);}},matchMedia:()=>({matches:false}),devicePixelRatio:1,performance:{now:()=>0},ResizeObserver:class{observe(){}disconnect(){}},requestAnimationFrame:()=>1,cancelAnimationFrame(){}};
vm.createContext(context);
const source=fs.readFileSync(__dirname+'/app.js','utf8').replace('try{init()}','globalThis.test={state,setView,setStage,chooseLayer,previewLayer,selectCone,confirmRing,update,frame,worldScreen,pickCone,moveDrag,finishDrag,get yaw(){return yaw},get renderer(){return renderer},get arrows(){return arrows},get guide(){return guide},get chosenRing(){return chosenRing},get ringBands(){return ringBands}};try{init()}');
vm.runInContext(source,context);assert.equal(errors.length,0,JSON.stringify(errors));
const app=context.test,get=id=>document.getElementById(id),click=id=>get(id).onclick();
assert.equal(app.state.view,'whole');assert.equal(get('startExplore').hidden,false);
click('startExplore');assert.equal(app.state.view,'outer');assert.equal(get('confirmSelection').disabled,true);
app.previewLayer({radius:.75,region:'outer'});click('confirmSelection');assert.equal(app.state.stage,2);assert.equal(app.state.conePreview,false);assert.equal(get('confirmSelection').disabled,true);
// Trigger the real pointer preview/click handlers using a projected sphere point.
app.frame(16);
const hit=app.worldScreen(new THREE.Vector3(.32,.30,Math.sqrt(.75**2-.32**2-.30**2)));
const event={clientX:hit.x+200,clientY:hit.y+100,pointerId:1,preventDefault(){},stopPropagation(){},target:get('viewport')};
app.renderer.domElement.events.pointermove(event);app.update();assert.equal(app.state.conePreview,true);
app.renderer.domElement.events.pointerdown(event);app.renderer.domElement.events.pointerup(event);assert.equal(app.state.stage,3);
assert.equal(app.chosenRing.visible,false);assert.equal(app.ringBands.visible,false);assert.equal(app.arrows.children.length,0,'No forces before reveal');
click('tagCompose');assert.equal(app.state.forceStep,1);assert.ok(app.arrows.children.length>=4,'Two force vectors and visible shafts');assert.ok(get('coneReadout').innerHTML.includes('1 : 1'));
app.frame(24);
const directionBefore=app.state.theta,endpoint=ShellCone.pair(app.state.q,ShellCone.direction(app.state.theta,app.state.phi)).a;
const endpointScreen=app.worldScreen(new THREE.Vector3(...endpoint).multiplyScalar(app.state.a));
const down={...event,clientX:endpointScreen.x+200,clientY:endpointScreen.y+100};
get('coneHandle').events.pointerdown(down);get('coneHandle').events.pointermove({...down,clientX:down.clientX+15,clientY:down.clientY-15});app.update();get('coneHandle').events.pointerup({...down,clientX:down.clientX+15,clientY:down.clientY-15});
assert.notEqual(app.state.theta,directionBefore,'Dragging the cone handle changes the actual ray direction');
click('geometryToggle');assert.equal(app.state.showGeometry,true);click('sectionToggle');assert.equal(app.state.section,true);
const qBefore=app.state.q;get('position').oninput({target:{value:'.7'}});assert.notEqual(app.state.q,qBefore);assert.ok(app.state.a>app.state.r);
click('tagIntegral');app.frame(32);assert.equal(app.state.stage,4);assert.equal(get('analysisHandoff').hidden,false);assert.equal(get('coneHandle').hidden,false);
const theta=app.state.theta;click('nextPair');assert.notEqual(app.state.theta,theta);
click('backStep');assert.equal(app.state.stage,3);assert.equal(app.state.forceStep,1);click('tagIntegral');assert.equal(app.state.stage,4);
click('continueInner');assert.equal(app.state.view,'inner');assert.equal(get('coneControls').hidden,true);
app.previewLayer({radius:.3,region:'inner'});click('confirmSelection');get('circle').oninput({target:{value:'.3'}});click('confirmSelection');assert.equal(app.state.stage,3);assert.equal(app.chosenRing.visible,true);
click('tagCompose');click('tagIntegral');assert.equal(app.state.stage,4);click('tagCompose');click('tagCompose');assert.equal(app.state.view,'whole');assert.equal(get('wholeResult').hidden,false);
// Extreme allowed layer/P combinations must remain geometrically valid.
for(const r of [.2,.5,.8])for(const f of [0,.5,1])for(const theta of [0,90,180]){
 app.setView('outer');get('position').oninput({target:{value:r}});get('layer').oninput({target:{value:f}});click('confirmSelection');get('coneTheta').value=theta;get('coneTheta').oninput();click('confirmSelection');click('tagCompose');app.frame(100);assert.ok(app.state.q<1);assert.ok(!get('coneReadout').innerHTML.includes('NaN'));
}
assert.equal(errors.length,0,JSON.stringify(errors));
// Every lesson stage must resume the user's enabled orbit after the pause.
for(const view of ['whole','outer','inner'])for(const stage of view==='whole'?[0]:[1,2,3,4]){
 app.setView(view);if(stage>=2){app.chooseLayer(view==='outer'?.75:.3,view);if(stage>=3){if(view==='outer'){get('coneTheta').value=60;get('coneTheta').oninput();}else get('circle').oninput({target:{value:'.3'}});click('confirmSelection');}if(stage===4)app.setStage(4);}
 app.renderer.domElement.events.pointerleave();app.frame(2100);const startYaw=app.yaw;app.frame(2200);assert.ok(app.yaw>startYaw,`${view}/${stage} must orbit`);
 click('orbit');const stoppedYaw=app.yaw;app.frame(2300);assert.equal(app.yaw,stoppedYaw,'Manual pause persists');
 click('orbit');app.frame(2400);assert.ok(app.yaw>stoppedYaw,'Manual resume works');
 get('position').oninput({target:{value:'.5'}});const inputYaw=app.yaw;app.frame(1000);assert.equal(app.yaw,inputYaw,'Input pauses motion');app.frame(2500);assert.ok(app.yaw>inputYaw,'Input pause expires');
}
console.log('PASS: application startup, real raycast pointer selection, reveal, geometric overlays, P/layer changes, both lesson branches, return, and 27 endpoint cases.');
console.log('PASS: auto-orbit resumes in all 9 lesson states; manual pause/resume and parameter-input delay persist.');
console.log('LIMIT: DOM/renderer are mocked. Browser display, real pointer capture, touch and GPU rendering remain unverified.');
