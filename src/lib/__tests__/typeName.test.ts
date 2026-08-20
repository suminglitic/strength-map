import { describe, it, expect } from "vitest";
import { categoryTallies, deriveType, joinDesc } from "../typeName";
import { tallyVotes, topWords, groupByMark } from "../marks";
import { CATS, catWords, WORDS } from "../words";
import { applyPrivacyRules } from "../privacy";
import { makeResponses, SELF_IDS } from "./fixtures";

describe("joinDesc — 부제 문장", () => {
  it("앞절은 '편이면서', 뒷절은 '게 강점이에요'로 끝나고 쉼표에서 줄이 바뀐다", () => {
    const out = joinDesc(
      "묵묵히 지키고 믿음직하게 유지하는 편이에요",
      "스스로를 다독이며 차분하게 마음을 가라앉히는 편이에요"
    );
    expect(out).toBe(
      "묵묵히 지키고 믿음직하게 유지하는 편이면서,\n스스로를 다독이며 차분하게 마음을 가라앉히는 게 강점이에요"
    );
  });

  /* 프로토타입 버그: "편이에요" 4글자를 전부 잘라 "정리하는 면서"가 됐다 */
  it("'편이'까지 잘라먹지 않는다", () => {
    expect(joinDesc("복잡한 걸 심플하게 정리하는 편이에요", "x")).toContain("정리하는 편이면서");
  });

  it("24개 유형 desc 전부가 어색한 문장을 만들지 않는다", () => {
    const all = CATS.flatMap((c) => c.archetypes);
    expect(all).toHaveLength(24);
    for (const a of all) {
      for (const b of all) {
        const s = joinDesc(a.desc, b.desc);
        expect(s).not.toContain("면서면서");
        expect(s.split("\n")).toHaveLength(2);
        expect(s.startsWith(" ")).toBe(false);
      }
    }
  });
});

describe("deriveType — 비율 기준 1·2순위", () => {
  it("유형 4개뿐인 ⑤(분위기)가 1·2순위를 독식하지 않는다", () => {
    /* 절대 득표수로 비교하면 선택지가 적은 ⑤가 구조적으로 유리해 매번 이겼다.
       여러 시드로 돌려 ⑤가 늘 상위 두 자리를 먹지는 않는지 본다 */
    let bothFromMood = 0;
    const runs = 30;
    for (let seed = 1; seed <= runs; seed++) {
      const votes = tallyVotes(makeResponses(8, seed * 7919));
      const t = deriveType(categoryTallies(votes));
      if (t.top.ci === 4 && t.second.ci === 4) bothFromMood++;
    }
    expect(bothFromMood).toBe(0); // 같은 카테고리가 1·2순위를 동시에 먹을 수 없다
  });

  it("share는 대표 유형 득표 ÷ 카테고리 총득표다", () => {
    const votes = tallyVotes(makeResponses(10));
    for (const t of categoryTallies(votes)) {
      expect(t.share).toBeCloseTo(t.total ? t.winner.v / t.total : 0, 10);
      expect(t.arch.reduce((s, a) => s + a.v, 0)).toBe(t.total);
    }
  });

  it("득표가 없으면 모든 share가 0이라 유형이 나와도 의미가 없다", () => {
    const t = categoryTallies({});
    expect(t.every((x) => x.share === 0 && x.total === 0)).toBe(true);
  });

  it("유형명은 '2순위 수식어 + 1순위 이름'", () => {
    const votes = tallyVotes(makeResponses(15));
    const t = deriveType(categoryTallies(votes));
    expect(t.name).toBe(`${t.second.winner.mod} ${t.top.winner.name}`);
    expect(t.top.share).toBeGreaterThanOrEqual(t.second.share);
  });
});

describe("marks — Johari 3구분", () => {
  it("세 그룹은 서로 겹치지 않고, 합계가 등장 단어 수와 같다", () => {
    const votes = tallyVotes(makeResponses(10));
    const g = groupByMark(votes, SELF_IDS);
    const ids = [...g.agree, ...g.blind, ...g.mine].map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
    const appearing = WORDS.filter((w) => (votes[w.id] ?? 0) > 0 || SELF_IDS.has(w.id));
    expect(ids.length).toBe(appearing.length);
  });

  it("'나만 아는 나'는 정의상 득표가 0이다", () => {
    const votes = tallyVotes(makeResponses(10));
    const g = groupByMark(votes, SELF_IDS);
    for (const w of g.mine) expect(votes[w.id] ?? 0).toBe(0);
    for (const w of g.agree) expect(SELF_IDS.has(w.id)).toBe(true);
    for (const w of g.blind) expect(SELF_IDS.has(w.id)).toBe(false);
  });

  it("대표 키워드 top3는 득표 내림차순", () => {
    const votes = tallyVotes(makeResponses(15));
    const top = topWords(votes);
    expect(top).toHaveLength(3);
    expect(top[0].v).toBeGreaterThanOrEqual(top[1].v);
    expect(top[1].v).toBeGreaterThanOrEqual(top[2].v);
  });
});

describe("words — 뱅크 무결성", () => {
  it("96개, id가 유일하고 위치와 일치한다", () => {
    expect(WORDS).toHaveLength(96);
    expect(new Set(WORDS.map((w) => w.id)).size).toBe(96);
    for (const w of WORDS) expect(w.id).toBe(`w${w.ci}${w.ai}${catWords(w.ci).filter((x) => x.ai === w.ai).indexOf(w)}`);
  });

  it("모든 단어가 해시태그로 시작하고 유형당 4개씩", () => {
    for (const w of WORDS) expect(w.label.startsWith("#")).toBe(true);
    for (const c of CATS) for (const a of c.archetypes) expect(a.words).toHaveLength(4);
  });

  it("중복 단어가 없다 — 유형 안에서 동의어를 나열하지 않기로 했다", () => {
    const labels = WORDS.map((w) => w.label);
    expect(new Set(labels).size).toBe(labels.length);
  });
});

describe("privacy — 참여자 목록 공개 하한", () => {
  it("3명 미만이면 참여자 이름을 내보내지 않는다", () => {
    for (const n of [0, 1, 2]) {
      const out = applyPrivacyRules({ n, participants: ["민지", "현우"] });
      expect(out!.participants).toEqual([]);
    }
  });

  it("3명부터 공개한다", () => {
    const names = ["민지", "현우", "소연"];
    expect(applyPrivacyRules({ n: 3, participants: names })!.participants).toEqual(names);
  });

  it("원본을 손대지 않는다", () => {
    const src = { n: 1, participants: ["민지"] };
    applyPrivacyRules(src);
    expect(src.participants).toEqual(["민지"]);
  });
});
