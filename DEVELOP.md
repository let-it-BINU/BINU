# Rescue Has Arrived 개발 안내

2026-12-31에 받은 한 파일짜리 게임(`original/rescue-has-arrived.html`)을 원래의 파일 37개로 풀어 놓은 것이다. 처음에는 코드를 한 글자도 바꾸지 않고 풀었다. 그 뒤로 고친 것은 맨 아래 '바뀐 것'에 적는다.

## 폴더

| 자리 | 내용 |
|---|---|
| `src/` | 고치는 곳. `index.html`, 글꼴 두 개, `js/` 40개 |
| `build.mjs` | `node build.mjs` → `dist/rescue-has-arrived.html` 한 파일로 합친다 |
| `test/smoke.mjs` | 모든 모드를 브라우저에서 돌려 보는 점검 (playwright 필요) |
| `original/` | 받은 파일 그대로. 고치지 않는다 |

`src/index.html`은 빌드 없이 바로 열린다. `file://`로 열어도 된다.

파일 이름은 코드의 주석에 나오는 것을 따랐다. 주석에 이름이 나오지 않는 `stages outer arms sight roof hide hawk sim peek setup`은 내용을 보고 붙인 것이다.

## 어디에 무엇이 있나

- **GitHub 저장소가 원본이다.** 어느 컴퓨터에서든 받아서 고치고, 끝나면 올린다.
- 주인님 컴퓨터의 `바탕 화면/Last Chamber/Rescue Has Arrived/`에는 바로 놀 수 있는 사본을 둔다. 거기의 `Rescue Has Arrived.html`은 `dist/rescue-has-arrived.html`과 같은 파일이다. 바깥의 `Last Chamber` 폴더는 12월 27일의 이전 버전이라 고치지 않는다.
- `dist/`는 `node build.mjs`로 언제든 다시 만들 수 있어 저장소에 넣지 않는다.

## 고치는 순서

1. `src/js/`에서 고친다.
2. `node test/smoke.mjs src/index.html /tmp/shots`로 모든 모드를 돌리고 화면을 본다(1분쯤). 일부만 돌리려면 뒤에 이름을 붙인다: `... /tmp/shots raid sim`
3. `node build.mjs`로 합친다.
4. 바뀐 파일과 합친 파일을 주인님 컴퓨터의 폴더에 넣는다.
5. 커밋해서 GitHub에 올린다.

## 코드의 규칙

- 모듈 없는 일반 스크립트다. 모든 파일이 전역 이름을 함께 쓰므로 **`index.html`의 순서가 중요하고, 새 전역 이름은 겹치지 않는지 먼저 찾아본다**.
- 큰 기능은 `const 이름 = (() => { ... return { ... } })()` 꼴로 닫혀 있다(Raid, Sim, Camp 등). 밖에서 쓰는 것은 맨 끝의 `return`에만 있다.
- 그림, 소리, 배경은 모두 코드로 만든다. 그림이나 녹음 파일이 없다.
- 줄이 길고 빽빽하다(한 줄 최대 1,860자). 고칠 때는 고유한 짧은 조각을 찾아 바꾼다.
- 주석, 화면 글은 한국어다.
- 좌표는 640x360 기준, 한 칸(`TS`)은 16, 1m는 22(`METER`). 바닥에 서는 것의 `y`는 발밑이다.
- 1초에 60번 `step(1/60)` 다음 `draw()`. `game.test = true`이면 저절로 흐르지 않아 검사에서 직접 부른다.

## 한 프레임의 흐름

`game.js`의 `step(dt)`가 `game.mode`에 따라 갈라진다: `title select camp muster ride play pause dead clear shop field loadout setup simset`

`play`일 때: 조준(`autoAim`) → 이동, 계단 → 총(`g.update`) → 좀비(`zombie`) → 물건, 효과 → 모드별 진행(`Raid.tick` / `Intro.tick` / `defStep`). 시뮬레이션은 `Sim.step`이 통째로 대신한다.

진행 중인 판의 상태는 전부 `G`에 있다: `G.p` 플레이어, `G.z` 좀비, `G.folk` 생존자와 동료, `G.guns` 지닌 총, `G.b` 맵, `G.raid` 소탕, `G.def` 방어, `G.stat` 기록. 지금 든 총은 `cur()`이다.

총은 화면을 모른다. `guns.js`의 `Gun`이 `on('fire')` 같은 사건만 알리고, `game.js`의 `gunEvent`가 소리와 움직임으로 옮긴다.

## 파일 지도 (읽히는 순서)

| 파일 | 맡은 일 |
|---|---|
| mods, guns | 총 10종의 제원과 작동, 파츠와 효과 |
| modding | 총기 개조 화면(작전 준비, 캠페인, 상점이 함께 쓴다). 새 총은 `AT`에 부품이 붙는 자리를, 이름이 긴 부착물은 `SHORT`에 짧은 이름을 적는다 |
| synth, audio | 소리 합성, 재생과 믹서 |
| m249 | 경기관총 그림 전부와 탄띠 재장전의 손(`sawHand`). art 바로 뒤에 읽힌다 |
| art, ink, gpu, zombies, gore, feast | 인물과 총 그림, 사람을 메모리에서 찍는 붓과 프레임 조절(ink), 시뮬레이션을 WebGL로 그리는 붓(gpu), 좀비 그림, 피격과 훼손, 죽음과 물어뜯기, 누운 좀비 |
| stages, apart, ward | 사격장과 예전 스테이지. `apart`의 그리기 도구(`Apt.gear`)는 소탕도 쓴다 |
| outer, defend, shop, field | 격리거점 방어: 배경, 진행, 상점 AMUE, 구조물 배치 |
| arms, sight, day, gear | 무기 슬롯과 값, 시야와 조명, 시간대, 특수 장비 |
| roof, place, hide, raid | 수색 섬멸: 옥상, 학교·상업빌딩·주택가·아울렛, 숨은 좀비, 본체 |
| ride, hawk, infil | 장갑차 컷신, 블랙호크, 옥상 침투 |
| news, intro, city, camp | 뉴스, 튜토리얼 인트로, 청주 지도, 20일 캠페인 |
| metro, sim | 도심 맵, 시뮬레이션 모드 |
| peek, setup, title, touch, game | 확인용 장면, 설정, 메인 화면, 터치, 본체 |

## 자주 고치는 값

| 무엇 | 어디 |
|---|---|
| 총의 피해, 장탄, 고장률 | `guns.js` `GUNS` |
| 파츠의 값과 효과 | `mods.js` `MODS` |
| 총의 값 | `arms.js` `ARMS` |
| 명중률: 비조준, 연사, 부위, 지향사격 | `game.js` `HIP` `BURST` `PARTS` `POINT` `WILD` |
| 스태미나: 사격, 밀어내기, 대기 자세 | `game.js` `UPCOST` `SHOVE` `READY` |
| 좀비의 체력과 빠르기, 물렸을 때의 피해 | `game.js` `ZST` `BITE` |
| 소탕의 좀비 수 | `raid.js` `HORDES` `CROWD` `OUTLET` |
| 방어의 단계와 코인 | `defend.js` `waveOf` `hardOf` `PAY` |
| 구조물 | `field.js` `BUILD` |
| 캠페인의 동, 날마다의 난이도, 값 | `camp.js` 맨 위의 표(`ZONE` `nightOf` `MATE` `MGW`) |
| 특수 장비 | `gear.js` `KIND` |
| 뉴스 대사 | `news.js` `SHOTS`의 `lines` |
| 조작 안내 글 | `game.js` `KEYS`, 사격장 훈련은 `LESSON` |

새 총을 넣는 방법은 `arms.js` 맨 위의 주석에 적혀 있다(GUNS, MOUNT, MODS, 그림, ARMS).

## 확인용 주소

주소 끝에 붙여 연다.

- `#see`, `#see/loot` : 드문 장면 바로 보기. J 다음, O 다시, K 다른 동작. 장면 이름: closet bed loot gear guard bound cuff school office town outlet
- `#intro` 인트로, `#intro/news` 뉴스, `#death` 죽음 연출, `#blackout` 정전

## 저장

`localStorage`의 `chamber.*`. 이름을 바꾸면 하던 진행이 사라진다.

`camp` 캠페인, `raid raidkit raidlast raidmods raidopt raidroe raids` 소탕, `defend` 방어, `sim` 시뮬레이션, `range` 사격장, `save best` 예전 스테이지, `intro` 인트로를 보았는지, `vol autoaim hints ready lamp` 설정

## 알아 둘 것

- 예전 스테이지 넷(봉쇄된 아파트, 폐병원, 옥상, 검문소)은 메뉴에서만 빠졌고 코드는 돌아간다.
- 스마트폰의 터치는 시뮬레이션 모드에서만 된다.
- 글꼴 Galmuri는 OFL이라 라이선스 글을 파일 안에 함께 둔다.

## 시뮬레이션의 속도

멀리 볼 때 사람이 80명 넘게 나온다. 60프레임을 지키는 장치는 다음과 같다.

- `ink.js`의 `Ink`: `bake`로 만드는 사람, 좀비, 시체를 캔버스 명령 대신 메모리에서 찍고 완성된 그림 한 장만 올린다. 캔버스의 붓과 함수 이름이 같다. 모르는 함수를 쓰면 저절로 예전 방식(캔버스)으로 그리므로, 그림 코드에 새 함수를 쓸 때는 `Ink.stat.no`가 늘지 않는지 본다.
- `gpu.js`의 `Gpu`: 시뮬레이션의 맵, 사람, 조명을 WebGL로 한꺼번에 그린다. `drawWorld`에 넘기는 `wc`와 `lc`를 이 붓(`Pen`)으로 바꿔 끼울 뿐이라 그리는 코드는 그대로다. 사람 그림은 캔버스가 아니라 `Sprite`에 담는다. 쓸 수 있는 것은 네모, 그림, 글자, 네모난 clip, source-over/lighter/multiply뿐이고, 도형(path)이나 그라데이션을 쓰면 그 프레임만 캔버스로 그린다. `Gpu.stat.fails`가 늘지 않는지 본다(`why`에 까닭).
  - 한 번 올린 그림은 다시 올리지 않는다. 배경에 덧그릴 때는 `decal`을 쓰고, 다른 그림을 고쳐야 하면 새 캔버스를 만든다.
  - 그래픽카드를 쓸 수 없는 브라우저에서는 저절로 캔버스로 그린다. F를 켠 뒤 G를 누르면 두 방식을 바꿔 가며 견줄 수 있다.
  - `GL=1 node test/smoke.mjs ...`로 WebGL 쪽을 점검한다.
- `ink.js`의 `Pace`: 한 프레임을 자주 놓치면 자세를 다시 그리는 간격을 늘리고, 그래도 놓치면 멀리 볼 때의 화질을 75%, 50%로 낮춘다. 여유가 생기면 되돌린다.
- `sim.js`의 `world`: 축소하면 넓은 그림판에 한 번만 그린다. `drawWorld`에서 부르는 그리기 코드는 화면 넓이를 `VW VH`가 아니라 `SW SH`로 써야 한다.
- 핏자국(`gore.js`의 `stain`)은 시뮬레이션에서 0.15초어치씩 모아 칠한다.
- `metro.js`: 도심의 배경은 메모리에 두고 화면에 드는 곳만 512점 조각으로 그래픽카드에 올린다. 배경에 덧그릴 때는 `decal(x, y, r)`에 자리를 알려야 그 조각이 새로 올라간다.
- `sim.js`의 `live`: 도심에서 화면 밖 멀리 있는 사람과 좀비는 두 번에 한 번, 두 배의 시간으로 움직인다. `FIELDS`는 사람에게 나중에 붙는 값의 자리를 미리 만든다(빼면 계산이 두 배쯤 느려진다).
- 시뮬레이션 중 F: FPS, 화질, 한 프레임의 계산과 그리기에 든 시간(ms).

## 바뀐 것

- 2027-01-01: 시뮬레이션을 멀리 볼 때 느린 문제를 고쳤다(위 항목). FPS 표시(F) 추가.
- 2027-01-01: 도심 맵이 20~30FPS이던 문제를 고쳤다. 배경 조각 올리기, 화면 밖 사람의 계산 줄이기, 미니맵의 점은 네 프레임에 한 번.
- 2027-01-01: 화면에 사람이 많을수록 느려지는 문제(도심의 아울렛 28FPS, 그리기 34.9ms)를 고치려고 시뮬레이션을 WebGL로 그리게 바꿨다(`gpu.js`). 그림은 예전과 같다.
- 2027-01-01: 총기 부착물 화면을 새로 만들었다(`modding.js`). 가운데의 큰 총에서 부품 칸으로 선을 잇고, 칸을 누르면 부착물이 펼쳐지며, 커서를 올리면 단 모습과 성능 변화를 미리 보여 준다. `raid.js`의 `benchHost`와 `shop.js`의 `modHost`가 값과 저장을 맡는다.
- 2027-01-01: 소총(M4A1, MCX, Mk.14)의 고무 인체공학 그립을 Magpul K2 그립으로 바꿨다. 저장 이름은 그대로 `grip.ergo`라 전에 산 것도 이어진다. 효과와 가격도 그대로다. M1014의 고무 그립은 규격이 달라 그대로 두었다.
- 2027-01-01: M4A1의 큰 그림을 사진에 맞춰 다시 그렸다(`art.js`의 `Art.rBody`, `mods.js`의 `MODBIG.rifle`). 개머리판 위로 튀어나오던 완충관은 `Art.rTube`로 떼어 개머리판보다 먼저 그린다. MCX와 Mk.14에 M4용 개머리판을 끼울 때도 같다.
- 2027-01-01: M4A1의 총열을 사진의 14.5인치 비례로 늘리고 소염기를 사진 크기로 줄였다. 큰 그림은 `Art.rBody`와 붙는 점 `MOUNT.rifle.muzzle`, 손에 든 그림은 총구 자리 `MUZZLE.rifle`을 함께 고쳐야 한다.
- 2027-01-01: 앵글드 포어그립(`fore.ang`)을 Magpul AFG2로 바꾸고 옆모습 사진의 점을 따라 다시 그렸다. 저장 이름은 그대로라 골라 둔 부착물은 유지된다.
- 2027-01-01: M-LOK 핸드가드인 MCX에는 AFG2 대신 Magpul AFG M-LOK이 달린다(`MODS.mcx.fore`, `MODBIG.mcx['fore.ang']`, `SMALLMOD.mcx`). 저장 이름은 똑같이 `ang`이다. M-LOK 총을 새로 넣으면 같은 방식으로 이 그림을 물려준다.
- 2027-01-01: 5.56mm 60발 드럼(M4A1과 MCX의 `mag.ext`)을 PMAG D-60 사진대로 다시 그렸다. 큰 그림은 `drawMag`, 손에 든 그림은 `magShape`의 `ext`이고, 쥐는 자리 `MAGHOLD.longext`도 함께 맞췄다.
- 2027-01-01: M4A1의 윗총몸, 노리쇠, 노리쇠 전진기, 장전 손잡이를 사진대로 다시 그렸다(`Art.rBody`와 `drawGunBig`의 `R4` 갈래). 배출구가 낮아져(그림 좌표 14~21) 안에 보이는 탄의 높이도 M4A1만 따로 맞췄다. 전진기를 치는 손의 자리는 `STRIKE.rifle`이다. MCX는 전과 같다.
- 2027-01-01: AK-74M(`ak74`, 5.45x39mm)을 넣었다. 노리쇠가 뒤에 멈추지 않는다(`noLock`). `ak:true`인 총은 왼손에 새 탄창을 들고 R을 빠르게 두 번 누르면 새 탄창으로 멈치를 쳐 헌 탄창을 날리고 앞을 걸어 젖혀 끼운다. 시각은 guns.js의 `KNOCK`, 큰 그림은 art.js의 `akBump`, 손은 `leftHand`의 `bump`. AK를 새로 넣으면 `ak:true`와 이 그림 표를 물려준다.
- 2027-01-01: 조명과 레이저를 뗄 수 있다. 작전의 총에는 처음에 조명이 달려 있고, 떼면 `mods.laser`에 빈 글자('')를 저장한다. 값이 아예 없으면(`undefined`) 아직 고르지 않은 것이라 `modsOf`와 `lampUp`이 조명을 단다. 사격장은 무기 구성(Tab)의 '조명' 단추이고 저장 이름은 `rangelamp`.
- 2027-01-01: AK(`ak:true`)는 안전일 때 노리쇠 조작(당기기, 약실 확인, 폐쇄 확인)이 막힌다(guns.js의 `barred`). 탄창 조작은 그대로 된다. 노리쇠가 덜 닫혔으면 안전으로 둘 수 없다.
- 2027-01-01: 무기 선택 화면(작전 준비, 동료 무장, 사격장, 상점)이 장총을 분류 단추로 나누어 보여 준다. 분류는 GUNS의 `cls`, 이름과 차례는 arms.js의 `CLASSES`. 새 총에는 `cls`를 꼭 적는다. 상점의 쪽 넘기기는 없앴다.
- 2027-01-01: 경기관총 M249(`m249`, 200발 탄통)와 M249 Para(`m249p`, 100발 천 탄낭)를 넣었다. 작동은 guns.js의 `Belt`(오픈볼트: 노리쇠가 뒤에 걸려 있어야 쏘고, 방아쇠를 당기면 전진하며 급탄과 격발을 함께 하고, 놓으면 다시 뒤에 걸린다. 약실은 늘 비어 있고, 안전은 노리쇠가 뒤에 있을 때만 걸리며, 탄띠가 끝나면 노리쇠가 앞에 멈춘다). 재장전의 때는 `BELT` 표이고 주인님이 주신 영상(https://youtu.be/EvPfUIDMY2E 9:50~10:22)에서 잰 값이다. 덮개는 `lidK`, 탄띠는 `layK`, 손잡이는 `handle`. 덮개 위 조준경은 덮개와 함께 들린다. 동료는 `mateLid`로 덮개를 연다. 소총 탄창을 주우면 낱탄으로 들어온다.
- 2027-01-01: M249와 M249 Para를 M249 한 자루로 합쳤다. Para는 부착물이 되었다: 새 자리 `barrel`(총열)의 `short`, 개머리판 `para`, 탄창 `soft`. 총열을 바꾸는 총은 아직 M249뿐이고 다른 총은 이 자리가 보이지 않는다. 짧은 총열을 달면 총구, 전방 손잡이, 조명, 조준경의 자리가 `SHORTAT`(m249.js)만큼 옮겨진다. 예전 저장의 `m249p`는 game.js 맨 앞에서 부착물을 단 M249로 바꾼다.
- 2027-01-01: M249의 200발 탄통을 사진의 옆모습(폭 62, 높이 163)대로 좁고 길게 다시 그리고, 양각대를 없앴다. 총기 개조 화면의 배경은 `#232427` 한 가지 색이다(modding.js의 `scene`).
- 2027-01-01: M249 긴 총열의 앞부분을 사진대로 다시 그렸다(m249.js의 `sawFore`): 앞이 둥글게 파인 총열덮개, 총몸의 앞 뭉치와 멜빵 고리, 은빛 가스 뭉치, 가스 조절기, 곧게 선 가늠쇠, 가운데가 가는 총열.
- 2027-01-01: M249 짧은 총열의 앞부분도 Para 사진대로 다시 그렸다(m249.js의 `paraFore`): 총몸의 앞과 핀, 멜빵 고리, 가스 조절기, 앞으로 나온 가스통, 덮개 씌운 가늠쇠, 구멍이 두 줄인 소염기.
- 2027-01-01: M4A1도 총열을 바꿀 수 있다(`barrel`의 `b115`, `b103`. 기본은 14.5인치). 길이는 사진에서 1인치를 큰 그림의 10.8칸으로 재었고, 줄어드는 만큼을 `M4CUT`(art.js)에 [큰 그림, 손에 든 그림]으로 적는다. 총열과 소염기는 `m4Barrel`, 가늠쇠 뭉치는 `m4Sight`, 개조 칸의 떼어 낸 총열은 `m4Bare`가 그리고, 몸통은 `Art.rBodies`에 길이마다 하나씩 있다. 소음기와 총구 불꽃의 자리도 함께 옮겨진다.
- 2027-01-01: 부착물에 핸드가드 자리 `guard`를 넣고 M4A1에 Geissele Mk16(`mk16`)을 더했다. 실물처럼 14.5인치용과 10.3인치용 둘뿐이고, 11.5인치 총열에는 10.3인치용이 달린다(art.js의 `MK16`). 기본 레일 총열덮개는 `m4Ras`, Mk16은 `mk16`, 가늠쇠 뭉치 대신 레일 앞에 다는 접이식 가늠쇠는 `m4Flip`이 그리고, 몸통은 `Art.rBodies[총열 + 핸드가드]`이다. Mk16은 M-LOK이라 `fore.ang`가 AFG M-LOK으로 바뀐다. 이제 `fore`는 전방 손잡이만 뜻한다.
