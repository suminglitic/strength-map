-- 공유용 주소와 주인용 주소를 분리한다.
--
-- 왜 필요한가: 친구는 카톡으로 받은 링크에서 이미 slug 를 알고 있다. 그래서
-- "지도 보기 버튼을 숨기는" 정도로는 주소창에서 경로 한 조각만 지우면 뚫린다.
-- 로그인이 없는 서비스라, 크리에이터만 결과를 보게 하려면 slug 와 무관한
-- 별도의 비밀값이 있어야 한다.
--
--   /m/<slug>        친구 응답 화면 (이걸 공유한다)
--   /r/<owner_token> 크리에이터 결과 지도 (이건 공유하지 않는다)

alter table public.maps add column if not exists owner_token text;

-- 기존 행이 있다면 채워준다 (없어도 안전하게 통과한다)
update public.maps
   set owner_token = encode(gen_random_bytes(12), 'hex')
 where owner_token is null;

alter table public.maps alter column owner_token set not null;

create unique index if not exists maps_owner_token_uniq on public.maps (owner_token);
