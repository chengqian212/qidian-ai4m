q = 0.5  # 再试0、0.8；0 <= q <= 0.9
theta_deg = 40  # 射线与+x轴夹角，0到90度
if not (0 <= q <= 0.9 and 0 <= theta_deg <= 90):
    raise ValueError('请使用题面范围。')
t = np.deg2rad(theta_deg)
h = np.sqrt(1-q*q*np.sin(t)**2)
s_near, s_far = h-q*np.cos(t), h+q*np.cos(t)
area_ratio = (s_far/s_near)**2
fig, ax = plt.subplots()
fig.suptitle('等面积与等立体角配对的微元引力比较')
x = np.arange(2)
ax.bar(x-0.17, [1,1], width=0.34, label='近片')
ax.bar(x+0.17, [(s_near/s_far)**2,1], width=0.34, label='远片')
ax.set(xticks=x, xticklabels=['等面积配对','等开口配对'], ylabel='以各组近片拉力为1')
ax.legend(); plt.show()
print('近远距离', round(s_near,4), round(s_far,4))
print('等开口配对所需的远片与近片的面积比', round(area_ratio,4))
