"use client";

import { useState } from "react";
import type { CatTally } from "@/lib/typeName";

/**
 * 영역별 유형 분포.
 * 막대만 있으면 표본이 큰지 작은지 알 수 없어서 선택 개수와 영역 총합을 같이 적는다.
 * 카테고리명을 누르면 그 분류가 어디서 온 건지(근거 프레임워크) 펼쳐진다 —
 * 화면에는 카테고리명을 안 쓰기로 했지만 결과 화면에서만은 맥락이 필요하다.
 */
export function DistBars({ tallies }: { tallies: CatTally[] }) {
  /* 한 번에 하나만 열어둔다 */
  const [openCi, setOpenCi] = useState<number | null>(null);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
      {tallies.map((t) => {
        const open = openCi === t.ci;
        return (
          <div key={t.ci} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <button
              type="button"
              className="cat-btn"
              aria-expanded={open}
              onClick={() => setOpenCi(open ? null : t.ci)}
            >
              <span>
                {t.num} {t.name}
              </span>
              <span className="cat-q" aria-hidden="true">
                ?
              </span>
              <span className="cat-total">총 {t.total}개</span>
            </button>

            {open && <div className="cat-pop">{t.about}</div>}

            {t.arch.map((a) => {
              const pct = t.total ? Math.round((a.v / t.total) * 100) : 0;
              const win = a.ai === t.winner.ai && a.v > 0;
              return (
                <div className="dist-bar" key={a.ai}>
                  <span className={"dist-name" + (win ? " win" : "")}>{a.name}</span>
                  <span className="dist-track">
                    <span className={"dist-fill" + (win ? " win" : "")} style={{ width: `${pct}%` }} />
                  </span>
                  <span className={"dist-val" + (win ? " win" : "")}>{a.v}개</span>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
