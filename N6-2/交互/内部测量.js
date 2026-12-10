let shown=false;
const q=document.querySelector('#q'),c=document.querySelector('#c'),model=document.querySelector('#model');
const prediction=document.querySelector('#prediction'),out=document.querySelector('#reading'),feedback=document.querySelector('#feedback');
function field(x,radius){return x===0?0:x<radius?-x/radius**3:-1/x**2}
function invalidate(){shown=false;out.hidden=true;prediction.value='';feedback.textContent='参数已改变，请重新预测。';render()}
function render(){clear();sphere();if(model.value==='core')sphere(+c.value,'#efbd60');dot([0,0,0],'#7de2c1','O');dot([+q.value,0,0],'#ff7377','P');document.querySelector('#qv').textContent=(+q.value).toFixed(2);document.querySelector('#cv').textContent=(+c.value).toFixed(2)+'R';if(!shown)return;const A=field(+q.value,1),B=field(+q.value,+c.value);out.textContent='A 的径向力为 '+A.toFixed(6)+'，B 为 '+B.toFixed(6)+'。';const expected=Math.abs(A-B)<1e-10?'same':Math.abs(B)>Math.abs(A)?'core':'uniform';feedback.textContent=prediction.value===expected?'预测与当前模型的计算一致。请解释哪些薄层参与了合力。':'请对照两种读数，重新检查测量半径内的质量。'}
q.oninput=c.oninput=invalidate;model.onchange=render;
prediction.onchange=()=>{if(shown){shown=false;out.hidden=true;feedback.textContent='预测已修改，请再次提交。'}};
document.querySelector('#external').onclick=()=>{q.value=1.5;invalidate()};document.querySelector('#internal').onclick=()=>{q.value=.25;invalidate()};
document.querySelector('#reveal').onclick=()=>{if(!prediction.value){feedback.textContent='请先选择一个预测。';return}shown=true;out.hidden=false;render()};
document.querySelector('#reset').onclick=()=>{q.value=1.5;c.value=.5;model.value='uniform';yaw=-.45;pitch=.3;invalidate();feedback.textContent='';document.querySelectorAll('details').forEach(x=>x.open=false)};
render();
