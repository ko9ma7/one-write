# One Write 스킬 설치

[최신 스킬 ZIP](https://github.com/ko9ma7/one-write/releases/latest/download/one-write.zip) · [배포 내역과 SHA-256](https://github.com/ko9ma7/one-write/releases/latest) · [AI 원고함](https://ko9ma7.github.io/one-write/?studio=assistant)

릴리스에 첨부된 one-write.zip을 받으세요. 저장소의 Code → Download ZIP은 개발용입니다. 설치용 ZIP에는 스킬 지침, 작성·검수 도구, 편집기 코드와 글꼴이 함께 있습니다. 로컬 파일 생성에는 Node.js 18 이상이 필요합니다. npm 설치나 API 키는 필요 없습니다. 브라우저가 없어도 로컬 HTML 편집기와 .writing.json을 만들 수 있습니다.

[개인 도구·템플릿·메일 제안 설명서](GUIDE.md) · 만든이 KO9MA LAB (ko9ma7)

## 에이전트에 맡기기

아래 문장을 파일을 다룰 수 있는 에이전트에 전달하세요.

> https://github.com/ko9ma7/one-write/releases/latest 에서 one-write.zip을 받아 릴리스의 SHA-256과 비교해 줘. 구성 파일을 확인한 뒤 현재 에이전트의 개인 스킬 폴더에 one-write를 설치해 줘. 기존 설치가 있으면 먼저 활성 폴더 밖에 백업하고 중복 설치하지 마. SKILL.md와 scripts/editor/index.html을 확인하고 scripts/fill-layout.cjs를 Node로 실행해 양식 목록이 나오는지 확인해 줘.

기존 blog-writing-studio 스킬은 남겨 두고 새 스킬을 별도로 설치할 수 있습니다.

## 직접 설치

ZIP을 풀면 one-write 폴더가 나옵니다. 아래 경로의 skills 폴더 안에 이 폴더를 통째로 넣으세요. ~는 사용자 홈입니다. 설치된 다른 버전이 있으면 먼저 백업합니다. 프로젝트 전용 설치는 해당 프로젝트 루트에서 시작합니다.

| 제품 | 개인 설치 위치 | 프로젝트 전용 |
|---|---|---|
| [Codex](https://developers.openai.com/codex/skills/) | ~/.agents/skills/ | .agents/skills/ |
| [Antigravity](https://antigravity.google/docs/skills/) | ~/.agents/skills/ 또는 ~/.gemini/config/skills/ | .agents/skills/ |
| [Claude Code](https://code.claude.com/docs/en/skills) | ~/.claude/skills/ | .claude/skills/ |

Codex와 Antigravity는 공용 경로에 한 번만 설치해도 됩니다. Antigravity 전용 경로에 같은 이름의 이전 버전이 있으면 해당 버전이 우선합니다. 기존 Codex가 ~/.codex/skills/one-write를 이미 인식한다면 그 사본을 갱신하세요.

[Claude 웹](https://support.claude.com/en/articles/12512180-use-skills-in-claude)은 ZIP 그대로 Plugins → Add → Upload plugin에서 업로드합니다. 이전 화면은 Customize → Skills → + → Create skill → Upload a skill입니다. 계정 설정에 따라 코드 실행 및 파일 생성 권한이 필요합니다. 원격 실행 환경은 PC의 원고함과 분리됩니다.

## 설치 확인과 첫 요청

새 대화에서 one-write를 지정합니다. 목록에 없으면 앱을 다시 열고 skills/one-write/SKILL.md가 한 폴더 더 깊이 들어가 있지 않은지 확인합니다.

> one-write로 첨부한 사진과 메모를 바탕으로 초보자가 읽기 쉬운 네이버 블로그 글을 써 줘. 비교표와 소제목을 넣고, 사진 순서와 설명을 점검해 줘. 작업실 AI 원고함에 저장한 다음 다시 열어 확인하고 바로가기와 백업 파일을 줘. 브라우저 연결이 없으면 편집 가능한 HTML과 .writing.json을 만들어 줘. 네이버 발행은 내가 할게.

바로가기는 저장한 브라우저에서만 열립니다. 다른 기기에서는 내 글 → 원고 열기로 .writing.json을 선택합니다. 이전 post.json과 images 폴더는 함께 보관하고 스킬에 변환을 요청하세요.

## 한 번에 옮기기

1. One Write에서 **AI 원고**로 Markdown을 넣거나 **불러오기**에서 .writing.json을 고릅니다. [문단별 서식 예시](blog-writing-studio/references/writing.md)를 참고하세요.
2. 제목은 **제목 복사**로 옮깁니다. **본문 한 번에 복사**를 누르고 네이버 글쓰기의 빈 본문에서 Ctrl+V를 한 번 누릅니다.
3. 첫 문장과 끝 문장, 인용구, 목록, 표, 링크, 사진을 대조합니다. 네이버 저장과 발행은 별도로 진행합니다.

PC 사진은 붙여넣기에서 제외될 수 있습니다. 이때는 네이버에 이미 올린 사진을 연결하거나 사진 도구를 사용하세요. 동영상·MYBOX·파일·장소 같은 네이버 전용 첨부는 원본 사이트에서 다시 설정해야 할 수 있습니다. [전송 확인표](blog-writing-studio/references/transfer.md)
