H = 2.0  # 米；再试4
b_width = 1.0  # 米
n = 4  # 再试16
if not (0<H<=10 and b_width>0 and isinstance(n,int) and 1<=n<=1000):
    raise ValueError('请检查正水深、正宽度与分割数。')
rho_water,g = 1000.0,9.81
edges = np.linspace(0,H,n+1)
h = (edges[:-1]+edges[1:])/2
mid_force = rho_water*g*b_width*np.sum(h)*H/n
top_force = rho_water*g*b_width*np.sum(edges[:-1])*H/n
bottom_force = rho_water*g*b_width*np.sum(edges[1:])*H/n
fig,ax = plt.subplots()
ax.barh(h,rho_water*g*h,height=0.8*H/n)
ax.invert_yaxis(); ax.set(xlabel='各条中点的表压 / Pa',ylabel='深度 h / m')
plt.show()
print('用各条上端、中点、下端计算的总压力 / N')
print(top_force,mid_force,bottom_force)
print('用最底压强乘整块面积 / N',rho_water*g*H*b_width*H)
