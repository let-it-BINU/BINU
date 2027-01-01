# Rescue Has Arrived

2D 픽셀 좀비 횡스크롤 게임. 그림과 소리를 모두 코드로 만들고, 브라우저에서 바로 돌아간다.

## 바로 해 보기

저장소를 받은 뒤 `src/index.html`을 더블클릭한다. 설치할 것도, 합칠 것도 없다.

## 다른 컴퓨터에서 개발하기

필요한 것은 [Git](https://git-scm.com)과 [Node.js](https://nodejs.org) 20 이상이다.

```
git clone https://github.com/let-it-BINU/BINU.git
cd BINU
```

1. `src/js/`를 고치고 `src/index.html`을 새로고침해 본다.
2. `npm run build`로 한 파일짜리 게임 `dist/rescue-has-arrived.html`을 만든다. 이 파일만 있으면 어디서든 할 수 있다.
3. `git add -A`, `git commit`, `git push`로 올린다. 다른 곳에서 이어 할 때는 먼저 `git pull`로 받는다.

## 점검

모든 모드를 브라우저로 돌려 오류를 찾는다. 처음 한 번만 준비한다.

```
npm install
npx playwright install chromium
npm test
```

화면은 `shots/`에 남는다. Claude의 클라우드 환경에는 브라우저가 이미 있어 준비 없이 `npm test`만 하면 된다.

## Claude와 개발하기

Claude Code에서 이 저장소를 열면 `CLAUDE.md`의 규칙을 읽고 이어서 개발한다. 코드의 구조와 바뀐 내용은 `DEVELOP.md`에 있다.

저장한 진행(캠페인, 부착물 등)은 브라우저에 남으므로 저장소로 옮겨지지 않는다.

글꼴은 Galmuri이고 라이선스는 `src/font-license.txt`에 있다.
