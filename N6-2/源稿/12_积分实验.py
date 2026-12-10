q_values = [0.5,1.5]  # 再试[0.99,1.01]，不含1
ns = [40,160,640,2560,10240]
fig,ax = plt.subplots()
print('位置q    圆环数    绝对误差')
for q in q_values:
    errors = [abs(shell_force(q,n)-exact_shell(q)) for n in ns]
    ax.loglog(ns,np.maximum(errors,1e-16),'o-',label=f'q={q}')
    for n,e in zip(ns,errors):
        print(f'{q:5.2f} {n:8d} {e:12.4g}')
ax.set_title('圆环离散求和误差随分割数的变化')
ax.set(xlabel='圆环数 n',ylabel='相对精确公式的绝对误差')
ax.legend(); plt.show()
