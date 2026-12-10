let shown=false;
const q=document.querySelector('#q'),u=document.querySelector('#u'),out=document.querySelector('#result');
const prediction=document.querySelector('#prediction'),feedback=document.querySelector('#feedback');
function calc(a,n=12000){let sum=0;for(let k=0;k<n;k++){let x=-1+(k+.5)*2/n;sum+=(x-a)/Math.pow(1+a*a-2*a*x,1.5)/n}return sum}
function label(v,text,dx=0,dy=0){const p=project(v),d=devicePixelRatio||1;ctx.font=(16*d)+'px Microsoft YaHei';ctx.fillStyle='#fff';ctx.fillText(text,p[0]+dx*d,p[1]+dy*d)}
function invalidate(){shown=false;out.hidden=true;prediction.value='';feedback.textContent='位置已改变，请重新预测。';render()}
function render(){clear();const a=+q.value,b=+u.value,rr=Math.sqrt(Math.max(0,1-b*b));sphere();ring(b,'#efbd60',3);line([[-1.3,0,0],[2.7,0,0]],'#adbfcb');dot([0,0,0],'#7de2c1','O');dot([a,0,0],'#ff7377','P');dot([b,rr,0],'#efbd60','Q');line([[a,0,0],[b,rr,0]],'#efbd60',2);line([[b,rr,0],[b,0,0]],'#75c1cb',2);label([b,0,0],'H',-5,26);label([(a+b)/2,rr/2,0],'s',8,0);document.querySelector('#qv').textContent=a.toFixed(2);document.querySelector('#uv').textContent=b.toFixed(2);if(!shown)return;
if(a===1){out.textContent='质点处在理想零厚度壳面，本节不为这一点指定自身引力。';return}
if(a===0){out.textContent='球壳在球心的合力为0。中心质点模型在该点奇异，不能比较它的力。';return}
const num=calc(a),center=1/(a*a),density=(a-b)/(2*Math.pow(1+a*a-2*a*b,1.5));
out.textContent='整壳向内的圆环和约为 '+(-num).toFixed(8)+'，中心质量的向内力为 '+center.toFixed(8)+'。所选环每单位 u 的向内贡献为 '+density.toFixed(6)+'。'+(Math.abs(a-1)<.05?'接近壳面，固定圆环数误差会增大。':'数值比较还需要正文中的一般证明。')}
q.oninput=invalidate;u.oninput=render;
prediction.onchange=()=>{if(shown){shown=false;out.hidden=true;feedback.textContent='预测已修改，请再次提交。'}};
document.querySelector('#inside').onclick=()=>{q.value=.5;invalidate()};
document.querySelector('#outside').onclick=()=>{q.value=1.5;invalidate()};
document.querySelector('#boundary').onclick=()=>{q.value=1;invalidate()};
document.querySelector('#reveal').onclick=()=>{if(!prediction.value){feedback.textContent='请先选择一个预测。';return}shown=true;out.hidden=false;feedback.textContent='已记录预测，请与计算结果比较。';render()};
document.querySelector('#reset').onclick=()=>{q.value=1.5;u.value=.4;yaw=-.45;pitch=.3;invalidate();feedback.textContent='';document.querySelectorAll('details').forEach(x=>x.open=false)};
render();
