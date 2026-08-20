import "server-only";
import { createHash } from "node:crypto";

/**
 * 원문 IP는 저장하지 않는다. 서버 salt를 섞어 해시한 값만 남긴다 —
 * 중복 응답 차단과 rate limit에만 쓰고, 되돌릴 수 없다.
 */
export function hashIp(req: Request): string | null {
  const salt = process.env.IP_HASH_SALT;
  if (!salt) return null;
  const fwd = req.headers.get("x-forwarded-for");
  const ip = fwd?.split(",")[0]?.trim() || req.headers.get("x-real-ip")?.trim();
  if (!ip) return null;
  return createHash("sha256").update(salt + "|" + ip).digest("hex").slice(0, 32);
}
