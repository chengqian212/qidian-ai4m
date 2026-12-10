import numpy as np
import matplotlib.pyplot as plt

plt.rcParams.update({'font.sans-serif': ['Microsoft YaHei', 'SimHei', 'DejaVu Sans'],
                     'axes.unicode_minus': False, 'figure.figsize': (8, 4),
                     'axes.grid': True, 'grid.alpha': 0.25, 'font.size': 11})
checks = {}

def ring_terms(q, n=1000):
    # 等轴向宽度的球面带，每带质量权重为总质量的n分之一。
    if not np.isfinite(q) or q < 0 or q == 1:
        raise ValueError('q须非负且不等于1，壳面需另作处理。')
    if not isinstance(n, (int, np.integer)) or n < 2:
        raise ValueError('n须为至少2的整数。')
    u = -1 + (np.arange(n) + 0.5) * 2 / n
    s = np.sqrt(1 + q*q - 2*q*u)
    terms = (u-q) / s**3 / n
    return u, terms

def shell_force(q, n=1000):
    return ring_terms(q, n)[1].sum()

def exact_shell(q):
    q = np.asarray(q, dtype=float)
    if np.any(q < 0) or np.any(q == 1):
        raise ValueError('精确分段式不含壳面。')
    result = np.zeros_like(q)
    outside = q > 1
    result[outside] = -1 / q[outside]**2
    return result.item() if result.ndim == 0 else result

def check_number(key, answer, target, signature, tolerance=1e-4):
    if answer is None:
        state = '未作答'
    elif isinstance(answer, (bool, str)) or not np.isscalar(answer):
        state = '请输入有限实数'
    else:
        try:
            value = float(answer)
            state = ('已通过' if np.isfinite(value) and abs(value-target) <= tolerance
                     else '未通过，请检查符号、参数和精度')
        except (ValueError, TypeError, OverflowError):
            state = '请输入有限实数'
    checks[key] = {'状态': state, '参数': signature}
    print(key, state, '当前参数', signature)
    return state

print('准备完成。请按正文顺序阅读和运行。')
