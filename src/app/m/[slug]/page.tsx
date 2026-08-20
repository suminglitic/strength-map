import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchAggregate } from "@/lib/db";
import { AnswerOrRecap } from "@/components/AnswerOrRecap";

export const dynamic = "force-dynamic";

/**
 * 카톡으로 공유되는 주소. **대부분의 첫 진입이 여기다.**
 *
 * 예전에는 이 자리가 결과 지도였는데, 그러면 링크를 받은 친구가 남의 결과를 보게 되고
 * 정작 답할 경로는 화면 어디에도 없었다(실제로 그 상태였다). 공유 링크는 응답 화면이어야 한다.
 */
export const metadata: Metadata = {
  title: "친구가 보는 나",
  /* 개인 결과물로 이어지는 주소라 검색엔진에 올리지 않는다 */
  robots: { index: false, follow: false },
};

export default async function SharedMapPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  /* 지도가 실재하는지 확인하고 크리에이터 이름만 가져온다.
     집계값도 함께 오지만 이 화면은 쓰지 않는다 — 화면에 내려보내지도 않는다 */
  const agg = await fetchAggregate(slug);
  if (!agg) notFound();

  return <AnswerOrRecap slug={slug} creatorNickname={agg.creatorNickname} />;
}
