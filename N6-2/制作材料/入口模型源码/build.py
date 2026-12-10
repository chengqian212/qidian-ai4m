"""Build the offline single-file edition. Python standard library only."""
from pathlib import Path
import re

root = Path(__file__).resolve().parent
html = (root / 'index.html').read_text(encoding='utf-8')
css = (root / 'style.css').read_text(encoding='utf-8')
engine = (root / 'vendor/three.min.js').read_text(encoding='utf-8')
app = (root / 'app.js').read_text(encoding='utf-8')
cone = (root / 'cone.js').read_text(encoding='utf-8')
mathjax = (root / 'vendor/tex-svg.js').read_text(encoding='utf-8')
license_text = (root / 'vendor/LICENSE-three.txt').read_text(encoding='utf-8')
html = re.sub(r'<link\b(?=[^>]*\bhref=["\']style\.css["\'])(?=[^>]*\brel=["\']stylesheet["\'])[^>]*>', lambda _: '<style>\n' + css + '\n</style>', html)
html = html.replace('<script src="vendor/three.min.js"></script>', '<!-- Three.js r160; MIT license included below. -->\n<script>\n' + engine + '\n</script>')
html = html.replace('<script src="vendor/tex-svg.js"></script>', '<script>\n' + mathjax.replace('</script', '<\\/script') + '\n</script>')
html = html.replace('<script src="app.js"></script>', '<script>\n' + app + '\n</script>')
html = html.replace('<script src="cone.js"></script>', '<script>\n' + cone + '\n</script>')
html = html.replace('</body>', '<!--\n' + (license_text+'\n'+(root / 'vendor/LICENSE-mathjax.txt').read_text(encoding='utf-8')).replace('--', '—') + '\n-->\n</body>')
output = root.parents[1] / '交互/I6-2b_实心球引力.html'
output.write_text(html, encoding='utf-8')
print(f'Built: {output.name} ({output.stat().st_size:,} bytes)')
