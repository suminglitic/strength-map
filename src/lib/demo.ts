import { catWords } from "./words";
import { tallyVotes } from "./marks";
import type { MapAggregate } from "./db";

/**
 * 개발용 가짜 지도. `/m/demo` 로 열면 DB 없이 결과 화면을 볼 수 있다.
 *
 * **production 빌드에서는 호출되지 않는다** (db.ts 에서 NODE_ENV 로 막는다).
 * 로컬에서 Supabase 없이 지도·범례·분포 렌더를 확인하려고 둔 것이다.
 */
export const DEMO_SLUG = "demo";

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

const NICKS = ["민지","현우","소연","지훈","다은","우진","서연","도현","하은","준서","예린","시우","가은","태윤","나연"];

export function demoAggregate(n = 15): MapAggregate {
  const rnd = mulberry(20260817);
  const responses: { picks: string[] }[] = [];
  for (let f = 0; f < n; f++) {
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
    responses.push({ picks });
  }

  return {
    creatorNickname: "공주",
    selfWordIds: [0, 1, 2, 3, 4].flatMap((ci) => catWords(ci).slice(0, 4).map((w) => w.id)),
    createdAt: new Date().toISOString(),
    n,
    votes: tallyVotes(responses),
    participants: NICKS.slice(0, n),
  };
}
