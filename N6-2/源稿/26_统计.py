for key in ['6-2-C1', '6-2-C2']:
    item = checks.get(key, {'状态':'尚未运行本题', '参数':None})
    print(key, item['状态'], '所核参数', item['参数'])
print('数值已通过', sum(v['状态']=='已通过' for v in checks.values()), '题（共2题）')
print('文字解释与探索请自行核对；此处不代替推理评价。')
