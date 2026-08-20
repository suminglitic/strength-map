/**
 * 강점 지도 배치 — PRD 3.4.
 *
 * 프로토타입에서는 이 계산이 SVG 요소를 직접 만드는 `drawMap()` 안에 섞여 있었다.
 * 여기서는 **좌표만 반환하는 순수 함수**로 떼어냈다. 이유가 셋이다:
 *   (a) n=0,1,5,10,15 회귀를 단위 테스트로 잡을 수 있고,
 *   (b) React는 반환값을 그리기만 하면 되고,
 *   (c) OG 이미지가 같은 함수를 재사용해 카톡 미리보기에 실제 지도가 나온다.
 * 수식은 프로토타입에서 눈으로 검증한 값 그대로다 — 바꾸려면 테스트부터 고칠 것.
 */
import { CATS, catWords, WORDS, type Word } from "./words";
import { markOf, type Mark, type Votes } from "./marks";

export const CX = 200;
export const CY = 200;
export const R_MIN = 60;
export const R_MAX = 180;
export const VIEWBOX = 400;

/**
 * 베이지안 보정 점수 s = v/(n+2)의 상한.
 *
 * s의 이론적 최댓값은 n/(n+2)로 n과 함께 커진다(n=1→0.33, n=15→0.88).
 * 이걸 "지도 내 최고 점수"로 정규화하면 n=1일 때 첫 응답자의 선택이 곧 최고점이 되어
 * 전부 중심에 붙어버린다 — "아직 확정된 게 없다"를 표현해야 하는데 정반대로 동작한다.
 * 그래서 점근선 근처의 **고정값**으로 둔다. 적응형으로 되돌리면 그 회귀가 재발한다.
 */
export const S_CEIL = 0.85;

const COLOR = {
  /** 라벨로 승격되지 못한 단어의 별점 */
  dot: "#eae2cf",
  /** 전체 최다 득표 3개 */
  top: "#FDE047",
  normal: "#eae2cf",
  guide: "#4d4732",
  sector: "#999077",
  agree: "#F8FAFC",
  blind: "#FDE047",
  mine: "#d0c6ab",
} as const;

export type Dot = { id: string; x: number; y: number; r: number; opacity: number; fill: string };
export type Label = {
  id: string;
  text: string;
  x: number;
  y: number;
  size: number;
  fill: string;
  weight: 400 | 700;
  opacity: number;
  /** 최다 득표 3개에만 글로우를 준다 */
  glow: boolean;
};
export type Spoke = { x1: number; y1: number; x2: number; y2: number };
export type SectorLabel = { x: number; y: number; text: string; anchor: "start" | "middle" | "end" };
export type MapLayout = {
  rings: number[];
  spokes: Spoke[];
  sectors: SectorLabel[];
  dots: Dot[];
  labels: Label[];
};

type Box = { x1: number; x2: number; y1: number; y2: number };
const overlaps = (a: Box, b: Box) => !(a.x2 < b.x1 || b.x2 < a.x1 || a.y2 < b.y1 || b.y2 < a.y1);
/** 라벨 상자가 viewBox 안에 온전히 들어오는가 */
const inside = (b: Box) => b.x1 >= 0 && b.y1 >= 0 && b.x2 <= VIEWBOX && b.y2 <= VIEWBOX;
const rad = (deg: number) => (deg * Math.PI) / 180;
const round2 = (x: number) => Number(x.toFixed(2));

/**
 * 각 카테고리는 72° 섹터를 차지하고, 그 안에서 단어를 순서대로 균등 분산한다.
 * 카테고리마다 단어 개수가 달라도(①~④는 20개, ⑤는 16개) 섹터를 넘치지 않도록
 * 간격을 `60 / (개수-1)`로 정규화한다. 난수가 없으므로 새로고침해도 배치가 같다.
 */
export function angleOf(w: Word): number {
  const words = catWords(w.ci);
  const idx = words.findIndex((x) => x.id === w.id);
  const step = words.length > 1 ? 60 / (words.length - 1) : 0;
  return -90 + w.ci * 72 + 6 + idx * step;
}

export function layoutMap(input: {
  votes: Votes;
  selfIds: ReadonlySet<string>;
  /** 총 응답자 수. 득표수 합이 아니라 사람 수다 */
  n: number;
}): MapLayout {
  const { votes, selfIds, n } = input;

  const rings = [180, 120, 60];
  const spokes: Spoke[] = [];
  const sectors: SectorLabel[] = [];
  /* 카테고리 라벨 자리를 먼저 예약해, 단어 라벨이 그 위에 겹치지 않게 한다 */
  const placed: Box[] = [];

  for (let i = 0; i < 5; i++) {
    const edge = rad(-90 + i * 72);
    spokes.push({
      x1: round2(CX + 26 * Math.cos(edge)),
      y1: round2(CY + 26 * Math.sin(edge)),
      x2: round2(CX + 182 * Math.cos(edge)),
      y2: round2(CY + 182 * Math.sin(edge)),
    });

    const mid = rad(-90 + i * 72 + 36);
    const lx = CX + 194 * Math.cos(mid);
    const ly = CY + 194 * Math.sin(mid);
    const anchor: SectorLabel["anchor"] =
      Math.abs(Math.cos(mid)) < 0.3 ? "middle" : Math.cos(mid) > 0 ? "start" : "end";
    const text = CATS[i].name;
    sectors.push({ x: round2(lx), y: round2(ly), text, anchor });

    const lw = text.length * 11 * 0.95;
    const lh = 15;
    const x1 = anchor === "middle" ? lx - lw / 2 : anchor === "start" ? lx : lx - lw;
    placed.push({ x1, x2: x1 + lw, y1: ly - lh / 2, y2: ly + lh / 2 });
  }

  type Item = { w: Word; mk: Mark; v: number; s: number };
  const items: Item[] = [];
  for (const w of WORDS) {
    const mk = markOf(w, votes, selfIds);
    if (!mk) continue;
    const v = votes[w.id] ?? 0;
    items.push({ w, mk, v, s: v / (n + 2) });
  }

  /* 카테고리 안에서의 득표 순위 — 라벨 승격을 영역당 상위 2개로 제한하는 데 쓴다 */
  const rankIn = new Map<string, number>();
  for (let ci = 0; ci < 5; ci++) {
    items
      .filter((it) => it.w.ci === ci)
      .sort((a, b) => b.v - a.v)
      .forEach((it, i) => rankIn.set(it.w.id, i));
  }
  const topIds = new Set(
    items.filter((it) => it.v > 0).sort((a, b) => b.v - a.v).slice(0, 3).map((it) => it.w.id)
  );

  items.sort((a, b) => b.v - a.v);

  const dots: Dot[] = [];
  const labels: Label[] = [];

  /* 라벨을 얻으려면 몇 표가 필요한가.
     참여자가 1~2명이면 득표 2를 요구할 수 없다 — 모든 단어가 1표라 아무것도 이름을
     못 얻고 지도가 점만 찍힌 채로 보인다. 범례 접기 기준(voteFloor)과 같은 결이다.
     아직 아무도 안 들어왔으면(n=0) 표 자체가 없으니 내가 고른 단어를 흐릿하게 보여준다. */
  const minVotes = n === 0 ? 0 : n <= 2 ? 1 : 2;

  for (const it of items) {
    const sd = Math.min(1, it.s / S_CEIL);
    /* "나만 아는 나"는 친구 득표가 0이라 계산상 최외곽인데, 한 칸 더 밖으로 빼
       "아직 아무도 안 고른 내 단어"임이 거리로 읽히게 한다.
       단 n=0에서는 그 단어들이 라벨이 되므로, 글자가 지도 밖으로 밀려나지 않게
       오프셋을 빼고 공식이 주는 반경(R_MAX)을 그대로 쓴다 */
    const outer = it.mk === "mine" && n > 0 ? R_MAX + 4 : null;
    const baseR = outer ?? R_MIN + (R_MAX - R_MIN) * (1 - sd);
    const baseA = angleOf(it.w);

    /* 영역당 상위 2개만 이름을 붙인다. 상위 7위까지 풀었더니 96단어 중 50개가 라벨이 돼
       글자벽으로 읽혔다 — 별자리로 읽히는 밀도가 여기였다.
       친구가 한 명이라도 있으면 "나만 아는 나"에는 라벨을 주지 않는다(득표 0이라 이름값을
       못 한다). 아무도 없을 때만 예외로 내 단어가 이름을 얻는다. */
    const labelable = n === 0 || it.mk !== "mine";
    const asLabel = labelable && it.v >= minVotes && (rankIn.get(it.w.id) ?? 99) <= 1;

    if (!asLabel) {
      const a = rad(baseA);
      dots.push({
        id: it.w.id,
        x: round2(CX + baseR * Math.cos(a)),
        y: round2(CY + baseR * Math.sin(a)),
        r: round2(1.1 + Math.min(2.6, it.v * 0.32)),
        opacity: round2(it.v === 0 ? 0.25 : 0.3 + 0.4 * sd),
        fill: COLOR.dot,
      });
      continue;
    }

    const isTop = topIds.has(it.w.id);
    let size = (isTop ? 16 : 11.5) + Math.min(4, it.v * 0.3);
    let ok: { x: number; y: number; box: Box } | null = null;

    for (let attempt = 0; attempt < 2 && !ok; attempt++) {
      /* 한글은 거의 정사각이라 0.9로 잡으면 좁게 계산돼 라벨이 겹친다 */
      const wpx = it.w.label.length * size * 1.05;
      const hpx = size * 1.4;
      for (let k = 0; k < 24; k++) {
        /* 각도는 ±18°까지만 흔든다 — 더 벌리면 라벨이 옆 영역으로 넘어가 섹터 구조가 무너진다.
           그래도 자리가 없으면 바깥으로 밀어낸다 */
        const dir = k % 2 ? 1 : -1;
        const a = baseA + dir * Math.min(6, Math.ceil(k / 2)) * 3;
        const r = baseR + (k > 12 ? (k - 12) * 6 : 0);
        const t = rad(a);
        const x = CX + r * Math.cos(t);
        const y = CY + r * Math.sin(t);
        const box: Box = { x1: x - wpx / 2, x2: x + wpx / 2, y1: y - hpx / 2, y2: y + hpx / 2 };
        /* 캔버스를 넘는 자리는 애초에 후보가 아니다 — 넘으면 글자가 잘려 나간다.
           바깥으로 밀어내는 보정(k>12)이 있어서 이 검사가 없으면 실제로 잘렸다 */
        if (!inside(box)) continue;
        if (!placed.some((p) => overlaps(box, p))) {
          ok = { x, y, box };
          break;
        }
      }
      if (!ok) size *= 0.78;
    }

    if (!ok) {
      /* 끝내 자리를 못 찾으면 점으로 강등 */
      const a = rad(baseA);
      dots.push({
        id: it.w.id,
        x: round2(CX + baseR * Math.cos(a)),
        y: round2(CY + baseR * Math.sin(a)),
        r: 1.6,
        opacity: 0.4,
        fill: COLOR[it.mk],
      });
      continue;
    }

    placed.push(ok.box);
    labels.push({
      id: it.w.id,
      text: it.w.label,
      x: round2(ok.x),
      y: round2(ok.y),
      size: round2(size),
      fill: isTop ? COLOR.top : COLOR.normal,
      weight: isTop ? 700 : 400,
      opacity: round2(isTop ? 1 : 0.55 + 0.35 * sd),
      glow: isTop,
    });
  }

  return { rings, spokes, sectors, dots, labels };
}

export const GUIDE_COLOR = COLOR.guide;
export const SECTOR_COLOR = COLOR.sector;
