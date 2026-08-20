"use client";

import { useState } from "react";
import { CATS, type Word } from "@/lib/words";
import { groupByMark, voteFloor, type Mark, type Votes } from "@/lib/marks";

/**
 * 합의 / 발견 / 나만 아는 나 — Johari 3영역.
 * 지도가 표식을 구분하지 않으므로, 세 영역의 의미를 전달하는 건 여기다.
 */
const GROUPS: { k: Mark; label: string; note: string }[] = [
  { k: "agree", label: "똑같이 선택한 나", note: "내가 고른 단어를 친구도 골랐어요" },
  { k: "blind", label: "친구가 발견한 나", note: "나는 안 골랐는데 친구가 골랐어요" },
  { k: "mine", label: "나만 아는 나", note: "나만 골랐고 친구는 아무도 고르지 않았어요" },
];

function Pill({ word, kind, v }: { word: Word; kind: Mark; v: number }) {
  return (
    <span className={"wordpill " + kind}>
      {word.label}
      {v > 0 && <em>{v}명</em>}
    </span>
  );
}

/** 참여자가 늘면 단어가 수십 개로 불어난다 → 영역별로 줄을 나눠 훑을 수 있게 */
function CatRows({ items, kind, votes }: { items: Word[]; kind: Mark; votes: Votes }) {
  return (
    <div className="cat-rows">
      {CATS.map((c, ci) => {
        const own = items.filter((w) => w.ci === ci);
        if (!own.length) return null;
        return (
          <div className="mark-sub" key={ci}>
            <span className="mark-cat">{c.name}</span>
            <div className="wordlist">
              {own.map((w) => (
                <Pill key={w.id} word={w} kind={kind} v={votes[w.id] ?? 0} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Group({
  group,
  items,
  votes,
  floor,
}: {
  group: (typeof GROUPS)[number];
  items: Word[];
  votes: Votes;
  floor: number;
}) {
  const [open, setOpen] = useState(false);

  const main = items.filter((w) => (votes[w.id] ?? 0) >= floor);
  const rest = items.filter((w) => (votes[w.id] ?? 0) < floor);
  const restLabel = floor === 2 ? "1명이 고른 단어" : `${floor - 1}명 이하가 고른 단어`;

  return (
    <div className="mark-group">
      <div className="mark-head">
        <span className={"mark-tag " + group.k}>{group.label}</span>
        <span className="mark-note">
          {group.note}
          {items.length ? ` · ${items.length}개` : ""}
        </span>
      </div>

      {!items.length ? (
        <p className="mark-note" style={{ margin: 0 }}>
          아직 없어요.
        </p>
      ) : (
        <>
          <CatRows items={main} kind={group.k} votes={votes} />
          {rest.length > 0 && (
            <>
              {open && <CatRows items={rest} kind={group.k} votes={votes} />}
              <button
                type="button"
                className="more-btn"
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
              >
                {open ? "접기" : `${restLabel} ${rest.length}개 펼치기`}
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
}

export function Legend({ votes, selfIds, n }: { votes: Votes; selfIds: string[]; n: number }) {
  const grouped = groupByMark(votes, new Set(selfIds));
  const cut = voteFloor(n);

  return (
    <div className="glass card-sm" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {GROUPS.map((g) => (
        <Group
          key={g.k}
          group={g}
          items={grouped[g.k]}
          votes={votes}
          /* "나만 아는 나"는 정의상 득표가 0이라 어떤 하한을 걸어도 전부 숨는다 — 접지 않는다 */
          floor={g.k === "mine" ? 0 : cut}
        />
      ))}
    </div>
  );
}
