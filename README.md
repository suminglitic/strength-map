# 강점 지도 (Strength Map)

친구들이 골라준 단어가 별처럼 쌓여 "확실한 내 강점"과 "나도 몰랐던 내 모습"이 지도 위에 드러나는 서비스.

기획·근거·화면 스펙은 워크스페이스 쪽에 있다:
`do-better-workspace-v2/10-projects/11-강점지도/webapp-prd.md` (v4)

---

## 로컬 실행

```bash
npm install
cp .env.local.example .env.local   # 값 채우기 (아래 참조)
npm run dev
npm test                           # 지도·유형 로직 회귀 테스트
```

**Supabase 없이도 결과 화면을 볼 수 있다.** 개발 모드에서만 동작하는 가짜 지도가 있다:

| 주소 | 상태 |
|---|---|
| `/m/demo` | 응답자 15명 |
| `/m/demo~0` | 아무도 참여 안 함 (Empty) |
| `/m/demo~1` `/m/demo~2` | 참여자 목록이 감춰지는 구간 |
| `/m/demo~3` `/m/demo~6` | 접기 임계값이 올라가는 구간 |

production 빌드에서는 이 분기 자체가 죽는다 (`src/lib/db.ts`의 `NODE_ENV` 검사).

## 환경변수

| 이름 | 설명 |
|---|---|
| `SUPABASE_URL` | Supabase 대시보드 → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | 같은 화면의 `service_role` 키. **절대 커밋하지 말 것** |
| `IP_HASH_SALT` | 아무 긴 랜덤 문자열 (`openssl rand -hex 32`). 비우면 rate limit이 꺼진다 |
| `SITE_URL` | 공유 링크에 박을 정본 주소 (예: `https://strength-map.vercel.app`). **배포 환경에서는 반드시 넣을 것** — 아래 참조. 로컬에서는 비워둔다 |

`NEXT_PUBLIC_` 접두사가 붙은 변수가 하나도 없는 게 의도다 — 브라우저는 Supabase를 직접
부르지 않으므로 anon 키도, URL도 클라이언트에 나갈 이유가 없다.

> **`SITE_URL`을 비워두면 안 되는 이유**: 안 넣으면 공유 링크가 *접속한 호스트*로 만들어진다.
> Vercel은 배포마다 `strength-{hash}-{scope}.vercel.app` 같은 **배포 전용 주소**를 따로 만드는데,
> 크리에이터가 하필 그 주소로 지도를 만들면 거기서 복사한 링크에 그 호스트가 박히고
> **다음 배포가 나가는 순간 친구들이 받은 링크가 죽는다.**

## 배포

1. Supabase 프로젝트 생성 → SQL Editor에서 `supabase/migrations/` 안의 SQL을 **번호 순서대로** 실행
2. GitHub 저장소에 push
3. **Vercel 대시보드에서 GitHub import** (CLI 아님)
4. 위 환경변수 4개를 Vercel UI에 등록
5. **Settings → Deployment Protection 해제** — 안 하면 링크를 받은 친구가 로그인 화면을 본다

> ⚠ **환경변수를 추가한 뒤 Redeploy 할 때 주의**: 기존 배포에서 "Redeploy"를 누르면
> **그 배포의 커밋이 그대로 다시 나간다.** 새 코드가 필요하다면 최신 커밋으로 배포가
> 나갔는지 확인할 것 (git push가 자동 배포를 트리거한다). 실제로 이것 때문에
> `SITE_URL`을 넣고도 반영이 안 된 적이 있다.

> ⚠ **첫 커밋 전에 반드시**: `git config user.email "cloudesumin@gmail.com"`
> 이 PC는 전역 git config가 비어 있어 회사 이메일(`@sktelecom.com`)을 자동 추론하고,
> 그러면 Vercel이 "commit email could not be matched"로 배포를 막는다.
> 사고 시 복구는 `git commit --allow-empty` (HEAD 커밋의 작성자만 맞으면 된다).

Supabase 무료 프로젝트는 7일간 요청이 없으면 정지되고 수동 복구가 필요하다.
`vercel.json`의 cron이 하루 한 번 `/api/keepalive`를 두드려 그걸 막는다.

## 구조

```
src/lib/          순수 로직 — 프레임워크와 무관, 테스트로 고정돼 있다
  words.ts        96개 단어 뱅크 (5영역 × 5·4유형 × 4단어) + mod/desc
  mapLayout.ts    지도 배치. 좌표만 반환하고 그리지 않는다
  typeName.ts     비율 기준 1·2순위 → 유형명 조합, 부제 문장
  marks.ts        Johari 3구분, 범례 접기 기준
  privacy.ts      참여자 목록 공개 하한 (n>=3)
  validate.ts     서버 측 입력 검증 + 금칙어
src/components/   화면 조각 (지도 SVG, 범례, 분포 막대, 선택 위저드)
src/app/          라우트
supabase/         스키마 + RLS + 집계 함수
```

## 건드리기 전에 읽을 것

**1. 개별 응답은 어디에도 노출되지 않는다** (PRD가 "타협 불가"로 못박은 항목)

방어가 세 겹이다. 하나라도 풀면 서비스의 전제가 무너진다.

- `responses` 테이블은 RLS가 켜져 있고 **정책이 하나도 없다** → anon 키로는 읽기·쓰기 전부 불가
- 집계는 `map_aggregate()` 함수로만 나간다 → 라우트에 버그가 나도 개별 행이 샐 수 없다
- 참여자 이름은 `n >= 3` 부터 공개한다 (`lib/privacy.ts`). 1명이면 "이름 하나 + 그 사람이
  고른 단어 전체"라 익명이 아니다

제출 완료 화면이 "내가 고른 단어"를 보여줄 때도 서버에 다시 묻지 않고 sessionStorage에
잠깐 들고 간 값을 쓴다. 개별 응답을 되읽는 API를 만드는 순간 구멍이 생긴다.

**2. 지도 반경의 상한은 고정값이다** (`S_CEIL = 0.85`)

`s = v/(n+2)`의 이론적 최댓값은 `n/(n+2)`라 n과 함께 커진다. 이걸 "지도 내 최고 점수"로
정규화하면 n=1일 때 첫 응답자의 선택이 곧 최고점이 되어 전부 중심에 붙는다 — "아직 확정된
게 없다"를 보여야 하는데 정반대가 된다. 프로토타입에서 실제로 났던 회귀라 테스트로 고정해뒀다.

**3. 유형 비교는 절대 득표수가 아니라 비율(share)로 한다**

⑤분위기는 유형이 4개뿐이라(Russell 모델이 4분면) 5개인 나머지보다 절대 득표가 구조적으로
크게 나온다. 절대값으로 비교하면 매번 1·2순위를 독식한다.

**4. 손글씨 폰트(Gaegu)는 고정 카피에만 쓴다**

`/public/fonts`의 Gaegu는 **앱에 등장하는 글자만 담은 서브셋**이다. 사용자가 입력한 닉네임을
손글씨로 렌더하면 서브셋에 없는 글자가 전부 폴백돼 한 문장 안에서 폰트가 뒤섞인다.
닉네임이 들어가는 자리는 `font-family: var(--body)`로 둔다.

**고정 카피를 새로 쓰거나 고치면 서브셋을 다시 떠야 한다** — Google Fonts의 `text=`
파라미터로 받되, 한글을 넘길 때는 바이트를 직접 퍼센트 인코딩할 것
(`curl --data-urlencode`는 UTF-8을 깨뜨린다).

## 아직 안 한 것 (2차)

- 지도별 **동적 OG 이미지** (`@vercel/og` + `layoutMap` 재사용). 카톡 확산에 가장 효과가 크다
- 풀 랜딩 페이지 (샘플 지도·SOKA 근거·3단계 설명) — 지금은 최소형
- 지도 라벨 밀도 재조정. 현재 "영역당 상위 2개"는 가짜 15명 기준으로 맞춘 값이라
  실사용 응답이 쌓여야 판단할 수 있다
- 화면에서 직접 지도를 지우는 기능 (지금은 이메일 문의로 수동 처리)
