# 시작하기

## 1. 압축 풀고 Claude Code 열기 (cmd에 한 번에 붙여넣기)

```
cd /d %USERPROFILE%\Downloads
tar -xf jureong-guide-start.zip -C C:\Projects
cd /d C:\Projects\jureong-guide
claude
```


## 2. Claude Code에 처음 보낼 메시지

```
CLAUDE.md와 docs/SPEC.md, docs/mockups 화면 이미지를 먼저 읽어줘.
그다음 SPEC의 개발 단계 1(뼈대)을 어떻게 만들지 폴더 구조와 방식부터 제안해줘. 코드는 내가 확인한 뒤에 작성해.
```

## 배포 주소와 다른 PC

- 배포 주소: https://eomty.github.io/ZoolungGuide/ (리허설용: 주소 끝에 `?debug=1`). `main`에 push하면 자동으로 다시 배포됩니다.
- 다른 PC에서 처음: `cd /d C:\Projects && git clone https://github.com/eomty/ZoolungGuide.git jureong-guide && cd /d C:\Projects\jureong-guide && npm install && claude`
- 다른 PC에서 이어서: `cd /d C:\Projects\jureong-guide && git pull && npm install && npm run dev`

## 3. 이후 진행

- 단계마다 "제안 → 확인 → 구현 → 태블릿 확인" 순서로 진행합니다.
- 태블릿 확인: PC와 태블릿을 같은 와이파이에 연결하고, Claude Code가 알려주는 `https://PC-IP:5173` 주소를 태블릿 크롬에서 엽니다. 처음에 나오는 보안 경고는 "고급 → 계속"으로 넘어가면 됩니다.
- 기획이 바뀌면 `docs/SPEC.md`를 먼저 고치고 Claude Code에 "SPEC 바뀐 부분 반영해줘"라고 말하세요.
