/**
 * 유형 도출 — PRD 3.5.
 * 지도만으론 "결국 나는 어떤 사람인가"가 없어서, 카테고리별 유형 집계로 요약을 만든다.
 */
import { CATS, catWords, type Archetype } from "./words";
import type { Votes } from "./marks";

export type ArchTally = { ai: number; name: string; mod: string; desc: string; v: number };
export type CatTally = {
  ci: number;
  name: string;
  num: string;
  about: string;
  arch: ArchTally[];
  /** 이 카테고리에서 나온 총 득표 수 */
  total: number;
  winner: ArchTally;
  /** 대표 유형이 카테고리 안에서 차지한 비율 */
  share: number;
};

export function categoryTallies(votes: Votes): CatTally[] {
  return CATS.map((cat, ci) => {
    const arch: ArchTally[] = cat.archetypes.map((a: Archetype, ai: number) => {
      const v = catWords(ci)
        .filter((w) => w.ai === ai)
        .reduce((s, w) => s + (votes[w.id] ?? 0), 0);
      return { ai, name: a.name, mod: a.mod, desc: a.desc, v };
    });
    const total = arch.reduce((s, a) => s + a.v, 0);
    const winner = arch.reduce((best, a) => (a.v > best.v ? a : best), arch[0]);
    /* 절대 득표수가 아니라 카테고리 내 비율로 비교한다 —
       유형이 4개뿐인 ⑤(분위기)가 5개인 나머지보다 구조적으로 표를 크게 받아
       매번 1·2순위를 독식하던 편향을 없앤 부분. 절대값으로 되돌리면 재발한다. */
    const share = total ? winner.v / total : 0;
    return { ci, name: cat.name, num: cat.num, about: cat.about, arch, total, winner, share };
  });
}

/**
 * 두 유형의 한 줄 설명을 한 문장으로 잇는다.
 * "…정리하는 편이에요" → 앞절은 "…정리하는 편이면서", 뒷절은 "…하는 게 강점이에요".
 * 쉼표 뒤에서 줄을 바꿔 한 줄에 한 유형씩 읽히게 한다 (`white-space: pre-line` 필요).
 */
export function joinDesc(first: string, second: string): string {
  const head = first.endsWith("편이에요") ? first.slice(0, -2) + "면서" : first;
  const tail = second.endsWith(" 편이에요") ? second.slice(0, -5) + " 게 강점이에요" : second;
  return head + ",\n" + tail;
}

export type TypeResult = { name: string; sub: string; top: CatTally; second: CatTally };

/** 유형명 = "2순위 유형의 수식어 + 1순위 유형의 이름" (예: "차분한 관리자") */
export function deriveType(tallies: CatTally[]): TypeResult {
  const sorted = tallies.slice().sort((a, b) => b.share - a.share);
  const [top, second] = sorted;
  return {
    name: `${second.winner.mod} ${top.winner.name}`,
    sub: joinDesc(top.winner.desc, second.winner.desc),
    top,
    second,
  };
}
