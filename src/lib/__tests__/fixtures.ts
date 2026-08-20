/**
 * 테스트용 가짜 응답 생성기.
 * 프로토타입의 시드 친구 15명과 같은 방식 — 특정 유형에 가중치를 주되 난수 폭을 넓게 둬서
 * 나머지 유형이 0표로 죽지 않게 한다. 시드 고정이라 결과가 매번 같다.
 */
import { catWords } from "../words";

const mulberry = (seed: number) => () => {
  let a = seed;
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  seed = a;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** "차분하고 다정하며 믿음직한" 인물로 수렴시키는 유형 가중치 */
const LEAN: Record<number, number>[] = [
  { 2: 1.9, 4: 1.6 },
  { 0: 1.85, 4: 1.6 },
  { 1: 1.8, 4: 1.55 },
  { 1: 1.75, 3: 1.5 },
  { 1: 1.9, 3: 1.5 },
];

export function makeResponses(count: number, seed = 20260817): { picks: string[] }[] {
  const rnd = mulberry(seed);
  const out: { picks: string[] }[] = [];
  for (let f = 0; f < count; f++) {
    const picks: string[] = [];
    for (let ci = 0; ci < 5; ci++) {
      const pool = catWords(ci).map((w) => ({
        w,
        weight: (LEAN[ci][w.ai] ?? 1) * (0.25 + rnd() * 1.9),
      }));
      const k = 3 + Math.floor(rnd() * 3);
      pool.sort((a, b) => b.weight - a.weight);
      pool.slice(0, k).forEach((p) => picks.push(p.w.id));
    }
    out.push({ picks });
  }
  return out;
}

/** 크리에이터 자기선택 — 카테고리마다 앞에서 4개씩 */
export const SELF_IDS = new Set(
  [0, 1, 2, 3, 4].flatMap((ci) => catWords(ci).slice(0, 4).map((w) => w.id))
);
