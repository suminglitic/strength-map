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
    /* (map_id, ip_hash) unique — 같은 기기에서 두 번 답한 경우.
       브라우저 저장값으로 1차 차단하지만 그건 지우면 그만이라 서버에서도 막는다.
       완전 차단은 불가능하다는 전제(다른 기기·다른 회선)로 설계돼 있다 */
    if (error.code === "23505") return bad("이미 참여했어요", 409);
    console.error("response insert failed", error);
    return bad("제출하지 못했어요. 고른 단어는 그대로 남아 있으니 다시 시도해주세요", 500);
  }

  return Response.json({ ok: true }, { status: 201 });
}
