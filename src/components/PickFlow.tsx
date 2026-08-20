"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CATS, MIN_PICK, MAX_PICK } from "@/lib/words";
import { shuffledWords } from "@/lib/shuffle";
import { NICK_MAX } from "@/lib/validate";
import { MINE_KEY, answeredKey, writeJson } from "@/lib/storage";
import { Icon } from "./Icon";
import { Frame } from "./Frame";

/** 크리에이터가 자기 지도를 만드는 흐름 / 친구가 남의 지도에 답하는 흐름 */
type Mode = { kind: "create" } | { kind: "answer"; slug: string; creatorNickname: string };

export function PickFlow({ mode }: { mode: Mode }) {
  const router = useRouter();
  /* -1 = 닉네임·동의 화면, 0~4 = 카테고리 스텝.
     닉네임을 먼저 받는 이유: 지도에 표시될 이름이 정해져 있어야
     이후 단어 스텝이 "그 이름으로 만들어질 내 지도"라는 맥락 안에서 진행된다 */
  const [step, setStep] = useState(-1);
  const [nickname, setNickname] = useState("");
  const [age, setAge] = useState(false);
  const [agree, setAgree] = useState(false);
  const [picked, setPicked] = useState<string[][]>(() => CATS.map(() => []));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isCreate = mode.kind === "create";
  const slug = mode.kind === "answer" ? mode.slug : null;
  /* 크리에이터 본인이 고를 때도 자기 이름으로 물어본다 — "이 사람은"보다 훨씬 덜 어색하다 */
  const subject = isCreate ? nickname.trim() : mode.kind === "answer" ? mode.creatorNickname : "";

  const profileReady = nickname.trim().length > 0 && age && agree;

  if (step === -1) {
    return (
      <Frame>
        <header className="bar">
          <button
            className="iconbtn"
            type="button"
            aria-label="이전"
            onClick={() => router.push(slug ? `/m/${slug}` : "/")}
          >
            <Icon name="back" />
          </button>
          <span className="bar-title">{isCreate ? "내 지도 만들기" : "친구 응답하기"}</span>
          <span className="spacer" />
        </header>

        <main style={{ gap: 22, paddingTop: 26 }}>
          <div>
            <h1 className="hero-sm">
              {isCreate
                ? "시작하기 전에, 이름부터 알려주세요"
                : `${subject}님에게 뭐라고 남길지, 이름부터 정해주세요`}
            </h1>
            <p className="muted" style={{ margin: "8px 0 0", fontSize: 14, textWrap: "pretty" }}>
              {isCreate
                ? "지도 위에 표시될 이름이에요. 이 이름으로 단어를 고르러 갈게요."
                : `${subject}님의 지도에 참여자로 표시돼요. 내가 고른 단어는 ${subject}님에게도 개별로는 보이지 않아요.`}
            </p>
          </div>

          <label className="field">
            <input
              type="text"
              maxLength={NICK_MAX}
              placeholder="별명을 적어주세요"
              autoComplete="off"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />
            <span className="field-meta">
              <span>
                {isCreate ? "지도 위에 표시될 이름이에요" : `${subject}님에게 참여자로 표시돼요`}
              </span>
              <span>
                {[...nickname].length} / {NICK_MAX}
              </span>
            </span>
          </label>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <label className="checkline">
              <input type="checkbox" checked={age} onChange={(e) => setAge(e.target.checked)} />
              <span>만 14세 이상이에요 (필수)</span>
            </label>
            <label className="checkline">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
              <span>이름과 선택 정보를 지도 계산에 이용하는 데 동의해요 (필수)</span>
            </label>
          </div>

          <p className="muted" style={{ margin: 0, fontSize: 13 }}>
            닉네임 말고는 아무것도 수집하지 않아요 —{" "}
            <a href="/privacy" style={{ color: "var(--on-surface-variant)" }}>
              개인정보 안내
            </a>
          </p>
        </main>

        <div className="bottom-cta">
          <button className="btn btn-gold" type="button" disabled={!profileReady} onClick={() => setStep(0)}>
            단어 고르러 가기
            <Icon name="forward" />
          </button>
        </div>
      </Frame>
    );
  }

  const cat = CATS[step];
  const set = picked[step];
  const full = set.length >= MAX_PICK;
  const enough = set.length >= MIN_PICK;
  const last = step === CATS.length - 1;

  function toggle(id: string) {
    setPicked((prev) => {
      const next = prev.map((s) => s.slice());
      const at = next[step].indexOf(id);
      if (at >= 0) next[step].splice(at, 1);
      else if (next[step].length < MAX_PICK) next[step].push(id);
      return next;
    });
  }

  async function submit() {
    setBusy(true);
    setError(null);
    const picks = picked.flat();
    try {
      const res = await fetch(isCreate ? "/api/maps" : `/api/maps/${slug}/responses`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ nickname: nickname.trim(), picks, consent: age && agree }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        slug?: string;
        ownerToken?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "잠시 후 다시 시도해주세요");
        setBusy(false);
        return;
      }
      if (isCreate && data.slug && data.ownerToken) {
        /* 로그인이 없어서 이 토큰이 내 지도를 되찾는 유일한 수단이다.
           slug 는 친구에게 뿌리는 주소라 이것만으로는 결과를 볼 수 없다 */
        writeJson(MINE_KEY, {
          slug: data.slug,
          ownerToken: data.ownerToken,
          nickname: nickname.trim(),
        });
        router.push(`/r/${data.ownerToken}?new=1`);
      } else {
        /* 제출 완료 화면에서 "내가 전해준 강점"을 보여주려고 들고 간다.
           서버에 다시 물으면 개별 응답을 되읽는 셈이라 안전설계와 어긋난다.
           지도별 키라 다른 친구 지도에 답해도 서로 덮어쓰지 않는다 */
        writeJson(answeredKey(slug!), { slug, picks, creator: subject });
        router.push(`/m/${slug}/done`);
      }
    } catch {
      setError("연결이 끊겼어요. 고른 단어는 그대로 남아 있으니 다시 시도해주세요");
      setBusy(false);
    }
  }

  return (
    <Frame>
      <header className="bar">
        <button
          className="iconbtn"
          type="button"
          aria-label="이전"
          disabled={busy}
          onClick={() => setStep(step - 1)}
        >
          <Icon name="back" />
        </button>
        <span className="bar-title">
          {isCreate ? "나를 표현하는 단어" : `${subject}님을 표현하는 단어`}
        </span>
        <span className="spacer" />
      </header>

      <main style={{ gap: 18, paddingTop: 20 }}>
        <div className="progress">
          {CATS.map((_, i) => (
            <span key={i} style={{ display: "contents" }}>
              {i > 0 && <span className={"pline" + (i <= step ? " done" : "")} />}
              <span className={"pdot" + (i === step ? " active" : i < step ? " done" : "")} />
            </span>
          ))}
        </div>

        <div>
          <h1 className="sect-title" style={{ color: "var(--discovery-gold)" }}>
            {cat.ask.replace(/이 사람(은|과)/, `${subject}님$1`)}
          </h1>
          <p className="muted" style={{ margin: "6px 0 0", fontSize: 14 }}>
            {MIN_PICK}~{MAX_PICK}개 골라주세요
          </p>
        </div>

        <div className="counter-pill glass">
          <span className="caps muted">고른 단어</span>
          <b>{set.length}</b>
          <span className="muted" style={{ fontSize: 13 }}>
            / {MAX_PICK}
          </span>
        </div>

        <div className="chip-grid">
          {shuffledWords(step).map((w) => {
            const on = set.includes(w.id);
            return (
              <button
                key={w.id}
                type="button"
                className={"chip" + (!on && full ? " blocked" : "")}
                aria-pressed={on}
                onClick={() => toggle(w.id)}
              >
                {w.label}
              </button>
            );
          })}
        </div>

        <p className="muted" style={{ margin: 0, fontSize: 13, minHeight: "1.2em" }}>
          {error ?? (enough ? (full ? "최대까지 골랐어요" : "") : `최소 ${MIN_PICK}개를 골라주세요`)}
        </p>
      </main>

      <div className="bottom-cta">
        <button
          className="btn btn-gold"
          type="button"
          disabled={!enough || busy}
          onClick={() => (last ? submit() : setStep(step + 1))}
        >
          {busy ? "보내는 중…" : last ? (isCreate ? "지도 만들기" : "제출하기") : "다음으로"}
          {!busy && <Icon name="forward" />}
        </button>
      </div>
    </Frame>
  );
}
