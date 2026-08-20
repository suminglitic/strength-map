/**
 * Supabase 연결 점검. `npm run check:db`
 *
 * 키 값은 **절대 출력하지 않는다** — 종류와 길이만 보고한다.
 * 배포 후 "지도가 안 열려요" 같은 상황에서 제일 먼저 돌려볼 것.
 */
import { createClient } from "@supabase/supabase-js";

const ok = (m) => console.log("  [32mOK[0m   " + m);
const bad = (m) => console.log("  [31mFAIL[0m " + m);
const info = (m) => console.log("       " + m);

let failed = 0;
const fail = (m) => { bad(m); failed++; };

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const salt = process.env.IP_HASH_SALT;

console.log("\n── 1. 환경변수 ──");
if (!url) fail("SUPABASE_URL 이 비어 있습니다");
if (!key) fail("SUPABASE_SERVICE_ROLE_KEY 가 비어 있습니다");
if (failed) { console.log("\n.env.local 을 확인하세요.\n"); process.exit(1); }

console.log("\n── 2. Project URL 형식 ──");
let ref = null;
try {
  const u = new URL(url);
  if (u.protocol !== "https:") fail(`https 여야 합니다 (지금: ${u.protocol})`);
  const m = u.hostname.match(/^([a-z0-9]{16,})\.supabase\.(co|in)$/);
  if (!m) {
    fail(`호스트 형식이 이상합니다: ${u.hostname}`);
    info("기대 형식: https://<프로젝트ref>.supabase.co");
    info("대시보드 주소 .../dashboard/project/<여기> 부분이 ref 입니다");
  } else {
    ref = m[1];
    ok(`https://${ref}.supabase.co`);
  }
  if (u.pathname !== "/" && u.pathname !== "") {
    fail(`뒤에 경로가 붙어 있습니다: "${u.pathname}" — 도메인까지만 넣어주세요`);
  }
} catch {
  fail(`URL 로 못 읽었습니다. 앞에 https:// 가 빠졌거나 따옴표가 섞였을 수 있습니다`);
}

console.log("\n── 3. 키 종류 ──");
let kind = "알 수 없음";
if (key.startsWith("sb_secret_")) { kind = "Secret (신형)"; ok("Secret key 입니다"); }
else if (key.startsWith("sb_publishable_")) {
  kind = "Publishable (신형)";
  fail("Publishable key 입니다 — 이걸로는 RLS 때문에 아무것도 못 읽습니다");
  info("Secret key 로 바꿔주세요");
} else if (key.split(".").length === 3) {
  try {
    const p = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString());
    kind = `JWT (role=${p.role})`;
    if (p.role === "service_role") ok("service_role 키입니다 (구형 이름, 정상)");
    else { fail(`role 이 "${p.role}" 입니다 — service_role 이어야 합니다`); }
    if (ref && p.ref && p.ref !== ref) {
      fail(`키의 프로젝트(${p.ref})와 URL의 프로젝트(${ref})가 다릅니다`);
    }
  } catch { fail("JWT 를 해석하지 못했습니다"); }
} else {
  fail("형식을 알 수 없는 값입니다 (복사가 잘렸을 수 있습니다)");
}
info(`종류: ${kind} / 길이: ${key.length}자`);

if (!salt) info("IP_HASH_SALT 가 비어 있습니다 — 중복 차단과 rate limit 이 꺼집니다");
else ok(`IP_HASH_SALT 설정됨 (${salt.length}자)`);

console.log("\n── 4. 실제 연결 ──");
const db = createClient(url, key, { auth: { persistSession: false } });

const maps = await db.from("maps").select("id", { count: "exact", head: true });
if (maps.error) {
  fail(`maps 테이블 조회 실패: ${maps.error.message}`);
  if (/does not exist|schema cache/i.test(maps.error.message)) {
    info("→ 0001_init.sql 을 아직 실행하지 않으신 것 같습니다 (SQL Editor 에서 Run)");
  }
} else {
  ok(`maps 테이블 조회 성공 (현재 ${maps.count}개)`);
  info("RLS 가 정책 없이 켜져 있는데 읽혔다 = Secret 키가 맞습니다");
}

const res = await db.from("responses").select("id", { count: "exact", head: true });
if (res.error) fail(`responses 테이블 조회 실패: ${res.error.message}`);
else ok(`responses 테이블 조회 성공 (현재 ${res.count}개)`);

const rpc = await db.rpc("map_aggregate", { p_slug: "__no_such_slug__" });
if (rpc.error) {
  fail(`map_aggregate() 호출 실패: ${rpc.error.message}`);
  info("→ 집계 함수가 없습니다. 0001_init.sql 을 끝까지 실행했는지 확인하세요");
} else if (rpc.data !== null) {
  fail(`없는 slug 인데 null 이 아닌 값이 왔습니다: ${JSON.stringify(rpc.data).slice(0, 80)}`);
} else {
  ok("map_aggregate() 정상 (없는 지도는 null 반환)");
}

console.log(
  failed === 0
    ? "\n[32m전부 통과했습니다. 이제 실제 흐름을 검증할 수 있습니다.[0m\n"
    : `\n[31m${failed}건 실패 — 위 내용을 확인하세요.[0m\n`
);
process.exit(failed === 0 ? 0 : 1);
