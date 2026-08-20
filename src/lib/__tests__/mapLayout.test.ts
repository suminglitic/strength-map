import { describe, it, expect } from "vitest";
import { layoutMap, angleOf, CX, CY, R_MIN, R_MAX, S_CEIL, VIEWBOX } from "../mapLayout";
import { tallyVotes, voteFloor } from "../marks";
import { WORDS, CATS, catWords } from "../words";
import { makeResponses, SELF_IDS } from "./fixtures";

const layoutFor = (n: number) => {
  const responses = makeResponses(n);
  return {
    votes: tallyVotes(responses),
    layout: layoutMap({ votes: tallyVotes(responses), selfIds: SELF_IDS, n }),
  };
};

const dist = (p: { x: number; y: number }) => Math.hypot(p.x - CX, p.y - CY);

describe("layoutMap — 응답자 수에 따른 수렴", () => {
  for (const n of [0, 1, 5, 10, 15]) {
    it(`n=${n} 에서 좌표가 전부 유한하고 뷰박스를 크게 벗어나지 않는다`, () => {
      const { layout } = layoutFor(n);
      for (const p of [...layout.dots, ...layout.labels]) {
        expect(Number.isFinite(p.x)).toBe(true);
        expect(Number.isFinite(p.y)).toBe(true);
        expect(dist(p)).toBeLessThan(260);
      }
    });
  }

  it("n=0 이면 자기선택 단어만 나오고, 그중 일부는 이름을 얻는다", () => {
    const layout = layoutMap({ votes: {}, selfIds: SELF_IDS, n: 0 });
    /* 아직 아무도 안 들어왔어도 내 단어는 이름으로 보여준다 —
       화면 문구가 "내가 고른 단어만 흐릿하게 보여요"라고 말하기 때문 */
    expect(layout.labels.length).toBeGreaterThan(0);
    expect(layout.dots.length + layout.labels.length).toBe(SELF_IDS.size);
    for (const p of [...layout.dots, ...layout.labels]) {
      expect(dist(p)).toBeGreaterThan(R_MAX - 40); // 전부 바깥 띠에
    }
  });

  it("참여자가 1~2명이어도 단어가 이름으로 보인다", () => {
    /* 득표 2를 고정으로 요구하면 n=1 에서는 모든 단어가 1표라 전부 점이 된다 */
    for (const n of [1, 2]) {
      const { layout } = layoutFor(n);
      expect(layout.labels.length, `n=${n}`).toBeGreaterThan(0);
    }
  });

  /**
   * 프로토타입에서 실제로 났던 회귀.
   * 상한을 "지도 내 최고 점수"로 정규화하면 n=1일 때 첫 응답자의 선택이 곧 최고점이 되어
   * 전부 중심에 붙는다 — "아직 확정된 게 없다"를 표현해야 하는데 정반대가 된다.
   */
  it("n=1 이면 친구가 고른 단어가 중심에 붙지 않는다", () => {
    const { layout } = layoutFor(1);
    const voted = layout.dots.filter((d) => dist(d) < R_MAX + 3);
    expect(voted.length).toBeGreaterThan(0);
    // s = 1/3 = 0.33, sd = 0.39 → r ≈ 133. 중간보다 바깥이어야 한다
    for (const d of voted) expect(dist(d)).toBeGreaterThan((R_MIN + R_MAX) / 2);
  });

  /**
   * "쌓일수록 또렷해진다"의 실제 의미 — **같은 비율로 반복 선택될 때** 중심으로 당겨진다.
   * (픽스처의 최다 득표 단어를 n별로 비교하면 안 된다. 사람이 늘수록 만장일치가 드물어져
   *  알고리즘이 아니라 표본이 흔들린다 — 실제로 그렇게 짰다가 한 번 헛짚었다.)
   */
  it("전원이 고른 단어는 참여자가 늘수록 중심에 가까워진다", () => {
    const id = WORDS[0].id;
    const radii = [1, 5, 10, 15].map((n) => {
      const layout = layoutMap({ votes: { [id]: n }, selfIds: new Set([id]), n });
      return dist([...layout.dots, ...layout.labels].find((p) => p.id === id)!);
    });
    for (let i = 1; i < radii.length; i++) {
      expect(radii[i]).toBeLessThanOrEqual(radii[i - 1]);
    }
    expect(radii[0]).toBeGreaterThan(120); // n=1이면 아직 확정된 게 아니다
    expect(radii[3]).toBeCloseTo(R_MIN, 1); // n=15 만장일치면 중심
  });

  it("반대로, 한 명만 고른 단어는 참여자가 늘수록 바깥으로 밀린다", () => {
    const id = WORDS[0].id;
    const radii = [1, 5, 10, 15].map((n) => {
      const layout = layoutMap({ votes: { [id]: 1 }, selfIds: new Set([id]), n });
      return dist([...layout.dots, ...layout.labels].find((p) => p.id === id)!);
    });
    for (let i = 1; i < radii.length; i++) {
      expect(radii[i]).toBeGreaterThan(radii[i - 1]);
    }
  });

  it("반경은 S_CEIL 고정 상한을 따른다 (최고점 정규화가 아님)", () => {
    // 모두가 고른 단어 하나. n=15면 s=15/17=0.88 > S_CEIL → sd=1 → 정확히 R_MIN
    const id = WORDS[0].id;
    const votes = { [id]: 15 };
    const layout = layoutMap({ votes, selfIds: new Set([id]), n: 15 });
    const p = [...layout.dots, ...layout.labels].find((x) => x.id === id)!;
    expect(dist(p)).toBeCloseTo(R_MIN, 1);
    expect(S_CEIL).toBe(0.85);
  });
});

describe("layoutMap — 밀도 관리", () => {
  it("라벨은 카테고리당 최대 2개, 즉 전체 10개를 넘지 않는다", () => {
    for (const n of [1, 5, 10, 15]) {
      const { layout } = layoutFor(n);
      expect(layout.labels.length).toBeLessThanOrEqual(10);
      const perCat = new Map<number, number>();
      for (const l of layout.labels) {
        const ci = WORDS.find((w) => w.id === l.id)!.ci;
        perCat.set(ci, (perCat.get(ci) ?? 0) + 1);
      }
      for (const c of perCat.values()) expect(c).toBeLessThanOrEqual(2);
    }
  });

  it("라벨끼리 겹치지 않는다", () => {
    const { layout } = layoutFor(15);
    const boxes = layout.labels.map((l) => ({
      x1: l.x - (l.text.length * l.size * 1.05) / 2,
      x2: l.x + (l.text.length * l.size * 1.05) / 2,
      y1: l.y - (l.size * 1.4) / 2,
      y2: l.y + (l.size * 1.4) / 2,
    }));
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, b] = [boxes[i], boxes[j]];
        const hit = !(a.x2 < b.x1 || b.x2 < a.x1 || a.y2 < b.y1 || b.y2 < a.y1);
        expect(hit, `${layout.labels[i].text} ↔ ${layout.labels[j].text}`).toBe(false);
      }
    }
  });

  it("라벨이 지도 밖으로 나가지 않는다", () => {
    for (const n of [0, 1, 2, 5, 15]) {
      const layout = n === 0
        ? layoutMap({ votes: {}, selfIds: SELF_IDS, n: 0 })
        : layoutFor(n).layout;
      for (const l of layout.labels) {
        const w = (l.text.length * l.size * 1.05) / 2;
        const h = (l.size * 1.4) / 2;
        expect(l.x - w, `${l.text} 왼쪽 (n=${n})`).toBeGreaterThanOrEqual(0);
        expect(l.y - h, `${l.text} 위쪽 (n=${n})`).toBeGreaterThanOrEqual(0);
        expect(l.x + w, `${l.text} 오른쪽 (n=${n})`).toBeLessThanOrEqual(VIEWBOX);
        expect(l.y + h, `${l.text} 아래쪽 (n=${n})`).toBeLessThanOrEqual(VIEWBOX);
      }
    }
  });

  it("글로우로 강조되는 건 최다 득표 3개뿐", () => {
    const { layout } = layoutFor(15);
    expect(layout.labels.filter((l) => l.glow).length).toBeLessThanOrEqual(3);
  });

  it("배치가 결정적이다 — 같은 입력이면 같은 좌표", () => {
    const a = layoutFor(10).layout;
    const b = layoutFor(10).layout;
    expect(a).toEqual(b);
  });
});

describe("angleOf — 카테고리 섹터", () => {
  it("각 단어는 자기 카테고리의 72° 섹터 안에 머문다", () => {
    for (const w of WORDS) {
      const a = angleOf(w);
      const start = -90 + w.ci * 72;
      expect(a).toBeGreaterThanOrEqual(start + 6 - 0.001);
      expect(a).toBeLessThanOrEqual(start + 66 + 0.001);
    }
  });

  it("단어 개수가 달라도(20개 vs 16개) 섹터를 넘치지 않는다", () => {
    expect(catWords(0)).toHaveLength(20);
    expect(catWords(4)).toHaveLength(16);
    expect(CATS[4].archetypes).toHaveLength(4);
  });
});

describe("voteFloor — 범례 접기 기준", () => {
  it("2명 이하는 접지 않는다", () => {
    expect(voteFloor(0)).toBe(1);
    expect(voteFloor(1)).toBe(1);
    expect(voteFloor(2)).toBe(1);
  });
  it("3명 이상은 '3명 중 1명', 최소 2", () => {
    expect(voteFloor(3)).toBe(2);
    expect(voteFloor(6)).toBe(2);
    expect(voteFloor(9)).toBe(3);
    expect(voteFloor(15)).toBe(5);
  });
});
