import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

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
  const { data, error } = await db().rpc("map_aggregate", { p_slug: slug });
  if (error) throw new Error(`집계 조회 실패: ${error.message}`);
  return (data as MapAggregate | null) ?? null;
}
