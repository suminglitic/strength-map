/**
 * Johari Window 대응 표식 — 자기선택과 친구선택을 겹쳐 세 영역으로 가른다.
 * PRD 3.4 "표식 규칙" 표를 그대로 구현한 것이다.
 *
 * 주의: 이 분류는 **지도의 시각 요소가 아니다.** 지도는 세 표식을 색으로 구분하지
 * 않고(그러면 "어떤 영역이 강한가"라는 지도의 질문이 흐려진다), 구분은 지도 아래
 * 범례가 라벨 텍스트로 전달한다.
 */
import { WORDS, type Word } from "./words";

export type Mark = "agree" | "blind" | "mine";

/** 단어 id → 그 단어를 고른 친구 수 */
export type Votes = Record<string, number>;

/**
 * 응답 목록을 단어별 득표수로 접는다. 개별 응답이 아니라 이 집계만 클라이언트에 나간다.
 *
 * 일반 객체로 만든다(Object.create(null) 아님) — 서버 컴포넌트에서 클라이언트 컴포넌트로
 * 넘길 때 React가 null 프로토타입 객체를 직렬화하지 못한다. 프로토타입 오염은
 * 단어 id를 `isWordId`로 검증해 막는다(뱅크에 있는 96개만 통과한다).
 */
export function tallyVotes(responses: { picks: string[] }[]): Votes {
  const v: Votes = {};
  for (const r of responses) {
    for (const id of r.picks) v[id] = (v[id] ?? 0) + 1;
  }
  return v;
}

/**
 * - `agree` 합의: 나도 골랐고 친구도 골랐다 (Open)
 * - `blind` 발견: 나는 안 골랐는데 친구가 골랐다 (Blind)
 * - `mine`  나만 아는 나: 나만 골랐고 친구 득표는 0 (Hidden)
 * - `null`  아무도 안 고름 → 지도에 나타나지 않는다 (Unknown)
 */
export function markOf(w: Word, votes: Votes, selfIds: ReadonlySet<string>): Mark | null {
  const v = votes[w.id] ?? 0;
  const mine = selfIds.has(w.id);
  if (v > 0 && mine) return "agree";
  if (v > 0) return "blind";
  if (mine) return "mine";
  return null;
}

/** 표식별 단어 목록 — 득표 내림차순. 범례가 이 결과를 영역별로 다시 묶는다 */
export function groupByMark(votes: Votes, selfIds: ReadonlySet<string>): Record<Mark, Word[]> {
  const out: Record<Mark, Word[]> = { agree: [], blind: [], mine: [] };
  for (const w of WORDS) {
    const mk = markOf(w, votes, selfIds);
    if (mk) out[mk].push(w);
  }
  for (const k of Object.keys(out) as Mark[]) {
    out[k].sort((a, b) => (votes[b.id] ?? 0) - (votes[a.id] ?? 0));
  }
  return out;
}

/**
 * 범례에서 단어를 접는 기준 — "3명 중 1명"보다 적게 고른 단어는 접어둔다.
 * 참여자가 늘면 목록이 수십 개로 불어나 벽처럼 읽히기 때문이다.
 * 2명 이하일 땐 접을 게 없으므로 1.
 */
export const voteFloor = (n: number): number => (n <= 2 ? 1 : Math.max(2, Math.ceil(n / 3)));

/** 전체 최다 득표 단어 — 결과 화면 상단의 "대표 키워드" 칩 */
export function topWords(votes: Votes, count = 3): { word: Word; v: number }[] {
  return WORDS.map((word) => ({ word, v: votes[word.id] ?? 0 }))
    .filter((x) => x.v > 0)
    .sort((a, b) => b.v - a.v)
    .slice(0, count);
}
