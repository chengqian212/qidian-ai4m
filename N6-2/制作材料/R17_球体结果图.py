"""Uniform solid-sphere force: one result figure for the concise lesson."""
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[1]

def draw_result():
    plt.rcParams.update({'font.sans-serif':['Microsoft YaHei','DejaVu Sans'],
                         'axes.unicode_minus':False,'mathtext.fontset':'dejavusans'})
    fig, ax = plt.subplots(figsize=(9,5.4),layout='constrained')
    fig.set_facecolor('#fafbfe'); ax.set_facecolor('#fafbfe')
    inside = np.linspace(0,1,160)
    outside = np.linspace(1,3,320)
    ax.plot(inside,inside,color='#466bb7',lw=2.8,label='球内：引力大小随距离成正比')
    ax.plot(outside,outside**-2,color='#158b91',lw=2.8,label='球外：引力大小按平方反比减弱')
    ax.plot([1,1],[0,1],ls='--',color='#9ba9bd',lw=1.2)
    ax.plot(1,1,'o',color='#c58c27',ms=7,zorder=5)
    ax.annotate('球面处引力最大',xy=(1,1),xytext=(1.48,1.09),fontsize=14,
                color='#26354d',arrowprops={'arrowstyle':'-','color':'#9ba9bd'})
    ax.set(xlim=(0,3),ylim=(0,1.23),xticks=[0,.5,1,1.5,2,2.5,3])
    ax.set_title('均匀实心球内外的引力大小',fontsize=21,weight='bold',color='#26354d',pad=17)
    ax.set_xlabel(r'距球心的距离 $\frac{r}{R}$',fontsize=15)
    ax.set_ylabel(r'引力大小 $\frac{|F_r|R^2}{GMm}$',fontsize=15)
    ax.tick_params(labelsize=12); ax.grid(alpha=.16)
    ax.legend(loc='upper right',bbox_to_anchor=(1,.84),frameon=False,fontsize=12)
    ax.spines[['top','right']].set_visible(False)
    fig.savefig(ROOT/'图示/F6-2p_均匀球引力.png',dpi=180,facecolor=fig.get_facecolor())
    plt.close(fig)
    assert inside[0]==0 and inside[-1]==1 and outside[0]**-2==1
    return {'file':'F6-2p_均匀球引力.png','role':'result',
            'title':'均匀实心球内外的引力大小',
            'explains':'uniform sphere: linear interior magnitude and inverse-square exterior, continuous at r=R',
            'source':'制作材料/R17_球体结果图.py'}

if __name__=='__main__':
    print(draw_result())
