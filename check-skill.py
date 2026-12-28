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

    catalog = node('fill-layout.cjs')
    assert '도면 변경 전후 검토표' in catalog and '세 줄 요약' in catalog
    node('fill-layout.cjs', '따라 하는 사용법', 'mix.json', '사진 한 쌍과 인용구', '한 단계 설명', '한 단계 설명')
    mix = json.loads((work / 'mix.json').read_text(encoding='utf-8'))
    mix['title'] = '작업 순서'
    assert len(mix['parts'][0]['slots']) == 2
    for index, block in enumerate([mix, *mix['parts']]):
        for field in block['fields']:
            block['fields'][field] = f'항목{index} <예시>'
    (work / 'mix.json').write_text(json.dumps(mix), encoding='utf-8')
    node('save-post.cjs', 'mix.json', 'mix', 'https://example.org/a.png', 'https://example.org/b.png')
    mixed = json.loads((work / 'mix.writing.json').read_text(encoding='utf-8'))['html']
    assert mixed.index('a.png') < mixed.index('b.png') < mixed.index('항목2') < mixed.index('항목3')
    assert '&lt;예시&gt;' in mixed and 'data-art=' not in mixed
    assert not json.loads(node('check-post.cjs', 'mix.writing.json', '2'))['warnings']
    node('fill-layout.cjs', '따라 하는 사용법', 'reject.json', '도면 변경 전후 검토표', expected=1)
    print('PASS ordered, repeated parts with independent fields and image slots')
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
    def check_size(html, expected):
        path = work / 'size.writing.json'
        path.write_text(json.dumps(dict(format='writing-studio/1', title='점검', html=html), ensure_ascii=False), encoding='utf-8')
        result = json.loads(node('check-post.cjs', path, expected=expected))
        assert result['size']['htmlBytes'] == len(html.encode())
        return result

    prefix = '<p>한글 단락</p>'
    src = 'data:image/jpeg;base64,' + 'A' * 5_000_000
    large = check_size(prefix + '<img src="' + src + '">', 2)
    assert large['size']['embeddedImageBytes'] == len(src)
    assert large['size']['otherHtmlBytes'] == len((prefix + '<img src="">').encode())
    assert any('5MB' in warning for warning in large['warnings'])
    linked = check_size(prefix + '<img data-web-src="https://example.org/image.jpg" src="' + src + '">', 0)
    assert linked['size']['estimatedHtmlBytes'] < 200
    assert check_size('가' * 750_000, 0)['size']['estimatedCopyBytes'] == 4_500_000
    assert check_size('가' * 750_001, 2)['size']['embeddedImageBytes'] == 0
    print('PASS size warning, URL backup, Korean byte boundary')
    print('PASS one-write ZIP, templates, styled draft, photo, offline editor and malformed style')
