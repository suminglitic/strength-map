import { catWords, type Word } from "./words";

const mulberry = (seed: number) => () => {
  let a = seed;
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  seed = a;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/**
 * 선택 화면의 단어 배열. 같은 유형끼리 뭉쳐 보이면 응답자가 구조를 눈치채고
 * 왜곡 응답을 하게 되므로 섞는다. 시드가 고정이라 새로고침해도 순서가 같다 —
 * 매번 바뀌면 "아까 그 단어 어디 갔지"가 된다.
 */
export function shuffledWords(ci: number): Word[] {
  const arr = catWords(ci).slice();
  const rnd = mulberry(9137 + ci * 71);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
