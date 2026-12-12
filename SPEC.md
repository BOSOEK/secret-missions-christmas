# Secret Missions — Thanksgiving Edition
기획서 + 개발 계획서 (이 문서만으로 바로 개발 시작 가능하도록 작성됨)

> **2026-12 업데이트 (Christmas Edition)**: 이 저장소는 현재 크리스마스판이다. 기능·API·데이터 모델은 이 문서 그대로이고, 아래만 달라졌다. 자세한 진행 상황과 배포 구성은 [PROGRESS.md](./PROGRESS.md) 참고.
> - 테마/카피/색상: 크리스마스 (🎄🎁❄️, 공개 = "Unwrap"), 9절 팔레트 대신 `src/config/theme.ts` · `src/app/globals.css` 기준
> - 미션 덱: 크리스마스 미션 100개 (`src/data/missions.ts`)
> - 방 TTL: 72시간 → **30일** (6절의 259200초는 더 이상 유효하지 않음)
> - 배포: Vercel 프로젝트 `secret-missions-christmas`, GitHub `main` push 시 자동 배포, Redis는 upstash.com에서 직접 만든 DB (`UPSTASH_REDIS_REST_*`)
> - 13·15절의 일정과 런칭 체크리스트는 추수감사절 당시 기록이다.

> **Claude Code에게**: 이 문서가 단일 기준(source of truth)이다. 범위 밖 기능은 추가하지 말 것. 미션 데이터는 같은 폴더의 `missions.ts`를 `src/data/missions.ts`로 그대로 사용한다. 막히는 결정이 있으면 이 문서의 "결정 사항"을 따르고, 없으면 가장 단순한 쪽을 택한다.

---

## 1. 한 줄 요약
추수감사절 가족 식사에서 각자 휴대폰으로 **비밀 미션**을 받고, 들키지 않게 수행한 뒤 **디저트 타임에 전원 공개**하는 무료 웹 파티게임.

## 2. 목표와 제약
| 항목 | 내용 |
|---|---|
| 목표 | 배포 당일 방문자 100명 이상 (Vercel Analytics 기준) |
| 타깃 | 미국 유저, 내일(11/26) 추수감사절 가족·친구 모임 |
| 개발 시간 | 3시간 (개발 + 배포) |
| 비용 | 0원 (Vercel Hobby + Upstash 무료 티어). 비상업·무료 운영 |
| 언어 | UI 전부 영어 |
| 플랫폼 | 모바일 웹 우선 (식탁에서 휴대폰으로 사용) |

## 3. 핵심 사용자 흐름
1. **방장(Host)**: 랜딩 → "Create a table" → 테이블 이름 + 본인 이름 입력 → 방 생성 → 공유 화면(링크 복사 / 네이티브 공유 / QR 코드) → 본인 미션 확인
2. **참가자**: 공유 링크 또는 QR → 이름 입력 → 본인만 보이는 미션 카드 → 몰래 수행 → "Done ✓" 탭
3. **공개**: 방장이 디저트 타임에 "Reveal missions 🥧" → 모든 참가자 화면이 결과 화면으로 전환 → 누가 어떤 미션을 받았고 성공/들킴 여부 공개 → 결과 공유
4. **솔로 모드**: 방 없이 "Just give me a mission" → 랜덤 미션 1장 (Reddit 등에서 들어온 사람이 즉시 맛보게 하는 용도, 방 만들기로 유도)

## 4. 기능 범위

### MVP (반드시)
- 방 생성 / 참가 / 내 미션 보기
- 미션 카드는 기본 가려진 상태 → "Tap to reveal" (옆 사람이 엿보지 못하게), 다시 가리기 가능
- 미션 리롤 1회 (방 내 중복 없이 새 미션)
- 상태 버튼: `Done ✓` (성공) / `Got caught 😅` (들킴) / 되돌리기
- 공개 전에는 다른 참가자 목록에 **이름과 참가 인원만** 노출 (미션·상태 비공개)
- 방장 전용 "Reveal" 버튼 → 결과 화면 (참가자별 미션, 상태, 성공 수, 우승자 하이라이트)
- 결과 공유: 결과 페이지 URL + 동적 OG 이미지 ("The Johnson Table pulled off 5/7 secret missions 🦃")
- 솔로 모드 `/mission`
- Vercel Analytics + 커스텀 이벤트
- 방 데이터 72시간 TTL 자동 삭제

### 범위 밖 (하지 말 것)
로그인/회원가입, LLM API, 실시간 소켓, 채팅, 다국어, 결제, 관리자 페이지, 미션 직접 작성 기능, 고발(accuse) 기능

## 5. 결정 사항 (기술 스택)
| 영역 | 선택 | 이유 |
|---|---|---|
| 프레임워크 | Next.js (App Router, TypeScript, `create-next-app` 최신) | Vercel 배포 최적 |
| 스타일 | Tailwind CSS | 빠름 |
| 저장소 | Upstash Redis (`@upstash/redis`) via Vercel Marketplace | 스키마 없음, TTL 내장, 원자적 연산(SPOP/HSET)으로 동시 참가 레이스 방지 |
| 동기화 | 클라이언트 5초 폴링 | 실시간 불필요 |
| QR | `qrcode.react` | 식탁에서 바로 참가 |
| OG 이미지 | `next/og` (`ImageResponse`) | 결과 공유 카드 |
| 분석 | `@vercel/analytics` | 방문자 100명 확인 |
| 레이트 리밋 | `@upstash/ratelimit` (방 생성/참가 IP당 분당 10회) | 남용 방지 |

**환경변수**: Vercel Marketplace의 Upstash 연동은 `KV_REST_API_URL` / `KV_REST_API_TOKEN`을 주입할 수 있고, 직접 연결 시엔 `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`이다. `src/lib/redis.ts`에서 **두 이름 모두 지원**할 것:
```ts
import { Redis } from "@upstash/redis";
export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN!,
});
```

## 6. 데이터 모델 (Redis)
모든 키에 TTL 259200초(72h). 생성 시 일괄 설정.

| 키 | 타입 | 내용 |
|---|---|---|
| `room:{code}` | Hash | `tableName`, `hostToken`, `status`(`playing`\|`revealed`), `createdAt` |
| `room:{code}:players` | Hash | field=`playerId`, value=JSON `Player` |
| `room:{code}:deck` | Set | 남은 미션 id. 방 생성 시 전체 미션 id로 초기화, 배정 시 `SPOP` |

```ts
type Player = {
  id: string;          // nanoid(8)
  name: string;        // trim, 1~20자
  token: string;       // nanoid(24), 본인 인증용. 응답에서 다른 사람에게 절대 노출 금지
  missionId: number;
  rerolled: boolean;
  status: "pending" | "done" | "caught";
  isHost: boolean;
  joinedAt: number;
};
```
- 방 코드: 혼동 문자 제외 대문자+숫자 5자 (`ABCDEFGHJKMNPQRSTUVWXYZ23456789`), 충돌 시 재생성
- 덱이 비면(30명 초과 등) 전체 덱에서 랜덤 중복 허용
- 플레이어당 최대 30명/방

## 7. API
모든 응답 JSON. 에러는 `{ error: string }` + 적절한 status.

| Method & Path | Body / Query | 동작 | 응답 |
|---|---|---|---|
| `POST /api/rooms` | `{ tableName, hostName }` | 방 생성, 덱 초기화, 방장 플레이어 생성+미션 배정 | `{ code, hostToken, playerId, playerToken }` |
| `POST /api/rooms/[code]/join` | `{ name }` | 플레이어 생성 + `SPOP` 미션 배정. status가 `revealed`면 409 | `{ playerId, playerToken }` |
| `GET /api/rooms/[code]` | `?playerId&token` (선택) | 방 상태 조회 | 아래 참고 |
| `POST /api/rooms/[code]/players/[playerId]` | `{ token, action }` action=`done`\|`caught`\|`pending`\|`reroll` | 본인 상태 변경. reroll은 1회만, `SPOP`으로 새 미션 | `{ ok: true }` |
| `POST /api/rooms/[code]/reveal` | `{ hostToken }` | status → `revealed` | `{ ok: true }` |
| `GET /api/og` | `?code` | 결과 OG 이미지 1200×630 | image |

`GET /api/rooms/[code]` 응답:
- 공통: `{ code, tableName, status, playerCount, players: [{ id, name, isHost }] }`
- token 일치 시 추가: `me: { id, name, isHost, mission: {id,text,level}, status, rerolled }`
- `status === "revealed"`일 때만 players 각 항목에 `mission`, `status` 포함
- 존재하지 않는 방: 404

## 8. 페이지
| 경로 | 내용 |
|---|---|
| `/` | 랜딩. 히어로 "Secret missions for your Thanksgiving table 🦃", 서브 "Everyone gets a secret mission on their phone. Pull it off without getting caught. Reveal at dessert." 미션 카드 예시 3장 자동 로테이션, CTA 2개(`Create a table` / `Just give me a mission`), How it works 3단계, 푸터 "Free. No sign-up. Made with love from Korea 🇰🇷" |
| `/create` | 테이블 이름(placeholder "The Johnson Table") + 본인 이름 → 생성 후 `/t/[code]`로 이동 |
| `/t/[code]` | 상태에 따라 3가지 화면: (a) 토큰 없음 & playing → 이름 입력 참가 폼 (b) 참가함 & playing → 내 미션 화면 (c) revealed → 결과 화면. 5초 폴링 |
| `/mission` | 솔로 모드. 랜덤 미션 1장 + "Another one" + "Play with your family → Create a table" |

**클라이언트 저장**: `localStorage["sm:{code}"] = { playerId, playerToken, hostToken? }`. 같은 기기 재방문 시 자동 복귀. localStorage 접근은 try/catch.

**내 미션 화면 구성** (`/t/[code]`, playing):
- 상단: 테이블 이름, 참가자 수, (방장만) 공유 버튼 영역 — 링크 복사, `navigator.share`, QR 코드 토글
- 미션 카드: 기본 가림 → 탭 시 노출, "Hide" 버튼. 레벨 뱃지 (🟢 Easy / 🟡 Sneaky / 🔴 Legendary)
- 버튼: `Done ✓` / `Got caught 😅` / (선택 후) `Undo`
- 리롤: "Swap mission (1 left)" — 사용 후 비활성
- 참가자 이름 목록 (미션 비공개)
- 방장 전용 하단 고정: `Reveal missions 🥧` + 확인 모달 ("Everyone's missions will be shown. Ready for dessert?")
- 안내 문구: "Keep your phone face down. Act natural."

**결과 화면**:
- "🥧 Dessert reveal!" 헤더, "{done}/{total} missions pulled off"
- 참가자 카드 리스트: 이름, 미션, 상태 뱃지(✅ Pulled it off / 😅 Caught / 🤷 Didn't try). Legendary 성공자 우선 정렬
- MVP 뱃지: Legendary 성공자 > Sneaky 성공자 > 아무 성공자 순 1명(동점 시 먼저 참가한 사람)
- 버튼: `Share results` (navigator.share → 결과 URL, 미지원 시 복사), `Play again at Christmas 🎄`(랜딩으로)
- 결과 페이지의 `generateMetadata`에서 OG 이미지 `/api/og?code=...` 지정

## 9. 디자인 가이드
- 따뜻한 가을 팔레트: 배경 크림 `#FFF7ED`, 메인 호박 오렌지 `#EA580C`, 보조 브라운 `#7C2D12`, 포인트 크랜베리 `#BE123C`
- 미션 카드는 "봉인된 쪽지/봉투" 느낌: 둥근 모서리, 살짝 기울어진 종이 질감 그림자, 크고 굵은 텍스트(최소 22px)
- 엄지로 누르기 쉬운 큰 버튼(높이 52px 이상), 한 화면 한 행동
- 이모지 적극 사용(🦃🥧🍂), 폰트는 시스템 폰트 + 제목만 `next/font`의 둥근 디스플레이 폰트 하나
- 다크모드 불필요

## 10. 분석 이벤트 (`track()`)
`room_created`, `player_joined`, `mission_revealed`(카드 열람), `mission_rerolled`, `status_done`, `status_caught`, `reveal_clicked`, `results_shared`, `solo_mission`, `solo_to_create`

## 11. 보안·품질 체크
- player token / hostToken은 본인 응답 외 절대 노출 금지
- 이름: trim, 1~20자, HTML 이스케이프(React 기본), 빈 값 거부
- 존재하지 않는 방, 만료된 방 → 친절한 화면 ("This table has been cleared 🍽️" + 새 방 만들기)
- revealed 이후 참가 시도 → "Missions already revealed!" 결과 화면으로
- 폴링은 탭이 hidden이면 중지 (`document.visibilityState`)

## 12. 폴더 구조
```
src/
  app/
    page.tsx                 # 랜딩
    create/page.tsx
    t/[code]/page.tsx        # 서버: generateMetadata(OG) / 클라이언트 컴포넌트 렌더
    t/[code]/TableClient.tsx
    mission/page.tsx
    api/rooms/route.ts
    api/rooms/[code]/route.ts
    api/rooms/[code]/join/route.ts
    api/rooms/[code]/players/[playerId]/route.ts
    api/rooms/[code]/reveal/route.ts
    api/og/route.tsx
    layout.tsx               # <Analytics /> 포함, 기본 메타데이터/OG
  components/                # MissionCard, ShareBox, PlayerList, ResultList, Button
  data/missions.ts           # 제공된 파일 그대로
  lib/redis.ts, lib/room.ts (Redis 로직), lib/code.ts, lib/storage.ts (localStorage)
```

## 13. 3시간 개발 일정
| 시간 | 작업 | 완료 기준 |
|---|---|---|
| 0:00–0:15 | `create-next-app`, 패키지 설치, Vercel 프로젝트 연결, Upstash 연동, env pull | 로컬에서 Redis 읽기/쓰기 확인 |
| 0:15–1:05 | `lib/room.ts` + API 6개 | curl로 생성→참가→상태변경→공개 전 흐름 통과 |
| 1:05–1:50 | `/create`, `/t/[code]` 3개 화면, 폴링, localStorage | 브라우저 3개 창으로 전체 플레이 가능 |
| 1:50–2:15 | 결과 화면, OG 이미지, 공유 | 결과 URL을 공유 디버거에 넣었을 때 카드 표시 |
| 2:15–2:35 | 랜딩, 솔로 모드, 디자인 다듬기 | 모바일 뷰에서 깔끔 |
| 2:35–2:50 | `vercel --prod` 배포, 실제 휴대폰 2대로 테스트 | 운영 URL에서 전체 흐름 통과 |
| 2:50–3:00 | 버퍼 / 마케팅 자료용 화면 녹화 | 15초 데모 영상 확보 |

**시간이 밀리면 자르는 순서**: QR 코드 → OG 동적 이미지(정적 OG로 대체) → 솔로 모드 → 리롤. 결과 화면과 공유 링크는 절대 자르지 않는다.

## 14. 배포 (Vercel)
1. `npx vercel link` → 프로젝트 생성 (이름 예: `secret-missions-thanksgiving` → `*.vercel.app`)
2. Vercel 대시보드 → Storage/Marketplace → Upstash for Redis 생성 후 프로젝트에 연결
3. `npx vercel env pull .env.local`
4. Vercel 대시보드에서 Web Analytics 활성화
5. `npx vercel --prod`
6. 운영 URL에서 확인: 방 생성 → 다른 기기 참가 → 공개 → 결과 공유 미리보기

## 15. 런칭 체크리스트 (한국 시간)
- [ ] 14:00 배포 완료
- [ ] 15:00 데모 녹화: 브라우저 3창 나란히, 미션 받기 → Done → Reveal (15초, 자막만)
- [ ] 15:30 미션 카드 9장 이미지(웃긴 것 위주) 제작
- [ ] 16:00 X 게시 + r/SideProject 게시
- [ ] 22:00~01:00 (미국 동부 오전) 본 게시: 추수감사절 게임을 묻는 Reddit 스레드에 댓글 5~10개, 커뮤니티 규칙 확인 후 게시글, X 재게시
- [ ] 다음날 오전 Vercel Analytics 확인

## 16. 크리스마스 재활용 대비
테마(색상·이모지·카피)와 미션 덱을 `src/config/theme.ts`, `src/data/missions.ts`로 분리해 두면 12월에 덱과 카피만 교체해 재배포 가능. MVP에서는 상수로 분리만 해 둘 것.
