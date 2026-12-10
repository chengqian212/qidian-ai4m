"""ManimCE 48秒圆环扫描。坐标由球面几何生成，不依赖旧稿。"""
from manim import *
import numpy as np
from pathlib import Path
from matplotlib.mathtext import math_to_image
from matplotlib import rc_context


class ShellRings(Scene):
    def construct(self):
        self.camera.background_color = '#fbfaf6'
        blue, gold, ink = '#2b6b9b', '#c58022', '#253544'
        origin = np.array([-2.4, -.05, 0.0])
        scale = 2.0
        q, u = ValueTracker(1.5), ValueTracker(-.9)

        def pos(x,y=0):
            return origin+scale*np.array([x,y,0.0])

        def pointQ():
            x=u.get_value()
            return pos(x,np.sqrt(1-x*x))

        title=Text('把球面分成圆环，先合成每一圈的轴向力',font='Microsoft YaHei',font_size=29,color=ink).to_edge(UP)
        sphere=Circle(radius=scale,color=blue,stroke_width=3).move_to(origin)
        axis=Line(pos(-1.2),pos(1.9),color=GRAY,stroke_width=1)
        ring=always_redraw(lambda: Ellipse(width=.38*np.sqrt(1-u.get_value()**2)*scale,
                    height=2*np.sqrt(1-u.get_value()**2)*scale,color=gold,stroke_width=4).move_to(pos(u.get_value())))
        Q=always_redraw(lambda: Dot(pointQ(),color=blue,radius=.055))
        H=always_redraw(lambda: Dot(pos(u.get_value()),color=gold,radius=.045))
        P=always_redraw(lambda: Dot(pos(q.get_value()),color=gold,radius=.065))
        qh=always_redraw(lambda: Line(pointQ(),pos(u.get_value()),color=gold,stroke_width=2))
        hp=always_redraw(lambda: Line(pos(u.get_value()),pos(q.get_value()),color=GREEN_D,stroke_width=3))
        qp=always_redraw(lambda: Line(pointQ(),pos(q.get_value()),color=blue,stroke_width=2))
        labels=VGroup(Text('O',font_size=22,color=ink).next_to(Dot(origin),DOWN))
        qlabel=always_redraw(lambda: Text('Q',font_size=21,color=blue).next_to(Q,UP,buff=.10))
        hlabel=always_redraw(lambda: Text('H',font_size=21,color=gold).next_to(H,DOWN,buff=.55))
        plabel=always_redraw(lambda: Text('P',font_size=21,color=gold).next_to(P,DOWN,buff=.15))
        side=VGroup(*[Text(s,font='Microsoft YaHei',font_size=23,color=ink) for s in
            ['金色椭圆表示圆环的斜视图','QH 是环半径','HP 的有符号轴向差为 r-x','QP 是距离 s']]).arrange(DOWN,aligned_edge=LEFT,buff=.3).move_to([3.5,.3,0])
        formula_svg=Path(config.media_dir)/'projection-fraction.svg'
        formula_svg.parent.mkdir(parents=True,exist_ok=True)
        with rc_context({'savefig.transparent':True}):
            math_to_image(r'$\frac{r-x}{s}$',formula_svg,format='svg',color=ink)
        fraction=SVGMobject(str(formula_svg)).set_height(.58)
        projection=VGroup(Text('向内的投影比例为',font='Microsoft YaHei',font_size=23,color=ink),fraction).arrange(RIGHT,buff=.15)
        side.add(projection);side.arrange(DOWN,aligned_edge=LEFT,buff=.3).move_to([3.5,.3,0])
        stage=Text('壳外 q=1.5，每一圈沿轴向内拉',font='Microsoft YaHei',font_size=25,color=ink).to_edge(DOWN)
        self.play(FadeIn(VGroup(title,sphere,axis,labels,side,stage)),run_time=2)
        self.add(ring,Q,H,P,qh,hp,qp,qlabel,hlabel,plabel)
        self.wait(2)
        self.play(u.animate.set_value(.9),run_time=16,rate_func=linear)
        self.wait(4)
        newstage=Text('壳内 q=0.5，注意圆环越过 P 后的方向',font='Microsoft YaHei',font_size=25,color=ink).to_edge(DOWN)
        self.play(q.animate.set_value(.5),u.animate.set_value(-.9),Transform(stage,newstage),run_time=2)
        self.play(u.animate.set_value(.9),run_time=16,rate_func=linear)
        self.wait(6)
