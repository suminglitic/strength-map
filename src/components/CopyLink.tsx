"use client";

import { useState } from "react";
import { Icon } from "./Icon";

/**
 * 링크 복사.
 *
 * 카카오톡 인앱 브라우저가 주 진입 경로인데, 거기서는 `navigator.clipboard`가
 * 막혀 있거나 조용히 실패하는 경우가 있다. 그래서 세 단계로 내려간다:
 *   1) Clipboard API
 *   2) execCommand("copy") — 구식이지만 인앱 웹뷰에서 아직 통한다
 *   3) 둘 다 실패하면 URL을 선택 가능한 텍스트로 펼쳐 직접 복사하게 한다
 */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 아래 폴백으로 */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

const strip = (u: string) => u.replace(/^https?:\/\//, "");

export function CopyLink({
  shareUrl,
  ownerUrl,
  participantLine,
}: {
  /** 친구에게 뿌리는 주소 — 응답 화면으로 간다 */
  shareUrl: string;
  /** 나만 아는 주소 — 이 결과 화면으로 돌아오는 유일한 길 */
  ownerUrl: string;
  participantLine: string;
}) {
  const [copied, setCopied] = useState<"share" | "owner" | null>(null);
  const [manual, setManual] = useState<"share" | "owner" | null>(null);

  async function copy(which: "share" | "owner", url: string) {
    const ok = await copyText(url);
    if (ok) {
      setManual(null);
      setCopied(which);
      setTimeout(() => setCopied(null), 1800);
    } else {
      setManual(which);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div className="glass card-sm">
        <div className="linkrow">
          <span className="livedot">
            <Icon name="group" style={{ position: "relative" }} />
          </span>
          <span style={{ flex: 1, fontSize: 14 }}>{participantLine}</span>
          <button className="btn btn-gold btn-sm" type="button" onClick={() => copy("share", shareUrl)}>
            <Icon name="link" className="icon sm" />
            {copied === "share" ? "복사했어요" : "링크 복사"}
          </button>
        </div>
        <p className="slug" style={{ margin: "10px 0 0", userSelect: "all" }}>
          {strip(shareUrl)}
        </p>
        <p className="muted" style={{ margin: "8px 0 0", fontSize: 13 }}>
          {manual === "share"
            ? "자동 복사가 막혀 있어요. 위 주소를 길게 눌러 복사해주세요."
            : "친구가 이 주소를 열면 단어를 골라줄 수 있어요."}
        </p>
      </div>

      {/* 로그인이 없으니 이 주소가 지도로 돌아오는 유일한 길이다. 공유 주소와 헷갈리면
          친구에게 결과가 통째로 넘어가므로, 다른 카드로 확실히 갈라놓는다 */}
      <div className="glass card-sm" style={{ borderColor: "rgba(253,224,71,.3)" }}>
        <div className="linkrow">
          <span style={{ flex: 1, fontSize: 14 }}>
            <b style={{ color: "var(--discovery-gold)" }}>나만 보는 주소</b>
            <br />
            <span className="muted" style={{ fontSize: 13 }}>
              잃어버리면 지도를 다시 찾을 수 없어요
            </span>
          </span>
          <button className="btn btn-outline btn-sm" type="button" onClick={() => copy("owner", ownerUrl)}>
            <Icon name="link" className="icon sm" />
            {copied === "owner" ? "복사했어요" : "복사"}
          </button>
        </div>
        <p className="slug" style={{ margin: "10px 0 0", userSelect: "all" }}>
          {strip(ownerUrl)}
        </p>
        <p className="muted" style={{ margin: "8px 0 0", fontSize: 13 }}>
          {manual === "owner"
            ? "자동 복사가 막혀 있어요. 위 주소를 길게 눌러 복사해주세요."
            : "친구에게는 보내지 마세요 — 이 주소로는 결과가 다 보여요."}
        </p>
      </div>
    </div>
  );
}
