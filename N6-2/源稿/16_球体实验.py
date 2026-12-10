c = 0.5  # 核心半径与R之比；再试0.25、0.8
if not 0.2 <= c <= 0.9:
    raise ValueError('c须在[0.2,0.9]内。')
qs = np.unique(np.r_[np.linspace(0.001,2,500),c])
mass_A = np.minimum(qs**3,1)
mass_B = np.minimum((qs/c)**3,1)
fig,axes = plt.subplots(1,2,figsize=(10,3.6),constrained_layout=True)
fig.suptitle('均匀球与核心集中模型的质量和引力分布')
for mass,label in [(mass_A,'A 均匀球'),(mass_B,f'B 核心半径{c}R')]:
    axes[0].plot(qs,mass,label=label)
    axes[1].plot(qs,-mass/qs**2,label=label)
axes[0].set(xlabel=r'$q=\frac{r}{R}$',ylabel=r'半径内质量 $\frac{M(r)}{M}$')
axes[1].set(xlabel=r'$q=\frac{r}{R}$',ylabel='径向合力 f')
for ax in axes: ax.legend()
plt.show()
