import { db } from "@/lib/db";

/**
 * Supabase 무료 프로젝트는 7일간 요청이 없으면 정지되고 대시보드에서 **수동 복구**해야 한다.
 * 링크가 몇 주 뒤에 클릭됐을 때 죽어 있으면 안 되므로 하루 한 번 가볍게 두드린다.
 * (Vercel Hobby 플랜의 cron은 하루 1회까지라 그 한도에 맞춰 잡았다 — vercel.json 참조)
 */
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { error } = await db().from("maps").select("id", { count: "exact", head: true }).limit(1);
    if (error) throw new Error(error.message);
    return Response.json({ ok: true, at: new Date().toISOString() });
  } catch (e) {
    console.error("keepalive failed", e);
    return Response.json({ ok: false }, { status: 500 });
  }
}
