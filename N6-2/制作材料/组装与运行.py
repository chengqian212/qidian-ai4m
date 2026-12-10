"""从源稿原样组装并用全新内核运行；源稿是唯一编辑依据。"""
from pathlib import Path
import json
import hashlib
import re
import sys
import nbformat
from nbclient import NotebookClient
from nbconvert import HTMLExporter
from jupyter_client import KernelManager
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
from build_notebook import build

files = sorted((ROOT/'源稿').glob('*'))
cells = [{'id':'c'+p.stem.split('_')[0],
          'cell_type':'code' if p.suffix=='.py' else 'markdown',
          'path':p.relative_to(ROOT).as_posix(),
          'metadata':{'jupyter':{'source_hidden':True}} if p.stem.startswith('01_') else {}} for p in files if p.suffix in {'.md','.py'}]
config = {'mode':'sources', 'metadata':{
    'kernelspec':{'display_name':'Python 3','language':'python','name':'python3'},
    'language_info':{'name':'python','version':sys.version.split()[0]},
    'revision':json.loads((ROOT/'制作材料/资源引用配置.json').read_text(encoding='utf-8')).get('revision','R4-20261210'),'source_of_truth':'源稿与制作材料/构建配置.json'}, 'cells':cells}
cp = ROOT/'制作材料/构建配置.json'
cp.write_text(json.dumps(config,ensure_ascii=False,indent=2),encoding='utf-8')
nbpath = ROOT/'notebook/N6-2_牛顿的球壳.ipynb'
reuse_outputs = '--reuse-outputs' in sys.argv
if reuse_outputs:
    nb = nbformat.read(nbpath,as_version=4)
    nb.metadata.update(config['metadata'])
    assert [c.id for c in nb.cells] == [c['id'] for c in cells], '单元格身份有变，须重新运行'
    for c,entry in zip(nb.cells,cells):
        source = (ROOT/entry['path']).read_text(encoding='utf-8')
        if c.cell_type == 'code':
            assert c.source == source, '计算源码有变，须重新运行'
        else:
            c.source = source
else:
    build(cp, nbpath, overwrite=True)
    nb = nbformat.read(nbpath,as_version=4)
    km = KernelManager(kernel_name='python3')
    km.kernel_spec.argv = [sys.executable, '-m', 'ipykernel_launcher', '-f', '{connection_file}']
    client = NotebookClient(nb,km=km,timeout=180,startup_timeout=60,resources={'metadata':{'path':str(nbpath.parent)}})
    try:
        client.execute()
    finally:
        if km.has_kernel:
            km.shutdown_kernel(now=True)
nbformat.write(nb,nbpath)
exporter=HTMLExporter()
exporter.exclude_input_prompt=True
exporter.exclude_output_prompt=True
html,_=exporter.from_notebook_node(nb)
# 导出位于单元根目录，转换Notebook相对资源路径。
html=html.replace('../图示/','图示/').replace('../视频/','视频/').replace('../交互/','交互/')
# 使用随包交付的MathJax 3，移除当前教材不使用的联网脚本。
mathjax = r'''<script>window.MathJax={tex:{inlineMath:[['$','$'],['\\(','\\)']],displayMath:[['$$','$$'],['\\[','\\]']],processEscapes:true},svg:{fontCache:'local'}};</script>
<script defer src="资源/mathjax/tex-svg.js"></script>'''
html=re.sub(r'<!-- Load mathjax -->.*?<!-- End of mathjax configuration -->',lambda m:mathjax,html,flags=re.S)
html=re.sub(r'<script[^>]*src="https://[^\"]*require[^\"]*"[^>]*></script>','',html)
html=re.sub(r'<script type="module">.*?</script>','',html,flags=re.S)
# 阅读预览也用原生折叠收起准备格源码，六个实验的源码仍正常展开。
soup=BeautifulSoup(html,'html.parser')
# nbconvert会将中文路径编码；预览从notebook/移至单元根目录，须同时处理编码后的路径。
for tag in soup.find_all(True):
    for attr in ('src','href','poster'):
        value=tag.get(attr)
        if isinstance(value,str) and value.startswith('../'):
            tag[attr]=value[3:]
prep=soup.find(id='cell-id=c01')
wrapper=prep.find('div',class_='jp-Cell-inputWrapper') if prep else None
if wrapper:
    details=soup.new_tag('details')
    summary=soup.new_tag('summary');summary.string='准备格源码'
    wrapper.wrap(details);details.insert(0,summary)
style=soup.new_tag('link',rel='stylesheet',href='资源/阅读样式.css')
soup.head.append(style)
html=str(soup)
publish_config=ROOT/'制作材料/GitHub发布配置.json'
if json.loads((ROOT/'制作材料/资源引用配置.json').read_text(encoding='utf-8')).get('resource_mode')=='github' and publish_config.exists():
    from urllib.parse import quote
    published=json.loads(publish_config.read_text(encoding='utf-8'))
    for asset in ('资源/mathjax/tex-svg.js','资源/阅读样式.css'):
        html=html.replace(asset,published['pages_base']+quote(asset,safe='/'))
(ROOT/'阅读预览.html').write_text(html,encoding='utf-8')
report={'kernel':sys.executable,'python':sys.version,'code_cells':sum(c.cell_type=='code' for c in nb.cells),
        'exceptions':[o for c in nb.cells if c.cell_type=='code' for o in c.outputs if o.output_type=='error'],
        'notebook_sha256':hashlib.sha256(nbpath.read_bytes()).hexdigest(),'outputs_reused':reuse_outputs}
(ROOT/('制作材料/导出生成.json' if reuse_outputs else '制作材料/顺序运行.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(report,ensure_ascii=False,indent=2))
