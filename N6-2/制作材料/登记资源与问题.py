"""Register the current local resources and retain existing problem identities."""
from pathlib import Path
import json,re,hashlib
from urllib.parse import unquote,quote
ROOT=Path(__file__).resolve().parents[1]
publication=json.loads((ROOT/'制作材料/GitHub发布配置.json').read_text(encoding='utf-8'))
github=json.loads((ROOT/'制作材料/资源引用配置.json').read_text(encoding='utf-8'))['resource_mode']=='github'
def local_path(path):
 for base in (publication['raw_base'],publication['pages_base']):
  if path.startswith(base):return '../'+unquote(path[len(base):].split('?',1)[0])
 return path
NB='notebook/N6-2_牛顿的球壳.ipynb'
nb=json.loads((ROOT/NB).read_text(encoding='utf-8'))
cells={c['id']:''.join(c['source']) for c in nb['cells']}
manifest_path=ROOT/'素材清单.json'
old=json.loads(manifest_path.read_text(encoding='utf-8'))
old_ids={r.get('local_path',r['path']):r['id'] for r in old['resources']}
new_number=max([int(r['id'].split('-F')[-1]) for r in old['resources'] if '-F' in r['id']]+[0])
uses={}
for cid,s in cells.items():
 for path in re.findall(r'\]\(([^)]+)\)',s)+re.findall(r'<iframe\b[^>]*\bsrc=["\']([^"\']+)',s):
  path=local_path(path)
  if not path.startswith('../'):continue
  if Path(path).suffix.lower() in {'.png','.html','.mp4'}:uses.setdefault(path,[]).append(cid)
resources=[]
for path,cids in sorted(uses.items()):
 f=ROOT/'notebook'/path
 assert f.is_file(),path
 suffix=f.suffix.lower()
 kind={'.png':'image','.html':'interactive','.mp4':'video'}[suffix]
 rid=old_ids.get(path)
 if rid is None:
  if kind=='image':new_number+=1;rid=f'6-2-F{new_number}'
  elif kind=='interactive':rid='6-2-H3'
  else:rid='6-2-V1'
 evidence='制作材料/R4_图文核验.json'
 r={'id':rid,'type':kind,'storage':'file','path':path,'cell_ids':list(dict.fromkeys(cids)),
    'status':'generated','description':f.stem,'evidence':evidence,'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),
    'verification':{'content':'passed' if kind=='image' else 'inherited_or_program_checked','frontend':'pending'}}
 if f.stem=='谱系':r['role']='genealogy'
 if kind=='interactive':r['role']='entry_model' if f.name=='I6-2b_实心球引力.html' else 'deep_model'
 if r.get('role')=='entry_model':
  r['presentation']={'c00a':'raw_html_iframe','c03':'link','c15':'link'}
 if github:
  r['local_path']=path
  r['path']=(publication['raw_base'] if kind=='image' else publication['pages_base'])+quote(path[3:],safe='/')
  r['url']=r['path'];r['storage']='github'
  if kind=='image' and publication.get('asset_version'):
   r['path']+='?v='+quote(publication['asset_version'],safe='');r['url']=r['path']
 if kind=='image':r['title']=json.loads((ROOT/'制作材料/图片标题.json').read_text(encoding='utf-8'))[f.name]
 resources.append(r)
old['version']='R4-20261210';old['requirements']['html_count']=3;old['resources']=resources
old.pop('publication',None);old['reference_mode']='local'
if github:
 old['publication']=publication;old['reference_mode']='github';old['version']=publication['version']
manifest_path.write_text(json.dumps(old,ensure_ascii=False,indent=2),encoding='utf-8')
problem_path=ROOT/'问题轨道/problems.json'
problems=json.loads(problem_path.read_text(encoding='utf-8'))
for p in problems:p['来源与更新时间']='源稿/31_文献.md；课堂推演自编；图文更新2026-12-10'
if github:
 for p in problems:
  local=p.get('local_resource',p['相关教材位置'])
  p['local_resource']=local
  p['资源']='https://github.com/'+publication['repository']+'/blob/'+publication['branch']+'/'+publication['unit_path']+'/'+quote(local,safe='/#')
problem_path.write_text(json.dumps(problems,ensure_ascii=False,indent=2),encoding='utf-8')
report={'version':publication['version'] if github else 'local','parts':5,'thought_experiments':5,'body_code_experiments':5,'html_pages':sum(r['type']=='interactive' for r in resources),'video_count':sum(r['type']=='video' for r in resources),'frontier_cards':3,'images':sum(r['type']=='image' for r in resources),'local_missing':[],'frontend':'pending'}
assert report['html_pages']==3 and report['images']==21 and report['video_count']==1
(ROOT/'制作材料/结构核验.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(report,ensure_ascii=False,indent=2))
