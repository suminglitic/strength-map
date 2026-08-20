"use client";

import { useSyncExternalStore } from "react";
import { answeredKey } from "@/lib/storage";
import { PickFlow } from "./PickFlow";
import { DoneView } from "@/app/m/[slug]/done/DoneView";

/* 이 브라우저가 이 지도에 이미 답했는지만 본다. 값은 마운트 후 바뀌지 않는다 */
const noSubscribe = () => () => {};
const serverSnapshot = () => null;

/**
 * 공유 링크(`/m/<slug>`)가 착지하는 곳.
 *
 * 처음 온 사람에게는 응답 화면을, 이미 답한 사람에게는 자기 선택 결과를 보여준다.
 * 리다이렉트가 아니라 같은 자리에서 다른 내용을 그리는 방식이라 화면이 깜빡이지 않는다.
 *
 * 여기서 지도로 가는 길은 없다 — 크리에이터의 결과는 `/r/<owner_token>` 에만 있고
 * 그 토큰은 공유 링크에 들어 있지 않다.
 */
export function AnswerOrRecap({
  slug,
  creatorNickname,
}: {
  slug: string;
  creatorNickname: string;
}) {
  const answered = useSyncExternalStore(
    noSubscribe,
    () => {
      try {
        return localStorage.getItem(answeredKey(slug));
      } catch {
        return null;
      }
    },
    serverSnapshot
  );

  if (answered) return <DoneView slug={slug} />;
  return <PickFlow mode={{ kind: "answer", slug, creatorNickname }} />;
}
