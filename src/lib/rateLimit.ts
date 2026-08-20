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

/** 응답 제출: 10분에 8건까지. 친구들이 모여서 같은 와이파이로 답하는 경우를 고려한 값 */
export async function responseQuotaExceeded(ipHash: string | null): Promise<boolean> {
  if (!ipHash) return false;
  return (await countSince("responses", ipHash, 10)) >= 8;
}
