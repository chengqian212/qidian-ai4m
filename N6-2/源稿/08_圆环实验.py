q = 1.5  # 本题比较1.5与0.5
n = 2000
answer = None  # 当前q下归一化的径向合力
u, terms = ring_terms(q, n)
fig, axes = plt.subplots(1,2,figsize=(10,3.6),constrained_layout=True)
fig.suptitle('各圈的引力分量与累加结果')
axes[0].plot(u,n*terms)
axes[0].axhline(0,color='grey',lw=0.8)
axes[0].set(xlabel=r'$u=\frac{x}{R}$',ylabel='各带单位质量的径向贡献')
axes[1].plot(u,np.cumsum(terms))
axes[1].set(xlabel='从左向右加到的u',ylabel='累计合力 f')
plt.show()
print('圆环和',terms.sum())
check_number('6-2-C1',answer,exact_shell(q),(q,n))
