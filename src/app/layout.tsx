import type { Metadata, Viewport } from "next";
import "./globals.css";

/* next/font/google 은 쓰지 않는다 — Gaegu/Manrope 서브셋을 /public/fonts 에 직접 두고
   globals.css 의 @font-face 로 부른다. 외부 요청이 0건이다. */

const TITLE = "강점 지도 — 친구들이 골라준 단어로 그리는 내 강점";
const DESC =
  "MBTI는 내가 보는 나, 이건 친구가 보는 나. 링크 하나면 친구들이 골라준 단어가 별처럼 쌓여 강점 지도가 됩니다.";

export const metadata: Metadata = {
  title: { default: TITLE, template: "%s · 강점 지도" },
  description: DESC,
  openGraph: {
    title: TITLE,
    description: DESC,
    type: "website",
    locale: "ko_KR",
    siteName: "강점 지도",
  },
  /* 카카오톡은 OG를 오래 캐시한다 — 나중에 붙이면 이미 퍼진 링크에는 반영되지 않아 처음부터 넣는다 */
  twitter: { card: "summary_large_image", title: TITLE, description: DESC },
};

export const viewport: Viewport = {
  themeColor: "#020617",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
