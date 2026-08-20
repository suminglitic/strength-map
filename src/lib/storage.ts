/**
 * 브라우저에 남기는 것들. 로그인이 없어서 이게 유일한 "기억"이다.
 *
 * 서버로는 아무것도 보내지 않는다 — 여기 담기는 건 전부 그 사람 자신의 데이터다.
 */

/** 내가 만든 지도. ownerToken 이 있어야 결과를 다시 볼 수 있다 */
export const MINE_KEY = "strengthmap.mine";

export type MyMap = { slug: string; ownerToken: string; nickname: string };

/**
 * 내가 답해준 지도. **지도별로 키를 나눈다** —
 * 하나의 키를 돌려쓰면 다른 친구 지도에 답하는 순간 앞의 기록이 덮어써진다.
 */
export const answeredKey = (slug: string) => `strengthmap.answered.${slug}`;

/** 제출 완료 화면이 "내가 전해준 강점"을 보여주는 데 쓰는 값 */
export type Recap = { slug: string; picks: string[]; creator: string };

export function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 사파리 프라이빗 모드 등에서 막힐 수 있다 — 저장 못 해도 흐름은 이어져야 한다 */
  }
}
