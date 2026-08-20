import Link from "next/link";
import { Frame } from "@/components/Frame";
import { Icon } from "@/components/Icon";

export default function NotFound() {
  return (
    <Frame>
      <header className="bar">
        <span className="spacer" />
        <span className="bar-title">강점 지도</span>
        <span className="spacer" />
      </header>
      <main style={{ gap: 20, paddingTop: 60 }}>
        <h1 className="hero-sm">지도를 찾을 수 없어요</h1>
        <p className="muted" style={{ margin: 0, textWrap: "pretty" }}>
          링크가 잘못됐거나, 지워진 지도예요. 로그인이 없는 서비스라 링크를 잃으면 되찾을 방법이
          없어요 — 대신 새 지도를 만들어보세요.
        </p>
        <Link className="btn btn-gold" href="/create">
          내 지도 만들기
          <Icon name="forward" />
        </Link>
      </main>
    </Frame>
  );
}
