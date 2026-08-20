import type { Metadata } from "next";
import Link from "next/link";
import { Frame } from "@/components/Frame";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "개인정보 안내" };

/**
 * ⚠ 지인 배포 단계라 문의처를 두지 않았다.
 *
 * 지금은 삭제를 "요청"받을 창구가 없는 대신, 이용자가 스스로 정리할 수 있는 길만 적어둔다
 * (링크를 버리면 아무도 못 열고, 오래 방치된 지도는 정리된다).
 * **넓게 퍼지기 전에는 문의처를 만들어 아래 "삭제하고 싶다면" 문단을 다시 써야 한다** —
 * 없는 창구를 있는 것처럼 적는 것보다는 없다고 적는 편이 낫지만, 계속 없어도 되는 건 아니다.
 */

const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="mark-sub">
    <span className="mark-cat" style={{ width: "5.5rem" }}>
      {k}
    </span>
    <span style={{ fontSize: 14, color: "var(--on-surface-variant)" }}>{v}</span>
  </div>
);

export default function PrivacyPage() {
  return (
    <Frame>
      <header className="bar">
        <Link className="iconbtn" href="/" aria-label="처음으로">
          <Icon name="back" />
        </Link>
        <span className="bar-title">개인정보 안내</span>
        <span className="spacer" />
      </header>

      <main style={{ gap: 22, paddingTop: 24, paddingBottom: 32 }}>
        <p className="muted" style={{ margin: 0, textWrap: "pretty" }}>
          이 서비스는 가입도 로그인도 없어요. 이름·연락처·생년월일 같은 건 받지 않습니다.
        </p>

        <div className="glass card-sm" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Row k="수집 항목" v="닉네임(최대 12자), 고른 단어, 접속 IP를 되돌릴 수 없게 변환한 값" />
          <Row k="수집 목적" v="지도 계산과 표시, 중복 응답·과도한 요청 차단" />
          <Row k="보관 기간" v="오래 열어보지 않은 지도는 정리될 수 있어요" />
          <Row k="제3자 제공" v="없음. 광고·분석 도구를 붙이지 않았어요" />
          <Row k="연령" v="만 14세 이상만 이용할 수 있어요" />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <h2 className="sect-title">서로를 지키는 장치들</h2>
          <p className="muted" style={{ margin: 0, fontSize: 14, textWrap: "pretty" }}>
            자유롭게 글을 쓸 수 있는 칸이 아예 없어요. 고를 수 있는 96개 단어는 전부 강점·매력
            표현이라 나쁘게 평가할 방법 자체가 없습니다.
          </p>
          <p className="muted" style={{ margin: 0, fontSize: 14, textWrap: "pretty" }}>
            <b>누가 어떤 단어를 골랐는지는 지도 주인에게도 보이지 않아요.</b> 참여자 이름은 모아서
            보여주고 단어는 합계로만 보여주며, 둘을 잇는 정보는 화면에 내려가지 않습니다. 참여자가
            너무 적으면 이름 목록 자체를 감춰요(3명부터 표시).
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <h2 className="sect-title">지우고 싶다면</h2>
          <p className="muted" style={{ margin: 0, fontSize: 14, textWrap: "pretty" }}>
            화면에서 바로 지우는 기능은 아직 준비 중이에요. 그때까지는 <b>내 지도 주소를 버리면</b>{" "}
            아무도 그 지도를 열 수 없어요 — 주소를 아는 것이 유일한 접근 수단이라서요.
          </p>
          <p className="muted" style={{ margin: 0, fontSize: 14, textWrap: "pretty" }}>
            오래 열어보지 않은 지도는 정리될 수 있어요.
          </p>
        </div>

        <p className="muted" style={{ margin: 0, fontSize: 13 }}>
          개인이 만든 서비스라 예고 없이 바뀌거나 멈출 수 있어요.
        </p>
      </main>
    </Frame>
  );
}
