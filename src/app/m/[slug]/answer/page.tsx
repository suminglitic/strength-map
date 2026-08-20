import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchAggregate } from "@/lib/db";
import { PickFlow } from "@/components/PickFlow";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "친구 응답하기", robots: { index: false, follow: false } };

/** 카톡으로 받은 링크의 실제 착지점. 대부분의 첫 진입이 여기다 */
export default async function AnswerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const agg = await fetchAggregate(slug);
  if (!agg) notFound();

  return <PickFlow mode={{ kind: "answer", slug, creatorNickname: agg.creatorNickname }} />;
}
