import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { fetchAggregateByToken, touchMap } from "@/lib/db";
import { categoryTallies, deriveType } from "@/lib/typeName";
import { topWords } from "@/lib/marks";
import { Frame } from "@/components/Frame";
import { Icon } from "@/components/Icon";
import { StrengthMap } from "@/components/StrengthMap";
import { Legend } from "@/components/Legend";
import { DistBars } from "@/components/DistBars";
import { CopyLink } from "@/components/CopyLink";

/* 결과는 응답이 들어오는 대로 바뀌어야 한다 — 캐시하면 "N명 올라왔어요"가 멈춘다 */
export const dynamic = "force-dynamic";

/* 개인 결과물이라 검색엔진에 올리지 않는다. 링크를 아는 사람만 본다 */
export const metadata: Metadata = { robots: { index: false, follow: false } };

async function origin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * 크리에이터 전용 결과 지도.
 *
 * 주소가 slug 가 아니라 owner_token 인 게 핵심이다. 친구는 카톡으로 받은 링크에서
 * slug 를 알고 있지만 이 토큰은 모른다 — 그래서 주소를 만져도 여기 닿을 수 없다.
 */
export default async function OwnerMapPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const { token } = await params;
  const { new: isNew } = await searchParams;

  const found = await fetchAggregateByToken(token);
  if (!found) notFound();
  const { slug, agg } = found;

  /* 보존 정책 판단용. 실패해도 화면은 그대로 보여준다 — 열람을 막을 이유가 없다 */
  void touchMap(slug);

  const { creatorNickname, selfWordIds, votes, n, participants } = agg;
  const tallies = categoryTallies(votes);
  const derived = n > 0 ? deriveType(tallies) : null;
  const base = await origin();
  /* 친구에게 뿌리는 주소는 응답 화면이다. 결과 화면(여기)이 아니다 */
  const shareUrl = `${base}/m/${slug}`;
  const ownerUrl = `${base}/r/${token}`;

  return (
    <Frame>
      <header className="bar">
        <Link className="iconbtn" href="/" aria-label="처음으로">
          <Icon name="back" />
        </Link>
        {/* 닉네임은 사용자 입력이라 손글씨 서브셋에 없는 글자가 대부분이다 → 본문 폰트로 */}
        <span className="bar-title" style={{ fontFamily: "var(--body)" }}>
          {creatorNickname}님의 강점 지도
        </span>
        <span className="caps muted">{n ? `${n}명 참여` : ""}</span>
      </header>

      <main style={{ gap: 22, paddingTop: 20, paddingBottom: 28 }}>
        {isNew && (
          <div className="glass card-sm">
            <p style={{ margin: 0, fontSize: 14 }}>
              지도가 만들어졌어요. 이제 <b>친구에게 보낼 주소</b>와 <b>나만 보는 주소</b> 두 가지가
              있어요. 아래에서 <b>나만 보는 주소를 먼저 복사해</b> 나에게 보내두세요 —
              잃어버리면 지도를 다시 찾을 수 없어요.
            </p>
          </div>
        )}

        <div className="type-hero">
          <span className="type-badge glass glow">
            <Icon name="sparkle" className="icon lg" />
          </span>
          {n === 0 ? (
            <>
              <p className="caps muted" style={{ margin: 0 }}>
                아직 알 수 없어요
              </p>
              <h1 className="type-name">친구를 기다리는 중</h1>
              <p className="type-desc">{"친구가 답해주면 유형이 나타나요.\n링크를 공유해보세요."}</p>
            </>
          ) : (
            <>
              <p className="caps muted" style={{ margin: 0, fontFamily: "var(--body)" }}>
                친구 {n}명이 본 {creatorNickname}님은
              </p>
              <h1 className="type-name">{derived!.name}</h1>
              <p className="type-desc">{derived!.sub}</p>
              <div className="top3">
                {topWords(votes).map(({ word, v }) => (
                  <span key={word.id}>
                    {word.label}
                    <b>{v}</b>
                  </span>
                ))}
              </div>
            </>
          )}
        </div>

        <div>
          <div className="map-wrap">
            <StrengthMap votes={votes} selfIds={selfWordIds} n={n} />
          </div>
          <p className="map-legend" style={{ margin: "10px 0 0" }}>
            {n === 0
              ? "내가 고른 단어만 흐릿하게 보여요. 친구가 답하면 또렷해져요."
              : "가운데로 갈수록 여러 친구가 함께 고른 강점이에요"}
          </p>
        </div>

        <Legend votes={votes} selfIds={selfWordIds} n={n} />

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 className="sect-title">영역별 유형 분포</h2>
          <DistBars tallies={tallies} />
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>
            막대가 밝은 두 영역이 위 유형명을 만들었어요.
          </p>
        </div>

        <CopyLink
          shareUrl={shareUrl}
          ownerUrl={ownerUrl}
          participantLine={n === 0 ? "아직 아무도 참여하지 않았어요" : `지금 ${n}명이 올라왔어요`}
        />

        {participants.length > 0 && (
          <div className="glass card-sm">
            <p className="caps muted" style={{ margin: "0 0 8px" }}>
              참여한 친구들
            </p>
            <div className="wordlist">
              {participants.map((p, i) => (
                <span key={i} className="wordpill mine" style={{ fontFamily: "var(--body)" }}>
                  {p}
                </span>
              ))}
            </div>
            <p className="muted" style={{ margin: "10px 0 0", fontSize: 13 }}>
              누가 어떤 단어를 골랐는지는 표시되지 않아요.
            </p>
          </div>
        )}

        <div className="convert">
          <div className="convert-in">
            <Icon name="explore" className="icon lg" style={{ color: "var(--tertiary-container)" }} />
            <p className="sect-title" style={{ margin: 0 }}>
              나의 지도도 만들어볼까요?
            </p>
            <p className="muted" style={{ margin: 0, fontSize: 14, textWrap: "pretty" }}>
              가입 없이 단 40초면 충분해요.
            </p>
            <Link className="btn btn-gold pulse-cta" href="/create" style={{ width: "100%", marginTop: 4 }}>
              내 지도 만들기
            </Link>
          </div>
        </div>
      </main>
    </Frame>
  );
}
