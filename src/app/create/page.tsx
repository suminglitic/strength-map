import type { Metadata } from "next";
import { PickFlow } from "@/components/PickFlow";

export const metadata: Metadata = { title: "내 지도 만들기" };

export default function CreatePage() {
  return <PickFlow mode={{ kind: "create" }} />;
}
