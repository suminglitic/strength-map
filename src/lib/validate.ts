/**
 * 서버 측 입력 검증. 클라이언트 검증만 믿지 않는다 —
 * API는 공개돼 있고 누구나 직접 호출할 수 있다.
 */
import { CATS, MIN_PICK, MAX_PICK, isWordId, wordById } from "./words";

export const NICK_MAX = 12;

/**
 * 금칙어 — 최소한의 출발점이다. 완전한 목록이 아니며, 운영하며 보강해야 한다.
 * 안전설계상 자유 입력은 닉네임 하나뿐이라 방어 지점도 여기 하나다.
 */
const BANNED = [
  "시발", "씨발", "새끼", "병신", "지랄", "좆", "썅", "개새", "니미", "애미", "엠창",
  "fuck", "shit", "bitch", "asshole", "nigger",
  "관리자", "운영자", "admin", "administrator",
];

export type Invalid = { ok: false; reason: string };
export type Valid<T> = { ok: true; value: T };
export type Checked<T> = Valid<T> | Invalid;

export function checkNickname(raw: unknown): Checked<string> {
  if (typeof raw !== "string") return { ok: false, reason: "닉네임이 필요해요" };
  const nick = raw.trim().replace(/\s+/g, " ");
  if (!nick) return { ok: false, reason: "닉네임을 입력해주세요" };
  if ([...nick].length > NICK_MAX) return { ok: false, reason: `닉네임은 ${NICK_MAX}자까지예요` };
  const flat = nick.toLowerCase().replace(/[\s._-]/g, "");
  if (BANNED.some((b) => flat.includes(b))) return { ok: false, reason: "쓸 수 없는 닉네임이에요" };
  return { ok: true, value: nick };
}

/**
 * 단어 선택 검증 — 카테고리마다 3~5개씩, 5개 카테고리 전부.
 * 존재하지 않는 id, 중복, 카테고리 쏠림을 전부 걸러낸다.
 */
export function checkPicks(raw: unknown): Checked<string[]> {
  if (!Array.isArray(raw)) return { ok: false, reason: "선택한 단어가 필요해요" };
  const ids = raw.filter((x): x is string => typeof x === "string");
  if (ids.length !== raw.length) return { ok: false, reason: "단어 형식이 올바르지 않아요" };
  if (new Set(ids).size !== ids.length) return { ok: false, reason: "같은 단어가 중복됐어요" };
  if (!ids.every(isWordId)) return { ok: false, reason: "없는 단어가 포함됐어요" };

  const perCat = new Array(CATS.length).fill(0);
  for (const id of ids) perCat[wordById(id)!.ci] += 1;
  for (let ci = 0; ci < CATS.length; ci++) {
    const c = perCat[ci];
    if (c < MIN_PICK || c > MAX_PICK) {
      return { ok: false, reason: `${CATS[ci].num} 영역은 ${MIN_PICK}~${MAX_PICK}개를 골라야 해요 (지금 ${c}개)` };
    }
  }
  return { ok: true, value: ids };
}

/** 만 14세 이상 확인 — NGL이 FTC 제재를 받은 사유가 미성년자 대상 서비스였다 */
export function checkConsent(raw: unknown): Checked<true> {
  return raw === true ? { ok: true, value: true } : { ok: false, reason: "만 14세 이상 확인이 필요해요" };
}
