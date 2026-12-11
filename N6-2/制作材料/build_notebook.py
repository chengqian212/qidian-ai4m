"""Optional UTF-8 source assembler. Does not import lesson code or archives."""
from __future__ import annotations
import argparse
import ast
import json
from pathlib import Path


def local_file(root, value):
    if not isinstance(value, str) or not value or Path(value).is_absolute() or ':' in value:
        raise ValueError('源文件须使用单元目录内的相对路径')
    path = (root / value).resolve()
    if not path.is_relative_to(root) or any(part in ['旧版','归档','archive','archives'] for part in path.relative_to(root).parts):
        raise ValueError(f'源文件不能越出单元或依赖归档: {value}')
    if not path.is_file():
        raise ValueError(f'源文件不存在: {value}')
    return path


def assemble(config_path):
    config_path = Path(config_path).resolve()
    config = json.loads(config_path.read_text(encoding='utf-8'))
    root = config_path.parent.parent if config_path.parent.name == '制作材料' else config_path.parent
    if config.get('mode') != 'sources':
        raise ValueError('当前为Notebook直接编辑模式，无需生成；不能反向覆盖编辑依据')
    cells, ids, inputs = [], set(), {config_path}
    for entry in config['cells']:
        cid, kind = entry['id'], entry['cell_type']
        if not isinstance(cid,str) or not cid or cid in ids or kind not in ['markdown','code','raw']:
            raise ValueError('单元格ID为空/重复，或类型不支持')
        ids.add(cid)
        path = local_file(root, entry['path']); inputs.add(path)
        if path.suffix.lower() != {'markdown':'.md','code':'.py','raw':'.html'}[kind]:
            raise ValueError('正文须为.md，Python计算须为.py，HTML展示须为.html')
        source = path.read_text(encoding='utf-8')
        if any(ord(c) < 32 and c not in '\n\r\t' for c in source):
            raise ValueError(f'{entry["path"]}: 含异常控制字符，请修复源文件；不推测修补LaTeX')
        cell = {'id':cid, 'cell_type':kind, 'metadata':entry.get('metadata',{}), 'source':source}
        if kind == 'code':
            ast.parse(source, filename=str(path))
            cell.update(execution_count=None, outputs=[])
        cells.append(cell)
    if not cells:
        raise ValueError('源配置没有单元格')
    return {'nbformat':4,'nbformat_minor':5,'metadata':config.get('metadata',{}),'cells':cells}, inputs


def build(config_path, output, overwrite=False):
    notebook, inputs = assemble(config_path)
    output = Path(output).resolve()
    if output in inputs:
        raise ValueError('输出不能覆盖任何源文件或构建配置')
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open('w' if overwrite else 'x', encoding='utf-8') as stream:
        json.dump(notebook,stream,ensure_ascii=False,indent=2); stream.write('\n')
    return {'output':str(output),'cells':len(notebook['cells']),'code_executed':False}


if __name__ == '__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--config',required=True);p.add_argument('--output',required=True)
    p.add_argument('--overwrite',action='store_true',help='显式允许覆盖指定生成物，仍禁止覆盖源文件')
    args=p.parse_args()
    print(json.dumps(build(args.config,args.output,args.overwrite),ensure_ascii=False,indent=2))
