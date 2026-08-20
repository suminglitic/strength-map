import { db } from "@/lib/db";
import { hashIp } from "@/lib/ip";
import { responseQuotaExceeded } from "@/lib/rateLimit";
import { checkConsent, checkNickname, checkPicks } from "@/lib/validate";

const bad = (reason: string, status = 400) =>
  Response.json({ error: reason }, { status });

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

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

  const { data: map, error: findErr } = await db()
    .from("maps")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (findErr) {
    console.error("map lookup failed", findErr);
    return bad("잠시 후 다시 시도해주세요", 500);
  }
  if (!map) return bad("지도를 찾을 수 없어요", 404);

  const ipHash = hashIp(request);
  if (await responseQuotaExceeded(ipHash)) {
    return bad("잠시 후에 다시 시도해주세요", 429);
  }

  const { error } = await db().from("responses").insert({
    map_id: map.id,
    responder_nickname: nick.value,
    word_ids: picks.value,
    ip_hash: ipHash,
  });

  if (error) {
    /* 중복 응답은 여기서 막지 않는다. 예전엔 (map_id, ip_hash) 유니크 제약으로 막았는데,
       그건 "같은 기기"가 아니라 "같은 IP"를 막는 것이라 같은 와이파이를 쓰는 친구들과
       통신사 CGNAT 사용자들이 통째로 차단됐다(실제 배포본에서 확인). 0003 에서 제거했다.
       1차 차단은 브라우저(localStorage)가, 남용 차단은 위의 rate limit 이 맡는다. */
    console.error("response insert failed", error);
    return bad("제출하지 못했어요. 고른 단어는 그대로 남아 있으니 다시 시도해주세요", 500);
  }

  return Response.json({ ok: true }, { status: 201 });
}
