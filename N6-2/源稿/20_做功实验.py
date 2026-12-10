a,b = 1.2,2.0  # 1 < a < b <= 20；再试b=5
n = 8  # 再试32；正整数
answer = None
if not (1<a<b<=20 and isinstance(n,int) and 1<=n<=10000):
    raise ValueError('请检查端点与分割数。')
edges = np.linspace(a,b,n+1)
delta = (b-a)/n
mid = (edges[:-1]+edges[1:])/2
upper = delta*np.sum(edges[:-1]**-2)
lower = delta*np.sum(edges[1:]**-2)
middle = delta*np.sum(mid**-2)
fig,ax = plt.subplots()
ax.set_title('径向搬运的外力曲线与中点矩形近似')
grid = np.linspace(a,b,400)
ax.plot(grid,grid**-2,label='沿途外力')
ax.bar(mid,mid**-2,width=delta,alpha=0.25,edgecolor='steelblue',label='中点矩形')
ax.set(xlabel=r'$q=\frac{r}{R}$',ylabel='归一化外力大小'); ax.legend(); plt.show()
print('下界、中点近似、上界',lower,middle,upper)
print('上下界宽度',upper-lower,'起点力乘全程',(b-a)/a**2)
check_number('6-2-C2',answer,1/a-1/b,(a,b,n))
