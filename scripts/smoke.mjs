/**
 * 실제 흐름 점검 — 지도 생성 → 여러 명 응답 → 누적 확인 → 뒷정리.
 *
 *   npm run dev        (다른 창에서)
 *   npm run smoke
 *
 * 실제로 DB에 쓰고, 끝나면 만든 지도를 지운다(responses 는 cascade 로 함께 삭제).
 * 배포 후에도 BASE 를 바꿔 돌릴 수 있다:  BASE=https://... npm run smoke
 */
import { createClient } from "@supabase/supabase-js";

const BASE = process.env.BASE ?? "http://localhost:3000";

let failed = 0;
const ok = (m) => console.log("  [32mOK[0m   " + m);
const fail = (m) => { console.log("  [31mFAIL[0m " + m); failed++; };
const check = (cond, m) => (cond ? ok(m) : fail(m));

/** 카테고리당 3~5개를 규칙에 맞게 고른다. ⑤(분위기)만 유형이 4개다 */
function picksFor(seed) {
  const out = [];
  for (let ci = 0; ci < 5; ci++) {
    const archCount = ci === 4 ? 4 : 5;
    const n = 3 + ((seed + ci) % 3); // 3~5개
    for (let i = 0; i < n; i++) {
      const ai = (seed * 3 + i * 2 + ci) % archCount;
      const wi = (seed + i) % 4;
      const id = `w${ci}${ai}${wi}`;
      if (out.includes(id)) {
        // 겹치면 같은 유형의 다른 단어로
        const alt = `w${ci}${ai}${(wi + 1) % 4}`;
        out.push(out.includes(alt) ? `w${ci}${(ai + 1) % archCount}${wi}` : alt);
      } else out.push(id);
    }
  }
  return [...new Set(out)];
}

const post = (path, body, ip) =>
  fetch(BASE + path, {
    method: "POST",
    headers: { "content-type": "application/json", ...(ip ? { "x-forwarded-for": ip } : {}) },
    body: JSON.stringify(body),
  });

console.log(`\n대상: ${BASE}`);

console.log("\n── 1. 지도 생성 ──");
const created = await post("/api/maps", {
  nickname: "스모크테스트",
  picks: picksFor(1),
  consent: true,
}, "203.0.113.1");
const createdBody = await created.json().catch(() => ({}));
check(created.status === 201, `POST /api/maps → ${created.status} ${createdBody.error ?? ""}`);
const slug = createdBody.slug;
const ownerToken = createdBody.ownerToken;
if (!slug || !ownerToken) { console.log("\nslug/ownerToken 을 못 받아 중단합니다.\n"); process.exit(1); }
ok(`공유용 slug: ${slug}`);
ok(`주인용 token: ${ownerToken.slice(0, 4)}… (${ownerToken.length}자)`);
check(ownerToken !== slug && !ownerToken.includes(slug), "주인용 토큰이 slug 로부터 유추되지 않는다");

console.log("\n── 2. 입력 검증 (서버가 막아야 하는 것들) ──");
const cases = [
  ["카테고리당 3개 미만", { nickname: "짧은선택", picks: ["w000", "w001"], consent: true }],
  ["없는 단어 id", { nickname: "가짜단어", picks: [...picksFor(2), "w999"], consent: true }],
  ["동의 안 함", { nickname: "미동의", picks: picksFor(2), consent: false }],
  ["금칙어 닉네임", { nickname: "시발", picks: picksFor(2), consent: true }],
  ["닉네임 13자", { nickname: "가".repeat(13), picks: picksFor(2), consent: true }],
];
for (const [label, body] of cases) {
  const r = await post(`/api/maps/${slug}/responses`, body, "203.0.113.99");
  const b = await r.json().catch(() => ({}));
  check(r.status === 400, `${label} → ${r.status} "${b.error ?? ""}"`);
}

/* 배포본에서는 x-forwarded-for 를 우리가 정할 수 없다 — Vercel 이 실제 클라이언트 IP 를
   넣는다. 그래서 아래 4명은 실제로 **같은 IP** 에서 들어온다.
   그게 오히려 중요한 검사가 된다: 같은 와이파이·같은 통신사 CGNAT 뒤에 있는 친구들이
   전부 답할 수 있어야 한다. 예전엔 (map_id, ip_hash) 유니크 제약 때문에 2번째부터
   409 로 막혔고, 로컬에서는 재현되지 않아 실서버에서야 발견했다. */
console.log("\n── 3. 친구 4명 응답 (같은 IP 뒤에 있어도 전부 통과해야 한다) ──");
const friends = ["민지", "현우", "소연", "지훈"];
for (let i = 0; i < friends.length; i++) {
  const r = await post(`/api/maps/${slug}/responses`,
    { nickname: friends[i], picks: picksFor(i + 2), consent: true },
    `203.0.113.${10 + i}`);
  const b = await r.json().catch(() => ({}));
  check(r.status === 201, `${friends[i]} 제출 → ${r.status} ${b.error ?? ""}`);
}

/* 중복 응답 차단은 이제 **브라우저(localStorage)** 가 맡는다. 서버는 IP 로 막지 않는다 —
   막으면 같은 회선을 쓰는 진짜 친구들이 함께 막히기 때문이다(0003 참조).
   브라우저 쪽 동작은 fetch 로 확인할 수 없어, 여기서는 "막히지 않는다"만 확인한다. */
console.log("\n── 4. 서버는 같은 IP 를 막지 않는다 ──");
const again = await post(`/api/maps/${slug}/responses`,
  { nickname: "민지친구", picks: picksFor(7), consent: true }, "203.0.113.10");
const againBody = await again.json().catch(() => ({}));
check(again.status === 201, `같은 IP 의 다른 사람 → ${again.status} "${againBody.error ?? ""}"`);

console.log("\n── 5. 없는 지도 ──");
const nf = await post("/api/maps/__nope__/responses",
  { nickname: "아무개", picks: picksFor(1), consent: true }, "203.0.113.50");
check(nf.status === 404, `없는 slug 에 제출 → ${nf.status}`);

/* React 는 SSR 에서 인접한 텍스트 노드 사이에 <!-- --> 를 끼워 넣는다
   ("공주<!-- -->님의 강점 지도") — 문자열로 찾으려면 먼저 걷어내야 한다 */
const clean = (s) => s.replaceAll("<!-- -->", "");
const getHtml = async (path) => clean(await fetch(BASE + path).then((r) => r.text()));

console.log("\n── 6. 크리에이터 결과 화면 (/r/<token>) ──");
const owner = await getHtml(`/r/${ownerToken}`);
check(owner.includes("5명 참여"), "참여자 수 5명이 표시된다");
check(owner.includes("스모크테스트님의 강점 지도"), "크리에이터 닉네임이 표시된다");
check(owner.includes("참여한 친구들"), "n>=3 이라 참여자 목록이 보인다");
for (const f of friends) check(owner.includes(f), `참여자 "${f}" 가 목록에 있다`);
check(!owner.includes("친구를 기다리는 중"), "빈 상태 문구가 사라졌다");
const labels = (owner.match(/<text/g) ?? []).length;
check(labels > 6, `지도에 단어 라벨이 그려졌다 (text 요소 ${labels}개)`);
check(owner.includes(`/m/${slug}`), "공유용 주소를 알려준다");

console.log("\n── 7. 친구는 지도에 닿을 수 없다 ──");
const shared = await getHtml(`/m/${slug}`);
check(shared.includes("이름부터 정해주세요"), "공유 링크는 응답 화면이다 (결과 아님)");
check(shared.includes("스모크테스트"), "누구에게 답하는지는 알려준다");
check(!shared.includes("참여한 친구들"), "참여자 목록이 새지 않는다");
check(!shared.includes("영역별 유형 분포"), "유형 분포가 새지 않는다");
check(!shared.includes(ownerToken), "주인용 토큰이 공유 화면 어디에도 없다");
for (const f of friends) check(!shared.includes(f), `다른 참여자 "${f}" 이름이 새지 않는다`);

const done = await getHtml(`/m/${slug}/done`);
check(!done.includes(ownerToken), "제출 완료 화면에도 주인용 토큰이 없다");
check(!done.includes("/r/"), "제출 완료 화면에 결과 링크가 없다");

const guessed = await fetch(`${BASE}/r/${slug}`);
check(guessed.status === 404, `slug 를 토큰 자리에 넣어보면 → ${guessed.status}`);
const wrong = await fetch(`${BASE}/r/aaaaaaaaaaaaaaaaaaaa`);
check(wrong.status === 404, `틀린 토큰 → ${wrong.status}`);

console.log("\n── 8. 뒷정리 ──");
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
const { error: delErr } = await db.from("maps").delete().eq("slug", slug);
check(!delErr, `테스트 지도 삭제 ${delErr ? delErr.message : "완료"}`);
/* 이 지도에 달렸던 응답이 cascade 로 함께 지워졌는지만 본다.
   전체 건수를 보면 사용자가 직접 만든 지도의 응답까지 세어져 오해를 부른다 */
const { count: orphan } = await db
  .from("responses")
  .select("id", { count: "exact", head: true })
  .eq("responder_nickname", "민지");
check(orphan === 0, `테스트 응답이 cascade 로 함께 지워졌다 (남은 것 ${orphan}건)`);

console.log(
  failed === 0
    ? "\n[32m전부 통과 — 실제로 여러 명이 한 지도에 쌓입니다.[0m\n"
    : `\n[31m${failed}건 실패[0m\n`
);
process.exit(failed === 0 ? 0 : 1);
