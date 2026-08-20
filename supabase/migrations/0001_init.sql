-- 강점 지도 — 초기 스키마
--
-- 안전설계의 핵심(PRD 3.2, "타협 불가"): 개별 응답은 크리에이터에게도 보이지 않는다.
-- 클라이언트에 나가는 것은 (a) 단어별 집계, (b) 참여자 닉네임 목록 — 두 정보가
-- 서로 연결되지 않은 형태뿐이다. 이 제약이 깨지면 서비스 전체가 무의미해진다.
--
-- 그래서 방어를 두 겹으로 둔다:
--   1) RLS를 켜되 **정책을 하나도 만들지 않는다** → anon 키로는 어느 테이블도 못 읽고 못 쓴다.
--      (앱은 서버 라우트에서 service_role 키로만 접근하고, 브라우저는 Supabase를 직접 부르지 않는다.)
--   2) 집계는 아래 `map_aggregate()` 함수로만 노출한다 → 라우트에 버그가 나도
--      개별 행이 새어나갈 경로가 없다.

create extension if not exists pgcrypto;

-- ── maps ────────────────────────────────────────────────────────────────────
create table if not exists public.maps (
  id                uuid primary key default gen_random_uuid(),
  -- URL용 짧은 고유키. 이것이 지도에 접근하는 유일한 수단이다(로그인 없음)
  slug              text not null unique,
  creator_nickname  text not null,
  -- 크리에이터 자기선택 단어 id 배열 — 카테고리당 3~5개, 총 15~25개
  self_word_ids     jsonb not null,
  -- 원문 IP는 저장하지 않는다. 서버 salt로 해시한 값만 (중복·rate limit 판정용)
  ip_hash           text,
  created_at        timestamptz not null default now(),
  -- 데이터 보존 정책 판단용
  last_viewed_at    timestamptz
);

create index if not exists maps_ip_hash_created_idx on public.maps (ip_hash, created_at desc);

-- ── responses ───────────────────────────────────────────────────────────────
create table if not exists public.responses (
  id                  uuid primary key default gen_random_uuid(),
  map_id              uuid not null references public.maps(id) on delete cascade,
  responder_nickname  text not null,
  word_ids            jsonb not null,
  ip_hash             text,
  created_at          timestamptz not null default now()
);

create index if not exists responses_map_idx on public.responses (map_id);
create index if not exists responses_ip_hash_created_idx on public.responses (ip_hash, created_at desc);
-- (여기 있던 (map_id, ip_hash) 유니크 인덱스는 0003 에서 제거했다.
--  한 IP 뒤에 여러 사람이 있어서 — 같은 와이파이, 통신사 CGNAT —
--  진짜 친구들이 "이미 참여했어요"로 막혔다. 자세한 경위는 0003 참조.
--  새로 세팅하는 경우 이 인덱스를 만들지 말 것.)

-- ── RLS: 정책 없이 켜기 = anon 전면 차단 ────────────────────────────────────
alter table public.maps      enable row level security;
alter table public.responses enable row level security;
-- 의도적으로 policy를 만들지 않는다. service_role은 RLS를 우회하므로 서버 라우트만 동작한다.
-- anon 키가 유출돼도 읽기·쓰기가 전부 막힌다.

-- ── 집계 함수 ───────────────────────────────────────────────────────────────
-- 개별 응답을 절대 반환하지 않는다. 단어별 카운트와 닉네임 목록만, 서로 연결되지 않은 채로.
--
-- 참여자 목록을 n>=3 부터 공개하는 이유: 참여자가 1명이면
-- "닉네임 1개 + 그 사람이 고른 단어 전체"가 되어 반익명이 성립하지 않는다.
-- 2명이어도 두 사람의 선택을 상당 부분 좁힐 수 있어 3명을 하한으로 뒀다.
create or replace function public.map_aggregate(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with m as (
    select id, creator_nickname, self_word_ids, created_at
    from public.maps where slug = p_slug
  ),
  r as (
    select responder_nickname, word_ids, created_at
    from public.responses where map_id = (select id from m)
  ),
  counts as (
    select elem #>> '{}' as word_id, count(*)::int as v
    from r, lateral jsonb_array_elements(r.word_ids) as elem
    group by 1
  )
  select case when not exists (select 1 from m) then null else jsonb_build_object(
    'creatorNickname', (select creator_nickname from m),
    'selfWordIds',     (select self_word_ids   from m),
    'createdAt',       (select created_at      from m),
    'n',               (select count(*)::int from r),
    'votes',           coalesce((select jsonb_object_agg(word_id, v) from counts), '{}'::jsonb),
    'participants',    case
                         when (select count(*) from r) >= 3
                         then coalesce((select jsonb_agg(responder_nickname order by created_at) from r), '[]'::jsonb)
                         else '[]'::jsonb
                       end
  ) end;
$$;

-- 결과 화면 진입 시 호출. 보존 정책 판단용 타임스탬프만 갱신한다
create or replace function public.touch_map(p_slug text)
returns void
language sql
volatile
security definer
set search_path = public
as $$
  update public.maps set last_viewed_at = now() where slug = p_slug;
$$;

-- anon에게는 이 두 함수조차 주지 않는다 (서버 라우트가 service_role로 부른다)
revoke all on function public.map_aggregate(text) from public, anon;
revoke all on function public.touch_map(text)     from public, anon;
