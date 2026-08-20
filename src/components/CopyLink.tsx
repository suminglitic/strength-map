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
export function CopyLink({ url, participantLine }: { url: string; participantLine: string }) {
  const [state, setState] = useState<"idle" | "done" | "manual">("idle");

  async function copy() {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
        setState("done");
        setTimeout(() => setState("idle"), 1800);
        return;
      }
    } catch {
      /* 아래 폴백으로 */
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = url;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, url.length);
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      if (ok) {
        setState("done");
        setTimeout(() => setState("idle"), 1800);
        return;
      }
    } catch {
      /* 아래 폴백으로 */
    }
    setState("manual");
  }

  return (
    <div className="glass card-sm">
      <div className="linkrow">
        <span className="livedot">
          <Icon name="group" style={{ position: "relative" }} />
        </span>
        <span style={{ flex: 1, fontSize: 14 }}>{participantLine}</span>
        <button className="btn btn-gold btn-sm" type="button" onClick={copy}>
          <Icon name="link" className="icon sm" />
          {state === "done" ? "복사했어요" : "링크 복사"}
        </button>
      </div>

      <p className="slug" style={{ margin: "10px 0 0", userSelect: "all" }}>
        {url.replace(/^https?:\/\//, "")}
      </p>

      {state === "manual" && (
        <p className="muted" style={{ margin: "8px 0 0", fontSize: 13 }}>
          자동 복사가 막혀 있어요. 위 주소를 길게 눌러 복사해주세요.
        </p>
      )}
    </div>
  );
}
