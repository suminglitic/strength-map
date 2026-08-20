import Link from "next/link";
import { Frame } from "@/components/Frame";
import { Icon } from "@/components/Icon";

/**
 * 랜딩 — 1차는 최소형이다.
 * 샘플 지도·SOKA 근거 상세·3단계 그림 같은 풀 랜딩은 2차로 미뤘다.
 * 지금 필요한 건 "이게 뭔지 알고 시작 버튼을 누르는 것"까지다.
 */
export default function Home() {
  return (
    <Frame>
      <header className="bar">
        <span className="bar-title">강점 지도</span>
        <span className="caps muted">Strength Map</span>
      </header>

      <main style={{ gap: 28, paddingTop: 24 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <span className="badge-pill glass float">
            <Icon name="sparkle" className="icon sm" />
            <span className="caps">숨은 강점 발견하기</span>
          </span>
          <h1 className="hero">
            친구들이 골라준 단어로
            <br />
            그리는 내 강점 지도
          </h1>
          <p className="muted" style={{ margin: 0, textWrap: "pretty" }}>
            내가 아는 나와, 남이 아는 나를 모아 밤하늘의 별자리처럼 빛나는 강점을 찾아보세요.
          </p>
        </div>

        <div className="mini-map">
          <div className="ring r1" />
          <div className="ring r2" />
          <div className="ring r3" />
          <div className="core">나</div>
          <div className="mini-chip float" style={{ top: "22%", left: "8%", transform: "rotate(-5deg)", animationDelay: "0s" }}>
            #다정함
          </div>
          <div className="mini-chip faint float" style={{ top: "34%", right: "2%", transform: "rotate(7deg)", animationDelay: "1.2s" }}>
            #믿음직함
          </div>
          <div className="mini-chip gold float" style={{ bottom: "22%", left: "2%", transform: "rotate(-8deg)", animationDelay: "2.4s" }}>
            ★ 창의적
          </div>
          <div className="mini-chip float" style={{ bottom: "16%", right: "12%", transform: "rotate(4deg)", animationDelay: "3.1s" }}>
            #유머감각
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <h2 className="sect-title">이렇게 완성돼요</h2>
          {[
            ["1", "내 단어 고르기", "내가 생각하는 나의 강점 단어를 먼저 골라요.", false],
            ["2", "링크 공유하기", "친구에게 링크를 보내 나를 나타내는 단어를 골라달라고 하세요.", false],
            ["3", "지도 완성!", "응답이 모이면 나의 다면적인 강점 지도가 완성됩니다.", true],
          ].map(([num, title, body, accent]) => (
            <div key={num as string} className={"glass card-sm step-card" + (accent ? " accent" : "")}>
              <span className="step-num">{num}</span>
              <div>
                <p className="step-t">{title}</p>
                <p className="muted" style={{ margin: 0, fontSize: 14 }}>
                  {body}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <p className="muted" style={{ margin: 0, fontSize: 13, textWrap: "pretty" }}>
            SOKA 모델(자기-타인 지식 비대칭 이론) 기반 — 관찰 가능한 특성은 친구가 더 정확히 봅니다.
          </p>
          <p className="muted" style={{ margin: 0, fontSize: 13, textWrap: "pretty" }}>
            고를 수 있는 단어는 전부 강점 표현이고, 자유 입력은 없어요. 누가 어떤 단어를 골랐는지는
            지도 주인에게도 보이지 않아요.{" "}
            <Link href="/privacy" style={{ color: "var(--on-surface-variant)" }}>
              개인정보 안내
            </Link>
          </p>
        </div>
      </main>

      <div className="bottom-cta">
        <Link className="btn btn-gold" href="/create">
          내 지도 만들기 시작
          <Icon name="forward" />
        </Link>
      </div>
    </Frame>
  );
}
