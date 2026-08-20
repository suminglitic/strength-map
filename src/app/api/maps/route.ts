import { customAlphabet } from "nanoid";
import { db } from "@/lib/db";
import { hashIp } from "@/lib/ip";
import { mapQuotaExceeded } from "@/lib/rateLimit";
import { checkConsent, checkNickname, checkPicks } from "@/lib/validate";

/* 헷갈리는 글자(0/O/1/l/I)를 뺀 알파벳 — 링크를 손으로 옮겨 적는 경우를 고려 */
const newSlug = customAlphabet("23456789abcdefghijkmnpqrstuvwxyz", 8);

const bad = (reason: string, status = 400) =>
  Response.json({ error: reason }, { status });

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return bad("요청을 읽을 수 없어요");
  }
  const b = body as Record<string, unknown>;

  const nick = checkNickname(b.nickname);
  if (!nick.ok) return bad(nick.reason);
  const picks = checkPicks(b.picks);
  if (!picks.ok) return bad(picks.reason);
  const consent = checkConsent(b.consent);
  if (!consent.ok) return bad(consent.reason);

  const ipHash = hashIp(request);
  if (await mapQuotaExceeded(ipHash)) {
    return bad("잠시 후에 다시 시도해주세요", 429);
  }

  /* slug 충돌은 사실상 나지 않지만(32^8), unique 제약에 걸리면 조용히 다시 뽑는다 */
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = newSlug();
    const { error } = await db()
      .from("maps")
      .insert({
        slug,
        creator_nickname: nick.value,
        self_word_ids: picks.value,
        ip_hash: ipHash,
      });
    if (!error) return Response.json({ slug }, { status: 201 });
    if (error.code !== "23505") {
      console.error("map insert failed", error);
      return bad("지도를 만들지 못했어요. 고른 단어는 그대로 남아 있으니 다시 시도해주세요", 500);
    }
  }
  return bad("지도를 만들지 못했어요. 다시 시도해주세요", 500);
}
