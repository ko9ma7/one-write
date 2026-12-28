"""Run with python check-skill.py from a checkout with Node.js and Git."""
import json
import subprocess
import sys
import tempfile
from pathlib import Path
from zipfile import ZipFile

root = Path(__file__).resolve().parent
subprocess.run([sys.executable, root / 'package-skill.py'], check=True)
with tempfile.TemporaryDirectory() as tmp:
    work = Path(tmp)
    with ZipFile(root / 'outputs/one-write.zip') as archive:
        assert all(p.startswith('one-write/') and '..' not in p.split('/') for p in archive.namelist())
        archive.extractall(work)
    skill = work / 'one-write'
    assert (skill / 'SKILL.md').read_text(encoding='utf-8').startswith('---\nname: one-write\n')
    scripts = skill / 'scripts'
    def node(script, *args, expected=0):
        result = subprocess.run(['node', scripts / script, *args], cwd=work,
                                capture_output=True, encoding='utf-8')
        assert result.returncode == expected, (result.stdout, result.stderr)
        return result.stdout

    assert node('fill-layout.cjs').strip()
    source = work / 'check.md'
    source.write_text("""# 원고 검증
@style align=center line=200 size=24 color=#007766 bg=#ffffff | **정렬 확인**
> 인용문
---
- 글머리
|순서|내용|
|1|확인|
![사진](photo:1)
[도움말](https://example.org/)
""", encoding='utf-8')
    node('save-post.cjs', source, 'out', root / 'transfer-test.png')
    report = json.loads(node('check-post.cjs', 'out.writing.json', '1'))
    assert [report[k] for k in ('tables', 'quotes', 'links', 'local')] == [1, 1, 1, 1]
    html = json.loads((work / 'out.writing.json').read_text(encoding='utf-8'))['html']
    for fragment in ('text-align:center', 'line-height:2', 'font-size:24px', 'color:#007766',
                     'background-color:#ffffff', '<strong>정렬 확인</strong>', '<ul>', '<hr>'):
        assert fragment in html, fragment
    editor = (work / 'out.html').read_text(encoding='utf-8')
    assert 'id="embedded-draft"' in editor and '<script src=' not in editor
    source.write_text('# 검증\n@style color=red;position:fixed | <script>실행 금지</script>', encoding='utf-8')
    node('save-post.cjs', source, 'bad')
    unsafe = json.loads((work / 'bad.writing.json').read_text(encoding='utf-8'))['html']
    assert '<script>' not in unsafe and 'style="' not in unsafe
    assert json.loads(node('check-post.cjs', 'bad.writing.json', expected=2))['warnings']
    print('PASS one-write ZIP, templates, styled draft, photo, offline editor and malformed style')
