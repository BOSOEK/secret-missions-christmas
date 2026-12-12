# Secret Missions — Christmas Edition v2
기획서 + 개발 계획서 (v1 = [SPEC.md](./SPEC.md), 현재 배포 상태 = [PROGRESS.md](./PROGRESS.md))

> **개발자/AI에게**: 이 문서는 v1(SPEC.md) 위에 얹는 변경분이다. 여기 적히지 않은 동작(폴링, 토큰 규칙, 리롤, 상태 버튼, 결과 화면의 기본 구성 등)은 v1과 현재 코드를 그대로 따른다. 범위 밖 기능은 추가하지 말 것. 막히면 "결정 사항"을 따르고, 없으면 가장 단순한 쪽을 택한다.

---

## 1. 한 줄 요약
한 방, 두 개의 비밀. **크리스마스 전에 시크릿 산타를 뽑고, 파티 당일 같은 방에서 비밀 미션을 하고, 디저트 때 둘 다 한 번에 Unwrap.** 영어·스페인어 지원, 방장이 미션을 직접 쓰거나 다른 사람이 쓴 미션을 골라 쓸 수 있다.

## 2. 목표와 제약
| 항목 | 내용 |
|---|---|
| 배포 목표 | 2026-12-18 (크리스마스 1주 전). 사용 피크는 12/20~25 |
| 비용 | 0원 (Vercel Hobby + Upstash 무료). 비상업 |
| 언어 | 영어(en), 스페인어(es) |
| 플랫폼 | 모바일 웹 우선 |
| 유지 | 로그인 없음, 실시간 소켓 없음 (5초 폴링 유지) |

## 3. 포지셔닝 (결정 사항)
- **브랜드는 "Secret Missions" 하나.** 시크릿 산타는 별도 서비스가 아니라 방의 옵션이다.
- **진입점은 검색 의도별로 분리**한다. 같은 방 엔진을 공유한다.
  - `/` : 비밀 미션 중심 랜딩 (기존)
  - `/secret-santa` : "Free Secret Santa generator — no sign-up" 랜딩. 제목·메타·OG 모두 시크릿 산타 키워드
  - `/es`, `/es/amigo-secreto` : 스페인어 랜딩 (스페인어권 명칭은 "Amigo Secreto", 스페인은 "Amigo Invisible"도 병기)
- **두 기능을 잇는 장치**
  - 시크릿 산타 방 화면에 "파티 날 이 방에서 비밀 미션도 할 수 있어요" 안내
  - 결과(Unwrap) 화면에서 산타 짝과 미션 결과를 함께 공개
- 프로젝트명·도메인(`secret-missions-christmas.vercel.app`)은 유지한다. 원하면 Vercel에 `*.vercel.app` 별칭을 추가할 수 있다(선택).

## 4. 핵심 사용자 흐름
1. **방장**: 랜딩 → Create → 방 설정(아래 5절) → 공유(링크/QR) → 본인 화면
2. **참가자**: 링크/QR → 이름 입력 → (산타가 뽑혔으면) 내 산타 대상 확인, (미션 모드면) 내 미션 확인
3. **방장 추첨**(산타 모드): 모두 참가한 뒤 "Draw names 🎅" → 서로 뽑히면 안 되는 짝 지정(선택) → 추첨. 늦게 온 사람이 있으면 다시 추첨 가능
4. **파티 당일**: 같은 링크로 들어와 미션 수행
5. **Unwrap**: 방장이 공개하면 미션 결과와 산타 짝(옵션)이 함께 공개됨

## 5. 방 만들기 설정 (방장만)
### 5.1 모드
| 값 | 설명 |
|---|---|
| `missions` | 비밀 미션만 (v1과 동일) |
| `santa` | 시크릿 산타만 |
| `both` | 둘 다 (**기본값**, `/secret-santa`에서 들어오면 `santa`가 기본) |

### 5.2 미션 구성 (`missions`/`both`일 때)
| 값 | 설명 |
|---|---|
| `default` | 서비스 기본 미션 100개만 (**기본값**) |
| `mixed` | 기본 미션 + 방장이 추가한 미션 |
| `custom` | 방장이 추가한 미션만. **최소 5개** |

- **직접 입력**
  - 한 줄씩 입력한다. 3~120자이고, 방당 최대 60개.
  - 난이도는 Easy / Sneaky / Legendary 중 선택하고, 기본값은 Sneaky.
- **다른 사용자 미션 고르기** (`mixed`/`custom`)
  - 입력 영역 아래에 **방 언어와 같은 언어**로 다른 방장들이 공유한 미션 목록을 보여준다.
  - 각 항목 옆 "+ Add"로 추가한다. 정렬은 **많이 선택된 순**이고, 처음 20개를 보여준 뒤 "더 보기"로 20개씩 늘린다.
  - 목록이 비어 있으면 영역을 숨기고 "Be the first to share a mission!"을 표시한다.
- **공유 동의**: 체크박스 "Share my missions with other hosts"를 둔다. **기본 켜짐.** 문구 아래에 "Don't include real names if you share."를 적는다.
- **검수 없음, 관리 화면 없음** (소유자 결정). 다른 사람 미션은 방장이 직접 골라야만 방에 들어가므로 방장이 거르는 역할을 한다.

### 5.3 시크릿 산타 옵션 (`santa`/`both`일 때)
| 항목 | 내용 |
|---|---|
| 예산 메모 | 선택, 최대 40자 (예: "$25") |
| 교환 날짜 메모 | 선택, 최대 40자 (예: "Dec 24 dinner") |
| Unwrap 때 산타 공개 | 체크박스, 기본 켜짐 |

### 5.4 방 언어
- 방을 만들 때 현재 화면 언어가 방 언어(`lang`)가 된다. 설정 화면에서 바꿀 수 있다.
- 방 언어는 **다른 사용자 미션 목록의 언어**와 **방장이 쓴 미션이 공유될 언어**를 정한다.

## 6. 다국어
- UI 문구는 `src/i18n/en.ts`, `src/i18n/es.ts` 사전으로 관리한다.
  - `THEME`의 문구는 사전으로 옮기고, `THEME`에는 색상과 이모지만 남긴다.
- **랜딩 페이지**는 경로로 언어를 정한다(`/`, `/es`, …). 검색 노출을 위해 서버에서 해당 언어로 렌더링한다.
- **방 안 화면**은 기기별 언어를 쓴다.
  - 우선순위: `localStorage["sm:lang"]` → `navigator.language`가 `es*`면 es → 방 언어
  - 헤더에 EN/ES 토글을 둔다.
- **기본 미션**은 id가 같은 영어·스페인어 덱 두 개다.
  - 서버는 요청자의 `lang`으로 미션 문장을 만들어 응답한다. 그래서 같은 방에서도 기기마다 다른 언어로 보인다.
- **방장이 쓴 미션**은 쓴 언어 그대로 모든 기기에 보인다.
- 스페인어 덱(`src/data/missions.es.ts`)은 **직역 금지.** 같은 id, 같은 난이도를 유지하되 스페인어권 크리스마스 문화(Nochebuena 저녁 등)에 맞게 다시 쓴다. v1의 미션 규칙(가족 친화, 정치·종교 없음 등)을 그대로 지킨다.

## 7. 데이터 모델 (Redis)
방 관련 키는 모두 TTL 30일(`ROOM_TTL`). 사용자 미션 풀(`ugc:*`)은 **TTL 없음.**

| 키 | 타입 | 내용 |
|---|---|---|
| `room:{code}` | Hash | v1 필드 + `mode`, `lang`, `missionSource`, `santaStatus`(`none`\|`open`\|`drawn`), `santaBudget`, `santaDate`, `santaReveal`(`1`\|`0`), `exclusions`(JSON `[[idA,idB],…]`) |
| `room:{code}:players` | Hash | v1과 같음. `Player` 변경은 아래 |
| `room:{code}:deck` | Set | 남은 **미션 키** (아래 형식) |
| `room:{code}:custom` | Hash | 방장이 쓴 미션과 골라 온 미션의 **스냅샷**. field=`c:{id}`, value=JSON `{ text, level }` |
| `room:{code}:santa` | Hash | field=giverId, value=receiverId. 추첨 때 통째로 교체 |
| `ugc:{lang}:missions` | Hash | field=ugcId, value=JSON `{ text, level, createdAt }` |
| `ugc:{lang}:picks` | Sorted Set | member=ugcId, score=선택 횟수(공유될 때 1로 시작) |

- **미션 키 형식**
  - 기본 미션은 `d:{번호}`, 방 전용 미션은 `c:{nanoid(8)}`.
  - 방은 전역 풀(`ugc`)을 참조하지 않고 **복사본을 가진다.** 풀이 바뀌어도 방은 영향받지 않는다.
- **ugcId**: 정규화한 문장(소문자 변환, 공백 압축, 문장부호 제거)의 sha1 앞 12자.
  - 같은 미션이 다시 공유되면 새로 만들지 않고 선택 횟수만 +1 한다.
  - 다른 방장이 목록에서 골라도 +1.
- **`Player` 변경**
  - `missionId: number`를 `missionKey: string`으로 바꾼다.
  - 산타 모드에서는 `missionKey`가 비어 있을 수 있다(`santa` 모드).
  - **호환**: v1 방의 숫자 `missionId`는 읽을 때 `d:{n}`으로 해석한다. 운영 중인 30일 TTL 방이 깨지면 안 된다.
- **덱**
  - `default`: 기본 미션 100개를 넣는다.
  - `mixed`: 기본 100개 + 방 전용 미션을 넣는다.
  - `custom`: 방 전용 미션만 넣는다.
  - 덱이 비면 v1처럼 같은 구성 안에서 중복 배정을 허용한다.

## 8. 시크릿 산타 추첨
- **최소 인원**: 3명. 방장도 추첨에 포함한다.
- **알고리즘**
  1. 참가자를 무작위로 섞는다.
  2. **한 바퀴 원(cycle)**으로 연결한다: A→B→C→…→A. 서로 주고받는 2인 짝이 생기지 않는다.
  3. 연결 중 제외 짝(exclusions, 양방향)에 걸리면 다시 섞는다. 최대 2,000회.
  4. 끝내 실패하면 400 "Too many exclusions — remove some pairs and try again."
- **다시 추첨**
  - Unwrap 전이면 방장이 언제든 할 수 있다.
  - 확인 문구: "Everyone's Secret Santa will change. Redraw?"
- **추첨 후 참가**
  - 참가는 막지 않는다. 늦게 온 사람은 산타 배정이 없다.
  - 방장 화면에 "{n} joined after the draw — Redraw to include them" 배너를 띄운다.
- **참가자 화면**
  - "You're the Secret Santa for… 🎅" 카드를 띄운다. 기본은 가려져 있고 탭하면 보인다(미션 카드와 같은 방식).
  - 예산과 날짜 메모를 같이 표시한다.
- **공개**: Unwrap 때 `santaReveal`이 켜져 있으면 결과 화면에 "Ana 🎁→ Ben 🎁→ …" 순서로 원을 보여준다.

## 9. 개인 링크 (재접속)
- 시크릿 산타는 추첨부터 교환까지 며칠이 걸린다. 기기나 브라우저가 바뀌면 지금 구조(localStorage)로는 자기 자리를 잃는다.
- 참가 후 "Save your personal link 🔑" 버튼을 둔다.
  - 형식: `/t/{code}#k={playerId}.{playerToken}` (방장은 `.{hostToken}`을 덧붙인다).
  - **해시(#)를 쓰는 이유**: 서버 로그에 남지 않는다.
- 클라이언트는 페이지를 열 때 해시를 읽어 localStorage에 저장하고, 주소창에서 해시를 지운다.
- 안내 문구: "Anyone with this link can see your mission and Secret Santa. Keep it to yourself."

## 10. API 변경
v1 규칙 유지: 모든 응답은 JSON, 에러는 `{ error }`, 토큰은 본인 응답 외에 노출 금지, 방 생성·참가는 IP당 분당 10회.

| Method & Path | 변경 |
|---|---|
| `POST /api/rooms` | body 추가: `lang`, `mode`, `missionSource`, `customMissions: [{ text, level, share }]`, `pickedUgcIds: string[]`, `santa: { budget?, date?, reveal }`. 검증: `custom`인데 미션 < 5개면 400. `share`인 미션은 `ugc:{lang}`에 넣거나 +1, 고른 `pickedUgcIds`도 +1 하고 방 `custom`에 복사 |
| `POST /api/rooms/[code]/join` | 산타 상태와 관계없이 참가 허용. 미션 모드가 아니면 미션을 배정하지 않음 |
| `GET /api/rooms/[code]` | query에 `lang` 추가(기본 미션 문장 언어). 응답 추가: `mode`, `lang`, `santa: { status, budget, date, unassignedCount }`. 본인(`me`)에 `santa: { receiver: { id, name } }`(추첨 후). 공개 후에는 `santaChain`(reveal 켜짐일 때) |
| `POST /api/rooms/[code]/santa/draw` (신규) | `{ hostToken, exclusions }`. 추첨 또는 다시 추첨. 공개 후에는 409, 3명 미만이면 400 |
| `GET /api/missions/community` (신규) | `?lang=en&offset=0` → `{ items: [{ id, text, level, picks }], nextOffset }`. 20개씩, 선택 횟수 순. IP당 분당 30회 |
| `POST /api/rooms/[code]/players/[playerId]` | 리롤은 그 방의 덱 구성 안에서 |
| `GET /api/og` | `?lang` 지원. 산타 방이면 "The Johnson Table drew their Secret Santas 🎅" 문구 |

## 11. 페이지
| 경로 | 내용 |
|---|---|
| `/`, `/es` | 비밀 미션 랜딩. "Also: free Secret Santa draw →" 링크 추가 |
| `/secret-santa`, `/es/amigo-secreto` | 시크릿 산타 랜딩. 히어로 "Free Secret Santa generator 🎅 No sign-up, no emails", How it works 3단계(Create → Share link → Draw), 하단에 "Make the party fun too: secret missions" 안내. CTA는 `/create?mode=santa` |
| `/create` | 5절 설정. 기본 화면은 짧게 유지: 테이블 이름, 내 이름, 모드. "Customize missions"와 "Secret Santa options"는 접힌 영역으로 둔다(한 화면 한 행동 원칙) |
| `/t/[code]` | v1 화면 + 산타 카드 + 방장 추첨 영역(참가자 목록, 제외 짝 지정, Draw/Redraw) + 개인 링크 버튼 + EN/ES 토글 |
| `/mission` | 솔로 모드. 언어 토글 추가 |

## 12. 분석 이벤트 (추가)
`room_created`(속성: `mode`, `source`, `lang`), `santa_drawn`, `santa_redrawn`, `santa_viewed`, `custom_mission_added`(개수), `community_mission_picked`, `personal_link_copied`, `lang_switched`, `santa_landing_cta`

## 13. 범위 밖 (하지 말 것)
로그인, 검수·신고·관리자 페이지, 실시간 소켓, LLM API, 결제, 이메일·문자 알림, 위시리스트 상품 링크, 기간형 마니또, en/es 외 언어, 상황별 덱(가족/파티)

## 14. 우선순위와 자르는 순서
| 우선순위 | 항목 |
|---|---|
| P0 (반드시) | 미션 키 리팩터링 + 호환, 다국어 기반 + 스페인어 UI·덱, 시크릿 산타 추첨·카드·Unwrap 공개, 개인 링크, 방 전용 미션 입력, `/secret-santa` 랜딩 |
| P1 | 다른 사용자 미션 목록 + 공유, 제외 짝 지정, 늦은 참가 배너 |
| P2 | `/es/amigo-secreto` 랜딩, 산타 방 OG 문구 |

**시간이 밀리면 P2 → 다른 사용자 미션 목록 → 제외 짝 순서로 자른다.** P0은 자르지 않는다.

## 15. 일정 (2026-12-13 ~ 12-18)
| 날짜 | 작업 | 완료 기준 |
|---|---|---|
| 12/13 | 미션 키 리팩터링(호환 포함), i18n 사전 구조, en 사전 이전 | 기존 방이 그대로 열림, 빌드 통과 |
| 12/14 | 방 설정 UI(모드·미션 구성·직접 입력), `POST /api/rooms` 확장 | `custom` 방에서 직접 쓴 미션만 배정됨 |
| 12/15 | 산타 추첨 API·알고리즘, 참가자 산타 카드, 방장 추첨 영역, 개인 링크 | 브라우저 4개로 추첨 → 각자 대상 확인 → 다시 추첨 |
| 12/16 | 스페인어 사전·덱, EN/ES 토글, `/secret-santa` 랜딩, Unwrap 산타 공개 | 같은 방에서 기기마다 다른 언어로 보임 |
| 12/17 | 다른 사용자 미션 목록·공유, 제외 짝, 분석 이벤트, 실제 휴대폰 테스트 | 운영(미리보기)에서 전체 흐름 통과 |
| 12/18 | 운영 배포, 버퍼, 데모 녹화 | 운영 URL에서 en/es × 3개 모드 통과 |

## 16. 알려진 위험
- **검수 없음**: 공유된 미션에 부적절한 문장이 있을 수 있다. 완화책은 두 가지다. 방장이 골라야만 방에 들어가고, 선택 횟수 순 정렬이라 장난성 문장은 아래로 내려간다. (소유자가 이 위험을 받아들임)
- **개인정보**: 방장이 실명을 넣고 공유할 수 있다. 공유 체크박스 아래 안내 문구로 완화한다.
- **저장 용량**: `ugc:*`는 TTL이 없어 계속 쌓인다. 문장 120자 제한, 중복 제거, 방당 60개 제한을 둔다. Upstash 무료 한도는 대시보드에서 주기적으로 확인한다.
- **시기**: 12/18 배포 시점에는 이미 추첨을 마친 모임이 많아 산타 유입이 제한적일 수 있다. 대신 파티 당일 비밀 미션 쪽은 영향이 없다.
- **Preview 환경변수**: Upstash 변수가 Production에만 있다. 12/17 미리보기 테스트 전에 Preview도 체크해야 한다(PROGRESS.md 참고).
