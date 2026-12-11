G = M = m = 1.0
R = 1.0
r = 1.5  # 先放在壳外，再改成0.5观察壳内
n = 2000
if not np.isfinite(r) or r < 0 or r == R:
    raise ValueError('r须非负，且不要取零厚度球壳表面的r=R。')

# 等轴向宽度的窄带面积相同，每条带的质量为M/n。
x = -R + (np.arange(n) + 0.5) * 2 * R / n
s = np.sqrt(R**2 + r**2 - 2 * r * x)
dm = M / n
terms = G * m * dm * (x - r) / s**3
cumulative = np.cumsum(terms)

fig, ax = plt.subplots()
ax.set_title('从球壳一端到另一端累加引力')
ax.plot(x, cumulative, color='#466bb7', label='累计径向力')
ax.axhline(0, color='grey', lw=0.8)
ax.set(xlabel='圆环位置 x', ylabel='累计径向力（向外为正）')
ax.legend()
plt.show()
print(f'圆环求和得到的合力：{cumulative[-1]:.6f}')
if r > R:
    print(f'球心处同等质量产生的引力：{-G*M*m/r**2:.6f}')
else:
    print('球壳内部的理论合力：0')
