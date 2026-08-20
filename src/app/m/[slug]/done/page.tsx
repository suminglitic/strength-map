import type { Metadata } from "next";
import { DoneView } from "./DoneView";

export const metadata: Metadata = { title: "제출 완료", robots: { index: false, follow: false } };

export default async function DonePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <DoneView slug={slug} />;
}
