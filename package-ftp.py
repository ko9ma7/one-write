"""Generate the calculator-first, static FTP bundle with a self-contained editor."""
import json
import re
import subprocess
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent
out = root / 'outputs'
out.mkdir(exist_ok=True)

def run(*args):
    subprocess.run(args, cwd=root, check=True)

def node(expr):
    return subprocess.check_output(['node', '-p', expr], cwd=root).decode().strip()

run('node', 'build-portal.cjs')
if '--reuse-thumbs' not in sys.argv:
    run('node', 'capture-portal.cjs')
run(sys.executable, str(root / 'check-skill.py'))
ids = json.loads(node("JSON.stringify(require('./calc-engine.js').makeCatalog().map(t=>t.id))"))
assert len(ids) == len(set(ids))
pack = {'format': 'one-write-templates/1', 'templates': json.loads(node("JSON.stringify(require('./collection.js'))"))}
(out/'one-write-templates.json').write_text(json.dumps(pack, ensure_ascii=False, indent=2), encoding='utf-8')
target = out / 'calcnote-ftp.zip'
with ZipFile(target, 'w', ZIP_DEFLATED) as z:
    for page in ['index', 'webp', *ids]:
        content = (root / 'calc' / (page+'.html')).read_text(encoding='utf-8')
        content = content.replace('../calc-engine.js', 'calc-engine.js').replace('../capture-lib.js','capture-lib.js')
        content = content.replace('href="../index.html"', 'href="write/index.html"')
        content = content.replace('<button id="privacy">', '<a href="help.html">사용 안내</a><button id="privacy">')
        z.writestr(page+'.html', content)
    for name in ids:
        f = 'thumbs/'+name+'.webp'
        assert (root/'calc'/f).read_bytes()[8:12] == b'WEBP', f
        z.write(root/'calc'/f, f)
    for f in ('icons.js', 'portal.css', 'portal.js', 'convert.js', 'PretendardVariable.woff2',
              'pretendard-license.txt', 'lucide-license.txt', 'fflate.js', 'fflate-license.txt'):
        z.write(root/'calc'/f, f)
    for f in ('LICENSE', 'calc-engine.js', 'capture-lib.js', 'capture-license.txt'):
        z.write(root/f, f)
    z.write(root/'ftp-help.html', 'help.html')
    for f in ('one-write.zip', 'one-write-templates.json'):
        z.write(out/f, f)
    html = (root / 'index.html').read_text(encoding='utf-8')
    assert 'href="calc/index.html"' in html
    z.writestr('write/index.html', html.replace('href="calc/index.html"', 'href="../index.html"'))
    for f in set(re.findall(r'(?:src|href)="([\w./-]+\.(?:js|css))', html)):
        text = (root / f).read_text(encoding='utf-8')
        text = re.sub(r'https://github.com/ko9ma7/one-write/blob/main/(INSTALL|GUIDE)\.md', '../help.html', text)
        z.writestr('write/'+f, text)
    z.write(root/'transfer-test.png', 'write/transfer-test.png')
    for folder, pattern in [('fonts',r'Nanum(Gothic|Myeongjo)-(Regular.ttf|OFL.txt)'), ('samples',r'\d+-\d+(-wide)?\.jpg')]:
        for f in (root/folder).iterdir():
            if re.fullmatch(pattern,f.name):
                z.write(f,'write/'+folder+'/'+f.name)
with ZipFile(target) as z:
    assert not z.testzip()
    assert len(z.namelist()) == len(set(z.namelist()))
    # Preserve any unrelated files in an existing output directory.
    folder = out / 'ftp-ready'
    if folder.exists():
        extras = {p.relative_to(folder).as_posix() for p in folder.rglob('*') if p.is_file()} - set(z.namelist())
        if extras:
            raise RuntimeError('Use a clean output directory. Unmanaged files in ftp-ready: '+str(extras))
    z.extractall(folder)
    print(target, len(z.namelist()), 'files,', target.stat().st_size, 'bytes')
