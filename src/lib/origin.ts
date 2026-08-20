import "server-only";
import { headers } from "next/headers";

/**
 * 공유 링크에 쓸 주소.
 *
 * 요청 헤더의 호스트를 그대로 쓰면 위험하다. Vercel 은 배포마다
 * `strength-21w975nmo-suming.vercel.app` 같은 **배포 전용 주소**를 따로 만드는데,
 * 크리에이터가 하필 그 주소로 지도를 만들면 거기서 복사한 공유 링크에
 * 그 호스트가 박힌다. 다음 배포가 나가는 순간 친구들이 받은 링크가 죽는다.
 *
 * 그래서 `SITE_URL` 이 있으면 그걸 정본으로 삼는다. 없으면(로컬 개발 등)
 * 요청 헤더로 되돌아간다.
 */
export async function siteOrigin(): Promise<string> {
  const pinned = process.env.SITE_URL?.trim();
  if (pinned) return pinned.replace(/\/+$/, "");

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
