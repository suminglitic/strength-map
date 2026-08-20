import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { DEMO_SLUG, demoAggregate } from "./demo";
import { applyPrivacyRules } from "./privacy";

/**
 * Supabase 접근은 **서버에서만** 일어난다. 브라우저는 Supabase를 직접 부르지 않는다.
 * 그래서 URL조차 NEXT_PUBLIC_ 으로 노출하지 않는다 — anon 키는 아예 쓰지 않는다.
 * DB의 RLS는 정책 없이 켜져 있어 service_role 외에는 어떤 접근도 통과하지 못한다.
 */
function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`환경변수 ${name} 가 없습니다. Vercel 프로젝트 설정을 확인하세요.`);
  return v;
}

let cached: ReturnType<typeof createClient<Database>> | null = null;

export function db() {
  if (!cached) {
    cached = createClient<Database>(required("SUPABASE_URL"), required("SUPABASE_SERVICE_ROLE_KEY"), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cached;
}

/** 결과 화면이 받는 모양. 개별 응답은 여기에 없다 — 있으면 안 된다 */
export type MapAggregate = {
  creatorNickname: string;
  selfWordIds: string[];
  createdAt: string;
  /** 응답자 수 (득표 합이 아니라 사람 수) */
  n: number;
  votes: Record<string, number>;
  /** 반익명 보장을 위해 n>=3 부터만 채워진다 */
  participants: string[];
};

export async function fetchAggregate(slug: string): Promise<MapAggregate | null> {
  /* 개발 전용 가짜 지도. production 빌드에서는 이 분기 자체가 죽는다 —
     Supabase 없이 결과 화면 렌더를 확인하려고 둔 것이다.
     `/m/demo?n=0` 처럼 응답자 수를 바꿔가며 빈 상태도 볼 수 있다. */
  if (process.env.NODE_ENV !== "production") {
    const [base, count] = slug.split("~");
    if (base === DEMO_SLUG)
      return applyPrivacyRules(demoAggregate(count === undefined ? 15 : Number(count) || 0));
  }

  const { data, error } = await db().rpc("map_aggregate", { p_slug: slug });
  if (error) throw new Error(`집계 조회 실패: ${error.message}`);
  return applyPrivacyRules((data as MapAggregate | null) ?? null);
}

/**
 * 결과 화면 진입 기록. 보존 정책 판단에만 쓰이므로 **실패해도 조용히 넘어간다** —
 * 이것 때문에 지도가 안 열리면 본말전도다.
 */
export async function touchMap(slug: string): Promise<void> {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  try {
    await db().rpc("touch_map", { p_slug: slug });
  } catch {
    /* 무시 */
  }
}

/**
 * 크리에이터 전용 조회. `/r/<token>` 이 쓴다.
 *
 * service_role 로 도는 서버 코드라 조회를 두 번 나눠도 무방하다 —
 * 토큰으로 slug 를 찾고, 기존 집계 함수를 그대로 재사용한다.
 * (SQL 함수를 하나 더 만들면 마이그레이션만 늘고 얻는 게 없다)
 */
export async function fetchAggregateByToken(
  token: string
): Promise<{ slug: string; agg: MapAggregate } | null> {
  /* 개발 전용. `/r/demo`, `/r/demo~1` 로 결과 화면을 DB 없이 볼 수 있다 */
  if (process.env.NODE_ENV !== "production" && token.split("~")[0] === DEMO_SLUG) {
    const agg = await fetchAggregate(token);
    return agg ? { slug: token, agg } : null;
  }

  const { data, error } = await db()
    .from("maps")
    .select("slug")
    .eq("owner_token", token)
    .maybeSingle();
  if (error) throw new Error(`지도 조회 실패: ${error.message}`);
  if (!data) return null;

  const agg = await fetchAggregate(data.slug);
  return agg ? { slug: data.slug, agg } : null;
}
