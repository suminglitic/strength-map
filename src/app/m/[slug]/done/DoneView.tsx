"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { CATS, wordById } from "@/lib/words";
import { answeredKey, type Recap } from "@/lib/storage";
import { Frame } from "@/components/Frame";
import { Icon } from "@/components/Icon";
import { StrengthMap } from "@/components/StrengthMap";

/* 값은 마운트 이후 바뀌지 않으므로 구독할 게 없다 */
const noSubscribe = () => () => {};
/* 서버 렌더에는 localStorage가 없다 — null을 주고 클라이언트에서 채운다.
   useState+useEffect로 하면 하이드레이션 직후 setState가 한 번 더 렌더를 돌린다 */
const serverSnapshot = () => null;

/**
 * 제출 완료 — 응답자를 크리에이터로 전환시키는 화면. 서비스 성장의 유일한 엔진이다.
 *
 * 친구는 크리에이터의 지도를 볼 수 없다. 대신 **자기가 고른 단어만으로 만든 미니 지도**를
 * 보여준다 — 남의 데이터를 하나도 쓰지 않으면서 "이 서비스가 뭘 만들어주는지"는 전해진다.
 *
 * 내가 고른 단어는 **서버에 다시 묻지 않고** 방금 제출한 값을 브라우저에서 읽는다.
 * 개별 응답을 되읽는 API를 만들면 그 순간 반익명 구조에 구멍이 생긴다.
 */
export function DoneView({ slug }: { slug: string }) {
  const readRaw = useMemo(
    () => () => {
      try {
        return localStorage.getItem(answeredKey(slug));
      } catch {
        return null;
      }
    },
    [slug]
  );
  const raw = useSyncExternalStore(noSubscribe, readRaw, serverSnapshot);

  const recap = useMemo<Recap | null>(() => {
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Recap;
      return parsed.slug === slug ? parsed : null;
    } catch {
      /* 값이 깨졌으면 그냥 요약 없이 보여준다 */
      return null;
    }
  }, [raw, slug]);

  const who = recap?.creator;

  /* 내 선택만으로 그리는 미니 지도.
     votes 는 "나 한 명이 골랐다"로 두고 n=1 — 실제 지도와 같은 배치 함수를 그대로 탄다 */
  const mine = useMemo(() => {
    if (!recap) return null;
    return {
      votes: Object.fromEntries(recap.picks.map((id) => [id, 1])),
      selfIds: recap.picks,
    };
  }, [recap]);

  return (
    <Frame>
      <header className="bar">
        <span className="spacer" />
        <span className="bar-title">강점 지도</span>
        <span className="spacer" />
      </header>

      <main style={{ gap: 26, paddingTop: 30, paddingBottom: 32 }}>
        <div className="success-hero">
          <div className="check-wrap float">
            <span className="check-ring" />
            <span className="check-in">
              <Icon name="check" className="" style={{ width: 40, height: 40, fill: "currentColor" }} />
            </span>
          </div>
          <h1 className="hero-sm" style={{ color: "var(--discovery-gold)" }}>
            지도에 올라갔어요
          </h1>
          <p className="muted" style={{ margin: 0, textWrap: "pretty", fontFamily: "var(--body)" }}>
            {who ? `${who}님의 지도에 내 선택이 더해졌어요.` : "내 선택이 지도에 더해졌어요."}
          </p>
        </div>

        {recap && mine && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <h2 className="sect-title">내가 전해준 강점들</h2>

            <div>
              <div className="map-wrap">
                <StrengthMap votes={mine.votes} selfIds={mine.selfIds} n={1} />
              </div>
              <p className="map-legend" style={{ margin: "10px 0 0" }}>
                {who
                  ? `내가 고른 단어들이 ${who}님의 지도에 이렇게 올라갔어요`
                  : "내가 고른 단어들이 이렇게 올라갔어요"}
              </p>
            </div>

            <div className="glass card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {CATS.map((cat, ci) => {
                const own = recap.picks.map((id) => wordById(id)).filter((w) => w && w.ci === ci);
                if (!own.length) return null;
                return (
                  <div className="mark-sub" key={ci}>
                    <span className="mark-cat">{cat.name}</span>
                    <div className="wordlist">
                      {own.map((w) => (
                        <span key={w!.id} className="wordpill agree">
                          {w!.label}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="muted" style={{ margin: 0, fontSize: 13, textWrap: "pretty" }}>
              {who ? `${who}님의 전체 지도는 ${who}님만 볼 수 있어요.` : "전체 지도는 지도 주인만 볼 수 있어요."}{" "}
              누가 어떤 단어를 골랐는지는 아무에게도 보이지 않아요.
            </p>
          </div>
        )}

        <div className="convert">
          <div className="convert-in">
            <Icon name="explore" className="icon lg" style={{ color: "var(--tertiary-container)" }} />
            <p className="sect-title" style={{ margin: 0 }}>
              나도 내 지도를 만들어볼까요?
            </p>
            <p className="muted" style={{ margin: 0, fontSize: 14, textWrap: "pretty" }}>
              가입 없이 단 40초면 충분해요. 친구들이 생각하는 나의 진짜 강점을 발견해보세요.
            </p>
            <Link className="btn btn-gold pulse-cta" href="/create" style={{ width: "100%", marginTop: 4 }}>
              내 지도 만들기
              <Icon name="forward" />
            </Link>
          </div>
        </div>
      </main>
    </Frame>
  );
}
