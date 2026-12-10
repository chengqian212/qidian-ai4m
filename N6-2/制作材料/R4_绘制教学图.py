"""R4: parameter-driven teaching diagrams. Run with the project's Python env."""
from pathlib import Path
import json
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Circle, Rectangle, Polygon, Arc
from PIL import Image, ImageOps, ImageDraw, ImageFont

ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'图示'
INK='#26354d';BLUE='#466bb7';TEAL='#158b91';GOLD='#c58c27';RED='#bf605d';PALE='#e9eff9';BG='#fafbfE';GRAY='#9ba9bd'
plt.rcParams.update({'font.sans-serif':['Microsoft YaHei','DejaVu Sans'],'font.size':15,'axes.unicode_minus':False,'mathtext.fontset':'dejavusans','savefig.facecolor':BG})
records=[]
def canvas(title,n=1,height=5.1):
 fig,axs=plt.subplots(1,n,figsize=(9 if n==1 else 11,height),squeeze=False)
 fig.patch.set_facecolor(BG);fig.subplots_adjust(left=.035,right=.97,top=.74,bottom=.17,wspace=.22)
 fig.text(.04,.94,title,fontsize=22,color=INK,weight='bold',va='top')
 for ax in axs[0]:ax.set_aspect('equal');ax.axis('off');ax.set_facecolor(BG)
 return fig,list(axs[0])
def save(fig,name,role,meaning):
 fig.savefig(OUT/(name+'.png'),dpi=160)
 plt.close(fig);records.append({'file':name+'.png','role':role,'explains':meaning,'source':'制作材料/R4_绘制教学图.py'})
def note(fig,text):fig.text(.04,.045,text,fontsize=13,color='#5e6d84',va='bottom')
def title(ax,text):ax.set_title(text,fontsize=16,color=INK,pad=10,loc='left')
def text(ax,x,y,s,color=INK,size=15,ha='left',va='center',**kw):return ax.text(x,y,s,color=color,fontsize=size,ha=ha,va=va,**kw)
def segment(ax,a,b,color=GRAY,lw=1.4,ls='-',alpha=1):ax.plot([a[0],b[0]],[a[1],b[1]],color=color,lw=lw,ls=ls,alpha=alpha,zorder=2)
def arrow(ax,a,b,color=BLUE,lw=2.4,style='-|>',scale=17):ax.annotate('',xy=b,xytext=a,arrowprops={'arrowstyle':style,'color':color,'lw':lw,'mutation_scale':scale},zorder=8)
def dot(ax,p,label,off=(.04,.09),color=INK):ax.plot(*p,'o',ms=6,color=color,zorder=9);text(ax,p[0]+off[0],p[1]+off[1],label,color,14)
def circ(ax,r=1,color=BLUE,center=(0,0),fill=False,alpha=1,lw=2.1,ls='-'):
 ax.add_patch(Circle(center,r,fill=fill,facecolor=color if fill else 'none',edgecolor=color,lw=lw,alpha=alpha,ls=ls,zorder=1))
def shell(ax,q=.5,R=1,color=BLUE,limit=(-1.3,1.8,-1.25,1.35)):
 ax.set(xlim=limit[:2],ylim=limit[2:]);circ(ax,R,color);segment(ax,(-1.12,0),(max(q+.25,1.15),0),GRAY,.9);dot(ax,(0,0),'O',(-.12,-.16));dot(ax,(q,0),'P',(.06,-.16),RED)
def dimension(ax,a,b,label,offset=(0,.07),color=INK,size=14):
 arrow(ax,a,b,color,1.2,'<->',12);m=(np.array(a)+np.array(b))/2;text(ax,*(m+offset),label,color,size,ha='center')
def endpoints(q=.5,t=np.deg2rad(40)):
 p=np.array([q,0]);d=np.array([np.cos(t),np.sin(t)]);h=np.sqrt(1-q*q*np.sin(t)**2)
 return p,p+(h-q*np.cos(t))*d,p-(h+q*np.cos(t))*d,d
def cone(ax,q=.5,forces=False,normals=False):
 shell(ax,q,limit=(-1.35,1.45,-1.25,1.35));p,a,b,d=endpoints(q)
 for t in [np.deg2rad(36),np.deg2rad(44)]:
  _,aa,bb,_=endpoints(q,t);segment(ax,bb,aa,GOLD,1,alpha=.6)
 for point,col,label in [(a,GOLD,'A'),(b,TEAL,'B')]:
  phi=np.arctan2(point[1],point[0]);ends=[endpoints(q,np.deg2rad(t))[1 if label=='A' else 2] for t in [36,44]]
  angles=[phi+(np.arctan2(v[1],v[0])-phi+np.pi)%(2*np.pi)-np.pi for v in ends];ang=np.linspace(min(angles),max(angles),30)
  ax.plot(np.cos(ang),np.sin(ang),color=col,lw=8,solid_capstyle='round',zorder=5)
  dot(ax,point,label,(.07,.08),col)
 segment(ax,b,a,GOLD,1.3)
 if normals:
  for v,col in [(a,GOLD),(b,TEAL)]:
   segment(ax,(0,0),v,BLUE,2);u=-v/np.linalg.norm(v);w=(p-v)/np.linalg.norm(p-v)
   aa=np.arctan2(u[1],u[0]);delta=(np.arctan2(w[1],w[0])-aa+np.pi)%(2*np.pi)-np.pi
   ar=np.linspace(aa,aa+delta,32);ax.plot(v[0]+.19*np.cos(ar),v[1]+.19*np.sin(ar),color=RED,lw=1.7)
   direction=(u+w)/np.linalg.norm(u+w);loc=v+.30*direction;text(ax,*loc,r'$\alpha$',RED,17,ha='center')
 if forces:
  arrow(ax,p,p+.36*d,GOLD,3.5);arrow(ax,p,p-.36*d,TEAL,3.5)
 return p,a,b,d

# Opening: the same P, three different mass objects; no force answer is revealed.
fig,axs=canvas('先把一颗实心球，拆成同心薄壳',3)
for ax,r,head in zip(axs,[1,.88,.34],['实心球','一层包住 P 的薄壳','另一层：P 在壳外']):
 shell(ax,.6,R=r,limit=(-1.25,1.45,-1.2,1.3));title(ax,head)
 if r==1:
  circ(ax,1,BLUE,fill=True,alpha=.10)
  for rad in [.25,.5,.75]:circ(ax,rad,BLUE,alpha=.45,lw=1)
 else:text(ax,0,-1.05,'只看这一层的质量',size=13,ha='center')
note(fig,'O 是球心，P 是测量位置；三幅图的 P 不移动。薄壳内部为空。')
save(fig,'F6-2c_薄球壳模型','question','从实心球到薄壳；同一个P与不同半径薄壳的位置关系')

fig,[ax]=canvas('只比两片：面积相同，距离不同')
shell(ax,.5,limit=(-1.55,1.9,-1.25,1.4))
for angle,c,label in [(0,GOLD,'近片 dS'),(np.pi,TEAL,'远片 dS')]:
 t=np.linspace(angle-.09,angle+.09,30);ax.plot(np.cos(t),np.sin(t),color=c,lw=8);text(ax,np.cos(angle)*1.12,.22,label,c,16,ha='left' if angle==0 else 'right')
dimension(ax,(-1,-.55),(.5,-.55),r'$R+r$',(0,-.14),TEAL)
dimension(ax,(.5,.62),(1,.62),r'$R-r$',(0,.13),GOLD)
note(fig,'两片的球面面积相等，其余球面仍有质量。现在还不能判断整个球壳的合力。')
save(fig,'F6-2d_等面积球面片','question','等面积近远片与整壳合力不同；不预先给答案')

fig,[ax]=canvas('换一种配法：以 P 为顶点的反向窄锥')
p,a,b,d=cone(ax);text(ax,a[0]+.18,a[1]-.2,'近片',GOLD,16);text(ax,b[0]-.15,b[1]-.2,'远片',TEAL,16,ha='right')
text(ax,*(p*.45+a*.55+np.array([.10,-.15])),r'$s_1$',GOLD,18)
text(ax,*(p*.5+b*.5+np.array([.0,-.17])),r'$s_2$',TEAL,18)
note(fig,'通过 O、P 和窄锥轴的截面。两端是同一空间开口截出的球面片，远片通常更大。')
save(fig,'F6-2a_窄锥配对','process','以P为共同顶点，正反射线到同一球面的两个端点')

fig,axs=canvas('先看等腰三角形，再分别放大两个角',3,height=5.8)
ax=axs[0];ax.set(xlim=(-1.25,1.3),ylim=(-1.4,1.25));title(ax,'整体：只保留中心弦')
p,a,b,d=endpoints();circ(ax,1);segment(ax,b,a,GOLD,2)
for v,label,off in [(a,'A',(.07,.10)),(b,'B',(-.20,-.12))]:
 segment(ax,(0,0),v,BLUE,2);dot(ax,v,label,off,BLUE)
dot(ax,(0,0),'O',(-.20,.13));dot(ax,p,'P',(.03,-.22),RED)
text(ax,0,-1.27,r'$OA=OB=R$',BLUE,17,ha='center')
for ax,label,ray_label,sign in zip(axs[1:],['A','B'],['AB','BA'],[1,-1]):
 title(ax,label+' 点：转向放大');ax.set(xlim=(-.25,1.6),ylim=(-.8,.85))
 alpha=np.arccos(abs(a@d));origin=np.array([0.,0.])
 segment(ax,origin,(1.3,0),BLUE,2.2)
 tip=1.3*np.array([np.cos(alpha),sign*np.sin(alpha)]);segment(ax,origin,tip,GOLD,2.2)
 dot(ax,origin,label,(-.18,-.18));text(ax,1.34,-.12,label+'O',BLUE,16)
 text(ax,tip[0]+.04,tip[1]+sign*.13,ray_label,GOLD,16)
 ar=np.linspace(0,sign*alpha,40);ax.plot(.46*np.cos(ar),.46*np.sin(ar),color=RED,lw=2)
 mid=.46*np.array([np.cos(alpha/2),sign*np.sin(alpha/2)])
 ax.annotate(r'$\alpha$',xy=mid,xytext=(.57,-sign*.55),fontsize=20,color=RED,ha='center',arrowprops={'arrowstyle':'-','color':RED,'lw':1})
note(fig,'两个 α 都是半径与弦的夹角，对应等腰三角形的两个底角。局部图只转向、放大，角度不变。')
save(fig,'F6-2e_两端法线与角','process','两端法线与窄锥轴的锐角相等')

fig,[ax]=canvas('开口不变：距离放大 s 倍，面积放大 s² 倍')
ax.set(xlim=(-.3,3.4),ylim=(-1.05,1.15));p=np.array([0,0]);dot(ax,p,'P',(-.12,-.15),RED)
for rad,col,label in [(1,GOLD,r'$\mathrm{d}\Omega$'),(2.5,TEAL,r'$s^2\mathrm{d}\Omega$')]:
 t=np.linspace(-.23,.23,50);xx=rad*np.cos(t);yy=rad*np.sin(t);ax.plot(xx,yy,color=col,lw=7)
 ax.add_patch(Polygon(np.vstack([p,np.c_[xx,yy],p]),color=col,alpha=.08));text(ax,rad,.7,label,col,20,ha='center')
 yy=-.60 if rad==1 else -.88
 dimension(ax,(0,yy),(rad,yy),'1' if rad==1 else r'$s$',(0,-.10),col)
for theta in [-.23,.23]:segment(ax,p,(2.5*np.cos(theta),2.5*np.sin(theta)),GRAY,1.1)
note(fig,'两块弧面都以 P 为球心；这里解释空间开口的面积缩放，还没有处理原球壳的倾斜。')
save(fig,'F6-2f_立体角与缩放','process','辅助球面截片随半径平方缩放')

fig,[ax]=canvas('倾斜的小片，要先投影到垂直射线的平面')
ax.set(xlim=(-.8,2.8),ylim=(-1,1.2));alpha=.48;l=1.45;v=np.array([-np.sin(alpha),np.cos(alpha)])
a=v*l/2;b=-a;segment(ax,a,b,GOLD,5);segment(ax,(1.25,a[1]),(1.25,b[1]),TEAL,5)
for point in [a,b]:segment(ax,point,(1.25,point[1]),GRAY,1,ls='--')
arrow(ax,(0,0),(.65,0),RED,1.4);arrow(ax,(0,0),(.65*np.cos(alpha),.65*np.sin(alpha)),BLUE,1.5)
t=np.linspace(0,alpha,30);ax.plot(.32*np.cos(t),.32*np.sin(t),color=RED);text(ax,.4,.10,r'$\alpha$',RED,17)
text(ax,-.56,.35,r'$\ell$',GOLD,20);text(ax,1.4,0,r'$\ell\cos\alpha$',TEAL,19)
text(ax,1.9,.65,'射线 →',RED,16);text(ax,.5,.47,'法线',BLUE,14)
text(ax,.45,-.8,r'$\mathrm{d}A=b\ell$'+'     '+r'$\mathrm{d}A_{\perp}=b\ell\cos\alpha$',size=18,ha='center')
note(fig,'这是小矩形的侧视图：垂直纸面的宽度 b 不变，图中的斜宽 ℓ 缩短。')
save(fig,'F6-2g_面积投影','process','切平面微元的射线投影面积等于dA cosα')

fig,axs=canvas('质量更多与距离更远，在平方反比下恰好补偿',2)
p,a,b,d=cone(axs[0],forces=True);title(axs[0],'两股力都作用在同一个 P')
ax=axs[1];ax.set(xlim=(0,1),ylim=(0,1));ax.set_aspect('auto');title(ax,'只比较同一对微元')
text(ax,.5,.82,'远片面积增大的倍数',TEAL,17,ha='center',transform=ax.transAxes)
text(ax,.5,.64,r'$\frac{\mathrm{d}A_2}{\mathrm{d}A_1}=\left(\frac{s_2}{s_1}\right)^2$',INK,19,ha='center',transform=ax.transAxes)
text(ax,.5,.44,'恰好等于距离平方的倍数',GOLD,17,ha='center',transform=ax.transAxes)
text(ax,.5,.20,r'$\mathrm{d}F_1=\mathrm{d}F_2$',BLUE,23,ha='center',transform=ax.transAxes)
note(fig,'面片放大仅为看清；等式按微元理解。箭头等大、共线、反向，所以这一对的合力为零。')
save(fig,'F6-2i_窄锥受力总结','result','面积距离补偿对应同一个P处的等大反向力')

# A projected 3D ring followed by an exact plane force decomposition.
fig,axs=canvas('把圆环、几何关系和受力分开看',3,height=6.2)
ax=axs[0];ax.set(xlim=(-1.25,2.05),ylim=(-1.5,1.45));title(ax,'① 金色是一整圈')
n=np.array([.35,.18,1]);n/=np.linalg.norm(n);e=np.array([1.,0,-.35]);e/=np.linalg.norm(e);f=np.cross(n,e)
proj=lambda xyz:np.array([np.dot(xyz,e),np.dot(xyz,f)])
circ(ax,1,BLUE,lw=1.5);t=np.linspace(0,2*np.pi,160)
for u in [-.5,0,.5]:
 rr=np.sqrt(1-u*u);z=np.array([proj([u,rr*np.cos(v),rr*np.sin(v)]) for v in t]);ax.plot(z[:,0],z[:,1],color=GRAY,lw=.9,alpha=.7)
u=.55;rr=np.sqrt(1-u*u);z=np.array([proj([u,rr*np.cos(v),rr*np.sin(v)]) for v in t]);ax.plot(z[:,0],z[:,1],color=GOLD,lw=3)
pp=proj([1.7,0,0]);dot(ax,proj([0,0,0]),'O',(-.13,-.14));dot(ax,pp,'P',(.05,-.14),RED)
for xyz,label in [([u,rr,0],'Q'),([u,-rr,0],'Q′')]:
 v=proj(xyz);segment(ax,v,pp,GRAY,1,ls='--');dot(ax,v,label,(.04,.13 if label=='Q' else -.16),GOLD)
ax=axs[1];title(ax,'② 只看距离，不画力');ax.set(xlim=(-.3,2.1),ylim=(-1.15,1.45))
q=np.array([u,rr]);p=np.array([1.7,0]);segment(ax,(0,0),(1.95,0),GRAY)
segment(ax,(0,0),q,BLUE,1.7);segment(ax,q,(u,0),GOLD,2);segment(ax,q,p,GRAY,1.5)
dot(ax,(0,0),'O',(-.15,-.20));dot(ax,(u,0),'H',(.04,-.20));dot(ax,q,'Q',(-.08,.16),GOLD);dot(ax,p,'P',(.04,-.20),RED)
text(ax,.02,.55,'R',BLUE,15);text(ax,1.04,.64,'s',GRAY,16)
for xx in [u,1.7]:segment(ax,(xx,-.08),(xx,-.64),GRAY,1,ls='--')
dimension(ax,(u,-.6),(1.7,-.6),r'$r-x$',(0,-.24),INK,16)
text(ax,u,-1.02,'H 的轴坐标是 x',size=13,ha='center')
ax=axs[2];title(ax,'③ 只看力，不画球壳');ax.set(xlim=(-.9,1.6),ylim=(-1.55,1.5))
origin=np.array([1.2,0.25]);component=.46*(1.7-u);vertical=.46*rr
for sign in [1,-1]:
 tip=origin+np.array([-component,sign*vertical]);arrow(ax,origin,tip,GOLD,2.5,scale=14)
 segment(ax,tip,(tip[0],origin[1]),TEAL,1.2,ls='--')
 arrow(ax,origin,origin+np.array([0,sign*vertical]),TEAL,1.8,scale=12)
arrow(ax,origin,origin+np.array([-component,0]),BLUE,2.5,scale=14);dot(ax,origin,'P',(.08,-.04),RED)
text(ax,.5,1.12,'横向：等大反向',TEAL,13,ha='center')
text(ax,.1,-.47,'轴向：两个相同分量',BLUE,13,ha='center')
start=np.array([1.2,-1.05]);arrow(ax,start,start+np.array([-2*component,0]),BLUE,3,scale=14);dot(ax,start,'P',(.08,-.04),RED)
text(ax,.35,-1.39,'合力单独画在下方',BLUE,13,ha='center')
note(fig,'② 的细线表示距离；③ 的箭头才表示力。下方合力的长度，是上方一个轴向分量的两倍。')
save(fig,'F6-2b_圆环分量','process','三维圆环与平面截面对应；横向分力抵消与轴向合成')

fig,axs=canvas('球面带的弧宽，与轴向宽度不同',2)
theta=np.deg2rad(50);v=np.array([np.cos(theta),np.sin(theta)])
ax=axs[0];ax.set(xlim=(-1.22,1.4),ylim=(-1.45,1.28));circ(ax,1);dot(ax,(0,0),'O',(-.16,-.18));title(ax,'整体：圈周长由环半径决定')
segment(ax,(0,0),v,BLUE,2);segment(ax,(v[0],0),v,TEAL,2)
segment(ax,(0,0),(1.25,0),GRAY,1);text(ax,1.28,-.08,'x',GRAY,14)
tt=np.linspace(theta-.065,theta+.065,32);ax.plot(np.cos(tt),np.sin(tt),color=GOLD,lw=6)
text(ax,v[0]+.10,.35,r'$R\sin\theta$',TEAL,16);text(ax,.23,.54,r'$R$',BLUE,17)
tt=np.linspace(0,theta,30);ax.plot(.25*np.cos(tt),.25*np.sin(tt),color=RED);text(ax,.31,.13,r'$\theta$',RED,17)
text(ax,-1.0,-1.22,r'周长 $2\pi R\sin\theta$',size=14)
ax=axs[1];ax.set(xlim=(-.2,1.5),ylim=(-.25,1.15));title(ax,'局部放大：用切线近似短弧')
aa=np.array([1.,.10]);bb=aa+.9*np.array([-np.sin(theta),np.cos(theta)]);cc=np.array([bb[0],aa[1]])
segment(ax,aa,bb,GOLD,4);segment(ax,aa,cc,TEAL,2);segment(ax,cc,bb,GRAY,1.3,ls='--')
text(ax,.66,.64,r'$R\,|\mathrm{d}\theta|$',GOLD,18);text(ax,.63,-.03,r'$|\mathrm{d}x|$',TEAL,18,ha='center')
arc=np.linspace(-np.pi/2,-np.pi/2+theta,30);ax.plot(bb[0]+.22*np.cos(arc),bb[1]+.22*np.sin(arc),color=RED);text(ax,bb[0]+.12,bb[1]-.29,r'$\theta$',RED,16)
text(ax,.65,.96,r'$|\mathrm{d}x|=R\sin\theta\,|\mathrm{d}\theta|$',INK,17,ha='center')
note(fig,'局部图放大显示宽度关系。周长乘经线弧宽后，得到 dA = 2πR |dx|，而非周长直接乘轴宽。')
save(fig,'F6-2h_球面带宽度','process','局部切线三角形解释弧宽到轴宽的sinθ投影')

fig,[ax]=canvas('球外测量：先认清半径与距离')
shell(ax,1.65,limit=(-1.25,2.15,-1.25,1.4));dimension(ax,(0,-.55),(1.65,-.55),r'$r=OP$',(0,-.14));arrow(ax,(0,0),(0,1),TEAL,1.5);text(ax,-.21,.6,'R',TEAL,17);text(ax,-1.13,1.15,'均匀薄球壳，质量 M',size=16)
note(fig,'R 是壳半径；r 是测量点到球心的距离。球面上的各处到 P 的距离通常不同。')
save(fig,'E6-2_球外情境','question','球外测量的R/r/M与P对象')

fig,axs=canvas('从同一个 P，分别量到近端和远端',2,height=6.1)
for ax,q,heading in zip(axs,[1.65,.45],['P 在壳外：r > R','P 在壳内：0 < r < R']):
 shell(ax,q,limit=(-1.4,2.1,-2.25,1.35));title(ax,heading)
 for v,label,off in [((-1,0),'远端',(-.32,.25)),((1,0),'近端',(.06,.25))]:dot(ax,v,label,off,BLUE)
 for xx,yy in [(-1,-1.35),(q,-1.95),(1,-1.85)]:segment(ax,(xx,-.08),(xx,yy),GRAY,.9,ls='--')
 dimension(ax,(-1,-1.35),(q,-1.35),'最远距离？',(0,-.24),TEAL,15)
 dimension(ax,(min(1,q),-1.85),(max(1,q),-1.85),'最近距离？',(0,-.24),GOLD,15)
note(fig,'虚线把三个端点的位置引到下方。两条尺寸线分别从 P 量到远端、近端；先写出它们的长度。')
save(fig,'F6-2j_内外距离','question','内外两种最近端与最远端；不预泄露预测答案')

fig,axs=canvas('接近壳面时，把很小的间隙单独放大看',3,height=5.7)
for ax,q,heading in zip(axs[:2],[.55,.97],['① 离壳面较远','② 接近壳面，仍在壳内']):
 shell(ax,q,limit=(-1.2,1.8,-1.2,1.25));title(ax,heading);ax.plot([1,1],[-.12,.12],color=GOLD,lw=5)
 if q==.55:ax.annotate('间隙 0.45R',xy=((1+q)/2,0),xytext=(.8,.9),color=GOLD,fontsize=14,arrowprops={'arrowstyle':'->','color':GOLD})
 else:ax.add_patch(Rectangle((.86,-.2),.3,.4,fill=False,edgecolor=RED,lw=1.3,ls='--'))
ax=axs[2];title(ax,'③ 只放大②中的间隙');ax.set(xlim=(.94,1.06),ylim=(-.07,.07))
yy=np.linspace(-.065,.065,80);ax.plot(np.sqrt(1-yy**2),yy,color=GOLD,lw=3)
dot(ax,(.97,0),'P',(-.008,.014),RED);segment(ax,(.95,0),(1.025,0),GRAY,.8)
for xx in [.97,1]:segment(ax,(xx,-.005),(xx,-.035),GRAY,.8,ls='--')
dimension(ax,(.97,-.035),(1,-.035),'0.03R',(0,-.014),GOLD,15)
text(ax,1.015,.047,'壳面',GOLD,15)
note(fig,'③ 把②的虚线框放大，P 与壳面之间仍有间隙。越接近壳面，附近的小片需要分得越细。')
save(fig,'壳面','process','接近壳面位置与非零间隙')

fig,[ax]=canvas('先看位置关系：这一层包住 P 吗？')
shell(ax,.55,limit=(-1.35,2.05,-1.25,1.3));circ(ax,.55,GOLD,lw=1.8,ls='--')
for radius,col in [(.18,TEAL),(.32,TEAL),(.8,BLUE)]:circ(ax,radius,col,lw=2)
dimension(ax,(0,-.60),(.55,-.60),r'$r$',(0,-.13),GOLD)
for xx in [0,.55]:segment(ax,(xx,0),(xx,-.60),GRAY,.8,ls='--')
ax.annotate('内侧薄壳：a < r\nP 在这一层外面',xy=(-.27,.17),xytext=(-1.28,1.07),fontsize=15,color=TEAL,arrowprops={'arrowstyle':'->','color':TEAL},ha='left')
ax.annotate('外侧薄壳：a > r\n这一层包住 P',xy=(.63,.49),xytext=(1.05,.70),fontsize=15,color=BLUE,arrowprops={'arrowstyle':'->','color':BLUE})
note(fig,'金色虚线的半径是 r；蓝色壳包住 P，青色壳位于 P 以内。先判断点与每层的位置关系。')
save(fig,'球体','question','同一个P下的两组层，文字引线直接对应具体球壳')

fig,axs=canvas('先分别计算两组薄壳，再合成整个球体',3)
for ax,rad,head in zip(axs,[.86,.32,1],['外侧层 a > r','内侧层 a < r','合成实心球的结果']):
 shell(ax,.55,R=rad,limit=(-1.2,1.55,-1.65,1.25));title(ax,head)
 if rad==.86:text(ax,0,-1.35,'包住 P → 合力为零',BLUE,14,ha='center')
 elif rad==.32:
  dot(ax,(0,0),'',color=TEAL);arrow(ax,(.55,0),(.09,0),TEAL,2.6);text(ax,0,-1.35,'等效到 O，再累加质量',TEAL,14,ha='center')
 else:
  circ(ax,.55,TEAL,fill=True,alpha=.15);arrow(ax,(.55,0),(.1,0),TEAL,2.7);text(ax,0,-1.35,r'$F_r=-\frac{GmM(r)}{r^2}$',INK,14,ha='center')
note(fig,'只有测量半径以内的质量 M(r) 参与合力；这不是把整个实心球内部都当成零引力。')
save(fig,'F6-2k_薄层合成','result','外层零作用加内层中心质量等效得到M(r)')

fig,axs=canvas('球外的 P，在每一层薄壳之外',2)
for ax,head in zip(axs,['把同心薄壳逐层相加','外部作用等效于球心处的总质量']):
 ax.set(xlim=(-1.22,2.1),ylim=(-1.2,1.25));title(ax,head);dot(ax,(1.65,0),'P',(.06,-.16),RED);dot(ax,(0,0),'O',(-.15,-.16))
 if ax is axs[0]:
  for rad in [.25,.5,.75,1]:circ(ax,rad,BLUE,lw=1.7)
 else:circ(ax,1,GRAY,lw=1,ls='--');dot(ax,(0,0),'M',(.08,.20),TEAL)
 arrow(ax,(1.65,0),(1.03,0),TEAL,3)
note(fig,'各层的等效位置都是同一个 O，因此质量可以相加；这个外部等效不要求均匀体密度。')
save(fig,'F6-2l_球外等效','result','同一个球心的质量叠加解释开场地球问题')

fig,axs=canvas('总质量与参考半径相同，在相同位置比较',2)
for ax,core,head in zip(axs,[1,.5],['A · 均匀填满半径 R','B · 相同质量放进核心']):
 ax.set(xlim=(-1.22,2.05),ylim=(-1.3,1.4));title(ax,head)
 circ(ax,1,BLUE,lw=1.8,ls='-' if core==1 else '--');circ(ax,core,TEAL,fill=True,alpha=.17 if core==1 else .35)
 dot(ax,(0,0),'O',(-.16,-.17));dot(ax,(.25,0),'',color=RED);dot(ax,(1.5,0),'',color=GOLD)
 text(ax,.25,.24,'内部位置',RED,13,ha='center');text(ax,1.5,.24,'外部位置',GOLD,13,ha='center')
 dimension(ax,(0,-.50),(1.5,-.50),r'$r_1=1.5R$',(0,-.16),GOLD)
 text(ax,-.85,-1.1,'总质量 M',INK,14)
 if core<1:text(ax,.35,1.17,'核心外为空',BLUE,13,ha='center');dimension(ax,(0,.60),(.5,.60),r'$cR$',(0,.13),TEAL)
note(fig,'红点：r = 0.25R；金点：r = 1.5R。先在两图的金点处比较，再到两图的红点处比较。')
save(fig,'反演','question','两个模型公平比较的相同r、R和M；空核心外部明确标出')

fig,[ax]=canvas('缓慢向外搬运：外力与引力等大反向')
ax.set(xlim=(-1.15,2.8),ylim=(-1.13,1.22));circ(ax,1,BLUE,fill=True,alpha=.10);circ(ax,1,BLUE,lw=1.8);segment(ax,(0,0),(2.6,0),GRAY,.9)
for q,label in [(1.2,'aR'),(2.,'bR')]:
 dot(ax,(q,0),label,(.02,-.19),RED);length=.65/q**2
 arrow(ax,(q,0),(q+length,0),GOLD,3,scale=12);arrow(ax,(q,0),(q-length,0),BLUE,2.7,scale=12)
 text(ax,q,.25,r'$F_{ext}$',GOLD,15,ha='center');text(ax,q,-.42,r'$F_g$',BLUE,15,ha='center')
dimension(ax,(1.2,.74),(2,.74),'向外位移',(0,.14),TEAL)
note(fig,'金色 Fext 是向外的拉力，蓝色 Fg 是引力；越远，两支箭头越短。图示 a=1.2、b=2。')
save(fig,'做功','question','在相同位置画出外力和引力，力箭头长度按1/r²比例')

fig,[ax]=canvas('矩形闸门：哪种切法让一条上的压强相同？')
ax.set(xlim=(-.5,3.5),ylim=(-2.5,.45));ax.add_patch(Rectangle((0,-2),1.5,2,fill=False,edgecolor=BLUE,lw=2.5));segment(ax,(-.35,0),(2.8,0),TEAL,2.2)
text(ax,2.4,.17,'水面',TEAL,16);dimension(ax,(2,-2),(2,0),'H',(.17,0),BLUE);dimension(ax,(0,-2.26),(1.5,-2.26),'b',(0,-.12),BLUE)
note(fig,'闸门从水面一直延伸到深度 H。先决定怎样切，再建立每一条上的压力微元。')
save(fig,'E6-2_闸门情境','question','闸门尺寸与水面；不预画切条答案')

fig,axs=canvas('水平条足够薄时，可用同一压强近似',2,height=5)
ax=axs[0];ax.set(xlim=(-.3,2.9),ylim=(-2.45,.4));title(ax,'正视图：条面积为 b dh')
ax.add_patch(Rectangle((0,-2),1.5,2,fill=False,edgecolor=BLUE,lw=2));segment(ax,(-.2,0),(2.5,0),TEAL,2)
ax.add_patch(Rectangle((0,-1.25),1.5,.13,color=GOLD,alpha=.5))
dimension(ax,(1.78,-1.185),(1.78,0),'h',(.18,0),TEAL);dimension(ax,(2.45,-2),(2.45,0),'H',(.18,0),BLUE)
ax.annotate('厚度 dh',xy=(.75,-1.20),xytext=(.3,-1.7),fontsize=14,color=GOLD,arrowprops={'arrowstyle':'->','color':GOLD})
dimension(ax,(0,-2.22),(1.5,-2.22),'b',(0,-.13),BLUE)
ax=axs[1];ax.set(xlim=(-.2,2.1),ylim=(-2.45,.4));title(ax,'侧视图：力垂直于闸门')
segment(ax,(1,0),(1,-2),BLUE,4);segment(ax,(-.15,0),(1.5,0),TEAL,2)
for h in [.3,.7,1.1,1.5,1.9]:arrow(ax,(1-h*.45,-h),(1,-h),GOLD,2)
text(ax,.65,-2.22,'越深，压强越大',GOLD,14,ha='center')
note(fig,'左栏画面积，右栏画受力。各条压力方向相同；条宽和厚度相同时，越深的条受到的压力越大。')
save(fig,'闸门','process','明确h/H/dh/b和压力方向，删除无支点的力臂说法')

fig,axs=canvas('微弱引力，怎样变成可以测量的信号？',2)
ax=axs[0];ax.set(xlim=(-1.5,1.6),ylim=(-1.3,1.25));title(ax,'俯视：引力使悬杆扭转')
rotation=np.deg2rad(12);end=.85*np.array([np.cos(rotation),np.sin(rotation)])
segment(ax,(-1.02,0),(1.02,0),GRAY,1.4,ls='--');segment(ax,-end,end,BLUE,4)
for p in [-end,end]:circ(ax,.11,TEAL,center=p,fill=True,alpha=.8)
for p in [(-1.1,-.6),(1.1,.6)]:circ(ax,.22,GOLD,center=p,fill=True,alpha=.6)
for point,target in [(end,np.array([1.1,.6])),(-end,np.array([-1.1,-.6]))]:
 direction=(target-point)/np.linalg.norm(target-point);arrow(ax,point,point+.32*direction,GOLD,2,scale=14)
ax.add_patch(Arc((0,0),1.05,1.05,theta1=0,theta2=12,edgecolor=RED,lw=2))
ax.annotate('转角（放大示意）',xy=(.52,.055),xytext=(.24,.88),fontsize=13,color=RED,arrowprops={'arrowstyle':'-','color':RED,'lw':1})
dot(ax,(0,0),'',color=INK)
ax.annotate('悬丝垂直纸面',xy=(0,0),xytext=(-1.37,.63),fontsize=13,color=BLUE,arrowprops={'arrowstyle':'-','color':GRAY,'lw':1})
text(ax,-1.3,-1.02,'吸引体',GOLD,14);text(ax,.35,-.4,'虚线：原方向',GRAY,12)
ax=axs[1];ax.set(xlim=(0,1),ylim=(0,1));ax.set_aspect('auto');title(ax,'模型给出预测，观测检验预测')
for yy,label in [(.80,'设定质量形状与作用规律'),(.49,'预测可测信号'),(.18,'与实际观测比较')]:
 ax.add_patch(Rectangle((.03,yy-.09),.94,.18,facecolor=PALE,edgecolor=BLUE,lw=1.3));text(ax,.5,yy,label,INK,15,ha='center',transform=ax.transAxes)
for yy in [.68,.37]:arrow(ax,(.5,yy),(.5,yy-.08),GOLD,1.7)
note(fig,'通用原理示意，并非 Lee 等装置复原；其研究使用旋转吸引体，装置与尺度详见论文 [3]。')
save(fig,'检验','question','用通用扭秤原理说明引力到转动的观测链，不冒充论文装置')

fig,axs=canvas('残差来自规律，还是来自质量分布？',2)
for ax,heading in zip(axs,['改变距离衰减规律','保持平方反比，改变面密度']):
 cone(ax);title(ax,heading)
 if ax is axs[0]:text(ax,0,-1.17,r'$\mathrm{d}F\propto\frac{\mathrm{d}A}{s^{1.8}}$',size=17,ha='center')
 else:text(ax,0,-1.17,r'$\sigma_1\ne\sigma_2$',size=20,ha='center')
note(fig,'两幅图保留同一球面与窄锥方向。先检查改变了哪个条件，再判断原来的补偿关系还成立吗。')
save(fig,'F6-2m_偏差来源','question','两个不同改变条件的对照，不直接给出非零残差结论')

fig,axs=canvas('位置图与受力图分开，比较时用同一比例尺',2,height=5.7)
ax=axs[0];title(ax,'位置：两个源在轴两侧');ax.set(xlim=(-.75,2.4),ylim=(-1.25,1.3));d=.4;r=1.7
dot(ax,(0,d),r'$\frac{M}{2}$',(-.40,.12),BLUE);dot(ax,(0,-d),r'$\frac{M}{2}$',(-.40,-.12),BLUE);dot(ax,(0,0),'中心',(-.35,-.03),TEAL);dot(ax,(r,0),'P',(.06,-.16),RED)
dimension(ax,(-.58,0),(-.58,d),'d',(-.12,0),TEAL)
dimension(ax,(0,.85),(r,.85),'r',(0,.12),GOLD)
factor=.5/(r*r+d*d)**1.5;force_scale=2.8
for y in [-d,d]:segment(ax,(0,y),(r,0),GRAY,1,ls='--')
ax=axs[1];title(ax,'受力：各行都画同一个 P');ax.set(xlim=(-.25,1.65),ylim=(-1.3,1.4))
for y in [-d,d]:arrow(ax,(1.2,.8),(1.2-force_scale*r*factor,.8+force_scale*y*factor),BLUE,2,scale=13)
dot(ax,(1.2,.8),'P',(.08,0),RED);text(ax,-.17,1.2,'两股实际分力',BLUE,14)
for yy,length,col,label in [(-.05,2*r*factor,BLUE,'横向抵消后的实际合力'),(-.91,1/r**2,GOLD,'用中心质量代替的近似力')]:
 arrow(ax,(1.2,yy),(1.2-force_scale*length,yy),col,2.8,scale=14);dot(ax,(1.2,yy),'P',(.08,0),RED);text(ax,-.17,yy+.28,label,col,13)
note(fig,'左图的细线只连接源与 P；右图用同一比例尺，分三行画分力、实际合力和中心质量的近似力。')
save(fig,'快速','question','源间距、中心距离与投影力明确，区分近似和实际作用')

fig,axs=canvas('从球壳的方法，接到今天的三个追问',3,height=5)
for ax,upper,lower in zip(axs,['壳内窄锥配对\nNewton，命题70','壳外圆环积分\n现代符号重述','同心薄层叠成球\nNewton，命题73'],['P2 · 短程规律检验\nLee 等，2020 [3]','P3 · 快速引力计算\nBarnes 与 Hut，1986 [4]\nDehnen，2002 [5]','P1 · 内部质量反演\nScheeres 等，2020 [2]']):
 ax.set_aspect('auto');ax.set(xlim=(0,1),ylim=(0,1))
 for y,txt in [(.72,upper),(.22,lower)]:
  ax.add_patch(Rectangle((.02,y-.17),.96,.34,facecolor=PALE,edgecolor=BLUE,lw=1.4));text(ax,.5,y,txt,INK,14,ha='center')
 arrow(ax,(.5,.54),(.5,.41),GOLD,1.8)
note(fig,'箭头表示本节的问题联系，不表示历史传承或直接因果。正式文献与链接见正文参考文献。')
save(fig,'谱系','genealogy','教学联系不暗示历史因果；三个追问按对应前提对齐')

# Geometry checks tied to actual drawing parameters.
p,a,b,d=endpoints();assert abs(np.linalg.norm(a)-1)<1e-12 and abs(np.linalg.norm(b)-1)<1e-12
assert abs(abs(a@d)-abs(b@d))<1e-12
assert abs(np.cos(theta)**2+np.sin(theta)**2-1)<1e-12
assert 2*r*factor < 1/r**2  # point-centre approximation overestimates the exact axial force
assert abs((1.7-u)**2+rr**2-(1+1.7**2-2*1.7*u))<1e-12
assert abs(2*component-2*.46*(1.7-u))<1e-12
(ROOT/'制作材料/R4_图示依据.json').write_text(json.dumps({'figures':records,'geometry_checks':'sphere intersections, equal normal angles, ring radius and local tangent projection constructed analytically','research_diagram':'General torsion-balance principle, not a reconstruction; Lee 2020 abstract rechecked https://arxiv.org/abs/2002.11761'},ensure_ascii=False,indent=2),encoding='utf-8')
font=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',20)
for start in range(0,len(records),6):
 subset=records[start:start+6];sheet=Image.new('RGB',(1560,360*((len(subset)+1)//2)),'#e7eaf0');draw=ImageDraw.Draw(sheet)
 for i,rec in enumerate(subset):
  im=Image.open(OUT/rec['file']).convert('RGB');im=ImageOps.contain(im,(760,315));x=(i%2)*780;y=(i//2)*360
  sheet.paste(im,(x+(780-im.width)//2,y+35));draw.text((x+10,y+4),rec['file'],font=font,fill=INK)
 sheet.save(ROOT/f'制作材料/R4_图示总览_{start//6+1}.png')
print('Generated',len(records),'teaching figures')
