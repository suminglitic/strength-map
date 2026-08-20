/**
 * 반익명 규칙 — PRD가 "타협 불가"로 못박은 안전설계의 마지막 관문.
 *
 * 서버 전용 모듈(db.ts)이 아니라 여기 둔 이유가 둘이다:
 *   - 단위 테스트로 고정할 수 있다
 *   - 나중에 붙일 다른 경로(OG 이미지 등)도 같은 함수를 지나가게 된다
 * 규칙이 SQL 한 곳에만 있었을 때 개발용 픽스처가 조용히 우회하는 걸 실제로 확인했다.
 */

/**
 * 참여자 이름을 공개하기 시작하는 최소 인원.
 * 1명이면 "이름 하나 + 그 사람이 고른 단어 전체"라 익명이 아니고,
 * 2명이어도 두 사람의 선택을 상당히 좁힐 수 있다.
 */
export const MIN_PARTICIPANTS_SHOWN = 3;

export function applyPrivacyRules<T extends { n: number; participants: string[] }>(
  agg: T | null
): T | null {
  if (!agg) return null;
  if (agg.n < MIN_PARTICIPANTS_SHOWN) return { ...agg, participants: [] };
  return agg;
}
