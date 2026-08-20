/**
 * Supabase 스키마의 최소 타입 선언.
 * `supabase gen types`로 생성한 게 아니라 손으로 좁게 쓴 것이다 —
 * 테이블 둘, 함수 둘뿐이라 생성기를 붙일 이유가 없고, 마이그레이션
 * (`supabase/migrations/0001_init.sql`)을 고치면 여기도 같이 고치면 된다.
 */
export type Json = string | number | boolean | null | { [k: string]: Json } | Json[];

type MapRow = {
  id: string;
  slug: string;
  creator_nickname: string;
  self_word_ids: Json;
  /** 크리에이터 전용 결과 주소(/r/<token>)의 열쇠. slug 로부터 유추할 수 없다 */
  owner_token: string;
  ip_hash: string | null;
  created_at: string;
  last_viewed_at: string | null;
};

type ResponseRow = {
  id: string;
  map_id: string;
  responder_nickname: string;
  word_ids: Json;
  ip_hash: string | null;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      maps: {
        Row: MapRow;
        Insert: Pick<MapRow, "slug" | "creator_nickname" | "self_word_ids" | "owner_token"> &
          Partial<Pick<MapRow, "ip_hash">>;
        Update: Partial<MapRow>;
        Relationships: [];
      };
      responses: {
        Row: ResponseRow;
        Insert: Pick<ResponseRow, "map_id" | "responder_nickname" | "word_ids"> &
          Partial<Pick<ResponseRow, "ip_hash">>;
        Update: Partial<ResponseRow>;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: {
      /** 개별 응답을 반환하지 않는다 — 집계와 닉네임 목록만 */
      map_aggregate: { Args: { p_slug: string }; Returns: Json };
      touch_map: { Args: { p_slug: string }; Returns: undefined };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
