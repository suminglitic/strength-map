import "server-only";
import { db } from "./db";

/**
 * rate limit을 Postgres로 처리한다. Upstash 같은 서비스를 새로 붙이지 않는 이유는
 * 계정과 환경변수가 하나 더 늘 뿐, 이 규모(지도당 응답 수십 건)에서 얻는 게 없기 때문이다.
 * ip_hash가 없으면(= IP_HASH_SALT 미설정, 로컬 개발) 제한하지 않는다.
 */
async function countSince(
  table: "maps" | "responses",
  ipHash: string,
  minutes: number
): Promise<number> {
  const since = new Date(Date.now() - minutes * 60_000).toISOString();
  const { count, error } = await db()
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gte("created_at", since);
  if (error) throw new Error(`rate limit 조회 실패: ${error.message}`);
  return count ?? 0;
}

/** 지도 생성: 한 시간에 5개까지 */
export async function mapQuotaExceeded(ipHash: string | null): Promise<boolean> {
  if (!ipHash) return false;
  return (await countSince("maps", ipHash, 60)) >= 5;
}

/**
 * 응답 제출: 10분에 25건까지.
 *
 * 넉넉하게 잡은 이유가 있다. 한 IP 뒤에는 여러 사람이 있다 — 같은 집·카페 와이파이,
 * 그리고 통신사 CGNAT(한국 이동통신은 이걸 널리 써서 서로 모르는 사람끼리도 공인 IP를
 * 공유한다). 촘촘하게 잡으면 남용을 막기 전에 **진짜 친구들이 먼저 막힌다.**
 *
 * 중복 응답 차단은 브라우저(localStorage)가 맡는다. 여기서 막는 건 남용뿐이다.
 * 한 사람이 남의 지도에 여러 번 답해서 얻는 게 거의 없다는 점(단어가 전부 긍정 표현이라
 * 상처를 줄 방법이 없다)도 관대하게 잡는 근거다.
 */
export async function responseQuotaExceeded(ipHash: string | null): Promise<boolean> {
  if (!ipHash) return false;
  return (await countSince("responses", ipHash, 10)) >= 25;
}
